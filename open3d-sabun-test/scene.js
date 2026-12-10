import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';
const TOTAL = 59.7667;
const TOFF = Number(new URLSearchParams(location.search).get('toff') || 0);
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
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
function ss(a, b, x) {
const t = clamp((x - a) / (b - a), 0, 1);
return t * t * (3 - 2 * t);
}
function addMesh(parent, geo, mat, opts = {}) {
const m = new THREE.Mesh(geo, mat);
if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
if (!opts.noShadow) {
m.castShadow = true;
m.receiveShadow = true;
}
parent.add(m);
return m;
}
function makeClayTree(rng, scale = 1, foliageColor = '#7C9A76') {
const g = new THREE.Group();
const matWood = makeMat('wood', '#7E573E');
const matLeaf = makeMat('toy', foliageColor);
addMesh(g, new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.3 * scale, 24), matWood, {
pos: [0, 0.65 * scale, 0],
});
const puffs = [
[0, 1.55, 0, 0.68],
[-0.42, 1.38, 0.25, 0.48],
[0.44, 1.4, -0.2, 0.5],
[0.12, 1.92, 0.15, 0.46],
[-0.22, 1.72, -0.32, 0.44],
];
for (const [px, py, pz, pr] of puffs) {
const jx = (rng() - 0.5) * 0.08;
const jz = (rng() - 0.5) * 0.08;
addMesh(g, new THREE.SphereGeometry(pr * scale, 28, 22), matLeaf, {
pos: [(px + jx) * scale, py * scale, (pz + jz) * scale],
});
}
const sh = contactShadow(1.6 * scale, 0.26);
g.add(sh);
return g;
}
function makeBush(rng, scale = 1, withFlowers = true) {
const g = new THREE.Group();
const matBush = makeMat('toy', '#84A37E');
const blobs = [
[0, 0.34, 0, 0.42],
[-0.32, 0.26, 0.14, 0.32],
[0.34, 0.28, -0.1, 0.34],
[0.05, 0.48, -0.18, 0.3],
];
for (const [bx, by, bz, br] of blobs) {
addMesh(g, new THREE.SphereGeometry(br * scale, 24, 18), matBush, {
pos: [bx * scale, by * scale, bz * scale],
});
}
if (withFlowers) {
const fColors = ['#F2C96B', '#E57A6B', '#F4EFE6'];
for (let i = 0; i < 6; i++) {
const ang = (i / 6) * Math.PI * 2 + rng() * 0.5;
const rad = (0.28 + rng() * 0.18) * scale;
const matF = makeMat('toy', fColors[i % fColors.length]);
addMesh(g, new THREE.SphereGeometry(0.065 * scale, 24, 18), matF, {
pos: [Math.cos(ang) * rad, (0.38 + rng() * 0.16) * scale, Math.sin(ang) * rad],
});
}
}
const sh = contactShadow(1.1 * scale, 0.22);
g.add(sh);
return g;
}
function makeCloud(scale = 1) {
const g = new THREE.Group();
const matC = makeMat('toy', '#F3EFE6');
const parts = [
[0, 0, 0, 0.55],
[-0.48, -0.06, 0.08, 0.42],
[0.5, -0.05, -0.06, 0.44],
[0.18, 0.24, 0.05, 0.38],
[-0.24, 0.18, -0.08, 0.34],
];
for (const [cx, cy, cz, cr] of parts) {
addMesh(g, new THREE.SphereGeometry(cr * scale, 24, 18), matC, {
pos: [cx * scale, cy * scale, cz * scale],
noShadow: true,
});
}
return g;
}
function makeHeart(r = 0.5, label = null) {
const g = new THREE.Group();
const matOrgan = makeMat('organ', '#C0453E');
const matVessel = makeMat('organ', '#9E332E');
const seg = r >= 0.4 ? 52 : 32;
addMesh(g, new THREE.SphereGeometry(r * 0.62, seg, seg), matOrgan, {
pos: [-r * 0.36, r * 0.22, 0],
scale: [1.0, 1.06, 0.88],
});
addMesh(g, new THREE.SphereGeometry(r * 0.62, seg, seg), matOrgan, {
pos: [r * 0.36, r * 0.22, 0],
scale: [1.0, 1.06, 0.88],
});
addMesh(g, new THREE.ConeGeometry(r * 0.92, r * 1.48, seg), matOrgan, {
pos: [0, -r * 0.42, 0],
rot: [Math.PI, 0, 0],
scale: [1.02, 1.0, 0.86],
});
addMesh(g, new THREE.SphereGeometry(r * 0.24, 28, 24), matOrgan, {
pos: [0, -r * 1.06, 0],
});
addMesh(g, new THREE.CapsuleGeometry(r * 0.16, r * 0.34, 16, 24), matVessel, {
pos: [-r * 0.14, r * 0.78, 0.02],
rot: [0, 0, 0.22],
});
addMesh(g, new THREE.CapsuleGeometry(r * 0.12, r * 0.28, 16, 24), matVessel, {
pos: [r * 0.2, r * 0.72, -0.04],
rot: [0, 0, -0.3],
});
if (label) {
const plate = makeLabelPlate(label, { w: r * 1.35, h: r * 0.62 });
plate.position.set(0, -r * 0.08, r * 0.62);
g.add(plate);
}
return g;
}
function makeBed() {
const g = new THREE.Group();
const matWood = makeMat('wood', '#9B6B4D');
const matCream = makeMat('cloth', '#EFECE4');
const matSage = makeMat('cloth', '#8FA88B');
addMesh(g, roundedBox(1.16, 0.34, 2.16, 0.06, 4), matWood, { pos: [0, 0.17, 0] });
addMesh(g, roundedBox(1.18, 0.86, 0.14, 0.05, 4), matWood, { pos: [0, 0.43, -1.02] });
addMesh(g, roundedBox(1.06, 0.26, 2.02, 0.08, 5), matCream, { pos: [0, 0.46, 0.03] });
addMesh(g, roundedBox(0.68, 0.14, 0.42, 0.06, 5), matCream, {
pos: [0, 0.64, -0.68],
rot: [0.12, 0, 0],
});
addMesh(g, roundedBox(1.08, 0.12, 0.88, 0.05, 5), matSage, { pos: [0, 0.6, 0.56] });
const sh = contactShadow(2.1, 0.28);
g.add(sh);
return g;
}
function makeTable(w = 1.2, d = 0.8, h = 0.75, color = '#9C6B4E') {
const g = new THREE.Group();
const mat = makeMat('wood', color);
addMesh(g, roundedBox(w, 0.08, d, 0.03, 4), mat, { pos: [0, h - 0.04, 0] });
const lx = w * 0.42;
const lz = d * 0.42;
for (const sx of [-1, 1]) {
for (const sz of [-1, 1]) {
addMesh(g, new THREE.CylinderGeometry(0.038, 0.032, h - 0.06, 24), mat, {
pos: [sx * lx, (h - 0.06) * 0.5, sz * lz],
});
}
}
const sh = contactShadow(Math.max(w, d) * 1.15, 0.24);
g.add(sh);
return g;
}
function makeChair(color = '#A67556') {
const g = new THREE.Group();
const mat = makeMat('wood', color);
addMesh(g, roundedBox(0.46, 0.06, 0.46, 0.025, 4), mat, { pos: [0, 0.44, 0] });
addMesh(g, roundedBox(0.46, 0.46, 0.06, 0.025, 4), mat, { pos: [0, 0.68, -0.2] });
for (const sx of [-0.18, 0.18]) {
for (const sz of [-0.18, 0.18]) {
addMesh(g, new THREE.CylinderGeometry(0.024, 0.02, 0.44, 24), mat, {
pos: [sx, 0.22, sz],
});
}
}
const sh = contactShadow(0.65, 0.2);
g.add(sh);
return g;
}
function makeGardenLamp() {
const g = new THREE.Group();
const matMetal = makeMat('metal', '#4D5560');
const matGlow = new THREE.MeshStandardMaterial({
color: '#FFF1C9',
emissive: '#FFD67A',
emissiveIntensity: 1.4,
roughness: 0.4,
});
addMesh(g, new THREE.CylinderGeometry(0.16, 0.2, 0.14, 24), matMetal, { pos: [0, 0.07, 0] });
addMesh(g, new THREE.CylinderGeometry(0.045, 0.055, 2.2, 24), matMetal, { pos: [0, 1.15, 0] });
addMesh(g, new THREE.SphereGeometry(0.22, 28, 22), matGlow, { pos: [0, 2.38, 0], noShadow: true });
addMesh(g, new THREE.ConeGeometry(0.28, 0.16, 24), matMetal, { pos: [0, 2.6, 0] });
const sh = contactShadow(0.6, 0.24);
g.add(sh);
return g;
}
function makeCoin(r = 0.24) {
const g = new THREE.Group();
const matGold = makeMat('metal', '#E9B44C');
const matStar = makeMat('toy', '#F7D77E');
addMesh(g, new THREE.CylinderGeometry(r, r, r * 0.24, 32), matGold, {
rot: [Math.PI * 0.5, 0, 0],
});
for (let i = 0; i < 5; i++) {
const ang = (i / 5) * Math.PI * 2;
addMesh(g, roundedBox(r * 0.22, r * 0.62, r * 0.28, 0.015, 3), matStar, {
rot: [0, 0, ang],
});
}
return g;
}
function makeWhale() {
const g = new THREE.Group();
const matBody = makeMat('toy', '#5E7F9E');
const matBelly = makeMat('toy', '#DCE5EC');
const matEye = makeMat('eye', '#22262E');
addMesh(g, new THREE.CapsuleGeometry(0.46, 1.15, 24, 36), matBody, {
rot: [0, 0, Math.PI * 0.5],
scale: [0.86, 1.0, 1.08],
});
addMesh(g, new THREE.CapsuleGeometry(0.38, 0.96, 20, 32), matBelly, {
pos: [0.04, -0.14, 0],
rot: [0, 0, Math.PI * 0.5],
scale: [0.65, 1.0, 0.96],
});
addMesh(g, new THREE.ConeGeometry(0.34, 0.72, 28), matBody, {
pos: [-0.95, 0.04, 0],
rot: [0, 0, Math.PI * 0.5],
});
addMesh(g, roundedBox(0.38, 0.08, 0.86, 0.03, 4), matBody, {
pos: [-1.28, 0.08, 0],
rot: [0, 0, 0.18],
});
for (const sz of [-1, 1]) {
addMesh(g, roundedBox(0.34, 0.07, 0.56, 0.03, 4), matBody, {
pos: [0.16, -0.18, sz * 0.56],
rot: [sz * 0.28, -sz * 0.35, 0],
});
addMesh(g, new THREE.SphereGeometry(0.055, 24, 18), matEye, {
pos: [0.64, 0.05, sz * 0.44],
});
}
return g;
}
function makeMouseWheel() {
const g = new THREE.Group();
const matMetal = makeMat('metal', '#8E99A4');
const matStand = makeMat('wood', '#8F6448');
const matMouse = makeMat('toy', '#9C9892');
const matEar = makeMat('skin', '#E2A89C');
const matEye = makeMat('eye', '#22262E');
addMesh(g, roundedBox(0.76, 0.08, 0.52, 0.025, 4), matStand, { pos: [0, 0.04, 0] });
addMesh(g, new THREE.CylinderGeometry(0.035, 0.045, 0.68, 24), matStand, {
pos: [0, 0.38, -0.2],
});
const wheel = new THREE.Group();
wheel.position.set(0, 0.64, 0);
g.add(wheel);
addMesh(wheel, new THREE.TorusGeometry(0.55, 0.032, 24, 48), matMetal, {
pos: [0, 0, 0.12],
});
addMesh(wheel, new THREE.TorusGeometry(0.55, 0.032, 24, 48), matMetal, {
pos: [0, 0, -0.12],
});
for (let i = 0; i < 12; i++) {
const a = (i / 12) * Math.PI * 2;
addMesh(wheel, new THREE.CylinderGeometry(0.014, 0.014, 0.24, 24), matMetal, {
pos: [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0],
rot: [Math.PI * 0.5, 0, 0],
});
}
for (let i = 0; i < 4; i++) {
const a = (i / 4) * Math.PI;
addMesh(wheel, new THREE.CylinderGeometry(0.014, 0.014, 1.1, 24), matMetal, {
pos: [0, 0, -0.12],
rot: [0, 0, a],
});
}
const mouse = new THREE.Group();
mouse.position.set(0, 0.18, 0);
g.add(mouse);
addMesh(mouse, new THREE.CapsuleGeometry(0.11, 0.18, 20, 28), matMouse, {
rot: [0, 0, Math.PI * 0.5],
});
addMesh(mouse, new THREE.SphereGeometry(0.095, 24, 20), matMouse, { pos: [0.16, 0.02, 0] });
for (const sz of [-1, 1]) {
addMesh(mouse, new THREE.SphereGeometry(0.048, 24, 18), matEar, {
pos: [0.12, 0.11, sz * 0.075],
scale: [0.45, 1, 1],
});
addMesh(mouse, new THREE.SphereGeometry(0.018, 24, 18), matEye, {
pos: [0.22, 0.04, sz * 0.055],
});
}
addMesh(mouse, new THREE.CylinderGeometry(0.01, 0.018, 0.22, 24), matEar, {
pos: [-0.26, 0.02, 0],
rot: [0, 0, 1.25],
});
const sh = contactShadow(0.95, 0.24);
g.add(sh);
return { group: g, wheel, mouse };
}
function makeHummingbird() {
const g = new THREE.Group();
const matBody = makeMat('toy', '#4E9A7B');
const matThroat = makeMat('toy', '#D96B52');
const matBeak = makeMat('metal', '#3C424B');
const matWing = makeMat('toy', '#78B89D');
const matEye = makeMat('eye', '#22262E');
addMesh(g, new THREE.CapsuleGeometry(0.12, 0.22, 20, 28), matBody, {
rot: [0, 0, -0.55],
});
addMesh(g, new THREE.SphereGeometry(0.105, 24, 20), matBody, { pos: [0.14, 0.12, 0] });
addMesh(g, new THREE.SphereGeometry(0.085, 24, 18), matThroat, { pos: [0.15, 0.05, 0] });
addMesh(g, new THREE.ConeGeometry(0.022, 0.34, 24), matBeak, {
pos: [0.36, 0.13, 0],
rot: [0, 0, -Math.PI * 0.5],
});
addMesh(g, new THREE.ConeGeometry(0.06, 0.24, 24), matBody, {
pos: [-0.24, -0.14, 0],
rot: [0, 0, 2.1],
});
for (const sz of [-1, 1]) {
addMesh(g, new THREE.SphereGeometry(0.02, 24, 18), matEye, {
pos: [0.19, 0.14, sz * 0.075],
});
}
const wingL = new THREE.Group();
wingL.position.set(0.02, 0.12, 0.1);
addMesh(wingL, roundedBox(0.14, 0.025, 0.38, 0.01, 3), matWing, {
pos: [-0.04, 0, 0.18],
rot: [0, -0.35, 0],
});
g.add(wingL);
const wingR = new THREE.Group();
wingR.position.set(0.02, 0.12, -0.1);
addMesh(wingR, roundedBox(0.14, 0.025, 0.38, 0.01, 3), matWing, {
pos: [-0.04, 0, -0.18],
rot: [0, 0.35, 0],
});
g.add(wingR);
return { group: g, wingL, wingR };
}
export function buildScene() {
const root = new THREE.Group();
const gA = new THREE.Group();
const gB = new THREE.Group();
const gC = new THREE.Group();
const gD = new THREE.Group();
gA.position.x = SET_X.A;
gB.position.x = SET_X.B;
gC.position.x = SET_X.C;
gD.position.x = SET_X.D;
root.add(gA, gB, gC, gD);
const refs = {};
const npcs = [];
const rng = mulberry32(20261213);
let hero = null;
let heartModel = null;
let simT = 0;
let firedIdx = 0;
function spawnHero() {
hero = makeHero({ blinkSeed: 5151 });
hero.group.position.set(-1.25, 0.62, -1.05);
root.add(hero.group);
hero.parts.hipL.rotation.x = -1.5;
hero.parts.hipR.rotation.x = -1.5;
hero.parts.kneeL.rotation.x = 1.5;
hero.parts.kneeR.rotation.x = 1.5;
hero.parts.upper.rotation.x = 0.14;
hero.parts.shoulderL.rotation.x = -0.55;
hero.parts.shoulderR.rotation.x = -0.55;
hero.parts.elbowL.rotation.x = -2.1;
hero.parts.elbowR.rotation.x = -2.1;
hero.parts.head.rotation.x = 0.1;
heartModel = makeHeart(0.26, '70');
heartModel.position.set(121.55, 0.82, 0.75);
root.add(heartModel);
}
function resetSim() {
if (hero) root.remove(hero.group);
if (heartModel) root.remove(heartModel);
spawnHero();
simT = 0;
firedIdx = 0;
}
spawnHero();
// ================= SET A — KAMAR PAGI (x = 0) =================
{
const matFloorA = makeMat('floor', PALETTE.floorWood);
const matWallA = makeMat('wall', PALETTE.wall);
const matTrimA = makeMat('wood', '#865A3F');
const matRugA = makeMat('cloth', PALETTE.sage);
const matCreamA = makeMat('toy', PALETTE.cream);
const matMustard = makeMat('toy', '#E09F3E');
addMesh(gA, roundedBox(13, 0.2, 10, 0.04, 4), matFloorA, { pos: [0, -0.1, 0] });
addMesh(gA, roundedBox(4.8, 0.03, 3.4, 0.02, 4), matRugA, { pos: [0, 0.015, 0.2] });
// Dinding belakang & dinding kiri sebagian
addMesh(gA, roundedBox(12.6, 3.2, 0.22, 0.04, 4), matWallA, { pos: [0, 1.6, -3.2] });
addMesh(gA, roundedBox(0.22, 3.2, 8.6, 0.04, 4), matWallA, { pos: [-4.6, 1.6, 1.0] });
addMesh(gA, roundedBox(12.6, 0.14, 0.08, 0.02, 3), matTrimA, { pos: [0, 0.07, -3.07] });
// Jendela besar dinding belakang kanan + backdrop taman
addMesh(gA, roundedBox(2.5, 1.75, 0.12, 0.03, 4), matTrimA, { pos: [2.6, 1.9, -3.14] });
const matGardenBg = makeMat('toy', '#9CB894');
addMesh(gA, roundedBox(2.26, 1.52, 0.06, 0.02, 3), matGardenBg, {
pos: [2.6, 1.9, -3.1],
noShadow: true,
});
const matSunA = new THREE.MeshStandardMaterial({
color: '#FFF2B2',
emissive: '#FFD25A',
emissiveIntensity: 1.5,
roughness: 0.4,
});
addMesh(gA, new THREE.SphereGeometry(0.24, 24, 18), matSunA, {
pos: [3.25, 2.35, -3.04],
noShadow: true,
});
addMesh(gA, new THREE.SphereGeometry(0.36, 24, 18), makeMat('toy', '#6E8F68'), {
pos: [1.95, 1.5, -3.04],
noShadow: true,
});
addMesh(gA, new THREE.SphereGeometry(0.3, 24, 18), makeMat('toy', '#7B9C74'), {
pos: [2.35, 1.42, -3.04],
noShadow: true,
});
addMesh(gA, roundedBox(2.44, 0.06, 0.06, 0.02, 3), matTrimA, { pos: [2.6, 1.9, -3.05] });
addMesh(gA, roundedBox(0.06, 1.68, 0.06, 0.02, 3), matTrimA, { pos: [2.6, 1.9, -3.05] });
// Pintu bukaan dinding belakang kiri (-3.4, 0, -3.1)
addMesh(gA, roundedBox(1.25, 2.35, 0.18, 0.03, 4), matTrimA, { pos: [-3.4, 1.175, -3.1] });
addMesh(gA, roundedBox(1.06, 2.22, 0.12, 0.02, 3), makeMat('toy', '#DCE5EE'), {
pos: [-3.4, 1.11, -3.06],
noShadow: true,
});
addMesh(gA, roundedBox(1.02, 2.2, 0.08, 0.03, 4), makeMat('wood', '#A67554'), {
pos: [-3.88, 1.1, -2.58],
rot: [0, 1.15, 0],
});
// Ranjang clay kiri-tengah (-1.7, 0, -1.7)
const bedA = makeBed();
bedA.position.set(-1.25, 0, -1.7);
gA.add(bedA);
// Jantung raksasa melayang kanan (1.55, 1.6, -1.7) + cincin cahaya
const heartA = makeHeart(0.52, '140');
heartA.position.set(0.95, 1.55, -1.7);
gA.add(heartA);
refs.heartA = heartA;
const matRing = new THREE.MeshStandardMaterial({
color: '#F5EFE2',
emissive: '#FFE4A3',
emissiveIntensity: 0.7,
roughness: 0.65,
});
addMesh(gA, new THREE.TorusGeometry(0.62, 0.028, 24, 48), matRing, {
pos: [1.55, 0.72, -1.7],
rot: [Math.PI * 0.5, 0, 0],
noShadow: true,
});
// Odometer mekanis dinding tengah (0.1, 2.2, -3.05)
const odo = new THREE.Group();
odo.position.set(0.1, 2.2, -3.05);
gA.add(odo);
refs.odometer = odo;
addMesh(odo, roundedBox(1.48, 0.56, 0.16, 0.04, 4), makeMat('wood', '#5B3E2B'), {
pos: [0, 0, 0],
});
refs.odoDrums = [];
for (let i = 0; i < 4; i++) {
const drum = new THREE.Group();
drum.position.set(-0.45 + i * 0.3, 0, 0.06);
addMesh(drum, new THREE.CylinderGeometry(0.17, 0.17, 0.22, 28), matCreamA, {
rot: [0, 0, Math.PI * 0.5],
});
for (let t = 0; t < 6; t++) {
const ang = (t / 6) * Math.PI * 2;
addMesh(drum, roundedBox(0.23, 0.018, 0.018, 0.005, 2), makeMat('toy', '#3B3530'), {
pos: [0, Math.sin(ang) * 0.165, Math.cos(ang) * 0.165],
});
}
odo.add(drum);
refs.odoDrums.push(drum);
}
addMesh(odo, new THREE.ConeGeometry(0.045, 0.14, 24), makeMat('organ', '#C0453E'), {
pos: [0, 0.2, 0.14],
rot: [Math.PI, 0, 0],
});
// Meja nakas (-3.1, 0, -1.6) + jam weker + gelas air
const nakas = makeTable(0.62, 0.54, 0.56, '#966649');
nakas.position.set(-3.1, 0, -1.6);
gA.add(nakas);
addMesh(gA, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 28), matMustard, {
pos: [-3.16, 0.68, -1.62],
rot: [Math.PI * 0.5, 0, 0],
});
addMesh(gA, new THREE.SphereGeometry(0.045, 24, 18), matMustard, { pos: [-3.25, 0.79, -1.62] });
addMesh(gA, new THREE.SphereGeometry(0.045, 24, 18), matMustard, { pos: [-3.07, 0.79, -1.62] });
addMesh(gA, new THREE.CylinderGeometry(0.055, 0.048, 0.14, 24), makeMat('glass', '#CFE4EE'), {
pos: [-2.94, 0.63, -1.52],
noShadow: true,
});
// Rak buku kanan (3.3, 0, -2.4)
const shelfA = new THREE.Group();
shelfA.position.set(3.3, 0, -2.4);
gA.add(shelfA);
addMesh(shelfA, roundedBox(0.95, 1.85, 0.38, 0.03, 4), matTrimA, { pos: [0, 0.925, 0] });
const bookColors = ['#D95D39', '#4A6583', '#8FA88B', '#E09F3E', '#7A4A6B'];
for (let row = 0; row < 3; row++) {
const ry = 0.36 + row * 0.52;
addMesh(shelfA, roundedBox(0.84, 0.04, 0.34, 0.01, 3), matCreamA, { pos: [0, ry, 0.03] });
for (let b = 0; b < 5; b++) {
addMesh(
shelfA,
roundedBox(0.11, 0.32 + (b % 2) * 0.05, 0.24, 0.015, 3),
makeMat('toy', bookColors[(row + b) % bookColors.length]),
{ pos: [-0.28 + b * 0.14, ry + 0.19, 0.04] }
);
}
}
shelfA.add(contactShadow(1.1, 0.24));
// Meja kecil + kursi kanan depan (2.8, 0, 0.9)
const sideTblA = makeTable(0.86, 0.66, 0.68, '#9C6B4E');
sideTblA.position.set(2.8, 0, 0.9);
gA.add(sideTblA);
const chairA = makeChair('#A67556');
chairA.position.set(2.25, 0, 0.9);
chairA.rotation.y = Math.PI * 0.5;
gA.add(chairA);
// Pot tanaman besar kiri depan (-3.2, 0, 0.8)
const potA = new THREE.Group();
potA.position.set(-3.2, 0, 0.8);
gA.add(potA);
addMesh(potA, new THREE.CylinderGeometry(0.28, 0.22, 0.44, 24), makeMat('toy', '#C67D53'), {
pos: [0, 0.22, 0],
});
addMesh(potA, new THREE.SphereGeometry(0.36, 24, 18), makeMat('toy', '#6D9268'), {
pos: [0, 0.64, 0],
});
addMesh(potA, new THREE.SphereGeometry(0.26, 24, 18), makeMat('toy', '#84A87E'), {
pos: [0.18, 0.84, 0.08],
});
potA.add(contactShadow(0.75, 0.22));
// Lukisan dinding gunung (0.9, 2.3, -3.12)
addMesh(gA, roundedBox(0.86, 0.64, 0.06, 0.02, 3), matTrimA, { pos: [0.9, 2.3, -3.12] });
addMesh(gA, roundedBox(0.76, 0.54, 0.04, 0.015, 3), makeMat('toy', '#DCE6EE'), {
pos: [0.9, 2.3, -3.09],
});
addMesh(gA, new THREE.ConeGeometry(0.24, 0.34, 24), makeMat('toy', '#6C859B'), {
pos: [0.82, 2.22, -3.06],
});
addMesh(gA, new THREE.ConeGeometry(0.18, 0.26, 24), makeMat('toy', '#8FA88B'), {
pos: [1.02, 2.18, -3.05],
});
// Lampu gantung plafon (0, 3.2, -0.6)
addMesh(gA, new THREE.CylinderGeometry(0.015, 0.015, 0.7, 24), matTrimA, {
pos: [0, 3.25, -0.6],
});
addMesh(gA, new THREE.ConeGeometry(0.34, 0.24, 28), matMustard, { pos: [0, 2.86, -0.6] });
addMesh(gA, new THREE.SphereGeometry(0.11, 24, 18), matSunA, {
pos: [0, 2.74, -0.6],
noShadow: true,
});
// Area shadow jalur jalan hero
const walkShA = contactShadow(1.4, 0.16);
walkShA.position.set(0, 0.004, 0.6);
gA.add(walkShA);
}
// ================= SET B — LAB JANTUNG (x = 120) =================
{
const matTileB = makeMat('floor', '#EAE6DC');
const matGroutB = makeMat('floor', '#CFC9BC');
const matWallB = makeMat('wall', '#DCE6EE');
const matDarkSage = makeMat('toy', '#4E6659');
const matPedestal = makeMat('wall', '#D4D9DF');
const matWoodB = makeMat('wood', '#8F6448');
addMesh(gB, roundedBox(13, 0.2, 10, 0.04, 4), matTileB, { pos: [0, -0.1, 0] });
for (let gx = -5; gx <= 5; gx += 2) {
addMesh(gB, roundedBox(0.03, 0.01, 9.6, 0.004, 2), matGroutB, { pos: [gx, 0.005, 0] });
}
for (let gz = -4; gz <= 4; gz += 2) {
addMesh(gB, roundedBox(12.6, 0.01, 0.03, 0.004, 2), matGroutB, { pos: [0, 0.005, gz] });
}
addMesh(gB, roundedBox(12.6, 3.4, 0.22, 0.04, 4), matWallB, { pos: [0, 1.7, -3.4] });
addMesh(gB, roundedBox(0.22, 3.4, 8.6, 0.04, 4), matWallB, { pos: [-4.8, 1.7, 1.0] });
// Jendela backdrop lapangan kanan
addMesh(gB, roundedBox(2.6, 1.8, 0.12, 0.03, 4), makeMat('wood', '#7E8A96'), {
pos: [3.1, 2.0, -3.32],
});
addMesh(gB, roundedBox(2.38, 1.58, 0.05, 0.02, 3), makeMat('toy', '#A3C19C'), {
pos: [3.1, 2.0, -3.28],
noShadow: true,
});
// Papan panel sage gelap + coretan balok putih tipis kiri belakang
addMesh(gB, roundedBox(2.8, 1.65, 0.1, 0.03, 4), matDarkSage, { pos: [-2.6, 2.05, -3.3] });
const matChalk = makeMat('toy', '#F2EFE8');
addMesh(gB, roundedBox(1.8, 0.03, 0.02, 0.008, 2), matChalk, { pos: [-2.6, 2.35, -3.23] });
addMesh(gB, roundedBox(1.3, 0.03, 0.02, 0.008, 2), matChalk, { pos: [-2.85, 2.08, -3.23] });
addMesh(gB, roundedBox(1.5, 0.03, 0.02, 0.008, 2), matChalk, { pos: [-2.75, 1.82, -3.23] });
addMesh(gB, new THREE.TorusGeometry(0.24, 0.02, 24, 36), matChalk, {
pos: [-1.75, 1.98, -3.23],
});
// Diorama Hewan — Paus (-2.7, 1.45, -2.7)
addMesh(gB, roundedBox(1.85, 0.72, 1.15, 0.05, 4), matPedestal, { pos: [-2.7, 0.36, -2.7] });
const whale = makeWhale();
whale.position.set(-2.7, 1.45, -2.7);
whale.scale.setScalar(1.22);
gB.add(whale);
refs.whale = whale;
const plateWhale = makeLabelPlate('8-10', { w: 0.92, h: 0.4 });
plateWhale.position.set(-2.7, 0.44, -2.08);
gB.add(plateWhale);
// Diorama Hewan — Tikus Roda (-0.1, 0, -2.3)
addMesh(gB, roundedBox(1.35, 0.42, 1.05, 0.04, 4), matPedestal, { pos: [-0.1, 0.21, -2.3] });
const mw = makeMouseWheel();
mw.group.position.set(-0.1, 0.42, -2.3);
gB.add(mw.group);
refs.mouseWheel = mw.wheel;
const plateMouse = makeLabelPlate('600', { w: 0.86, h: 0.38 });
plateMouse.position.set(-0.1, 0.24, -1.73);
gB.add(plateMouse);
// Diorama Hewan — Kolibri (2.3, 1.75, -2.5)
addMesh(gB, roundedBox(1.25, 0.46, 1.0, 0.04, 4), matPedestal, { pos: [2.3, 0.23, -2.5] });
addMesh(gB, new THREE.CylinderGeometry(0.035, 0.045, 0.9, 24), makeMat('toy', '#6D9668'), {
pos: [2.3, 0.9, -2.5],
});
const matPetal = makeMat('toy', '#E47B6A');
for (let p = 0; p < 6; p++) {
const a = (p / 6) * Math.PI * 2;
addMesh(gB, new THREE.SphereGeometry(0.16, 24, 18), matPetal, {
pos: [2.3 + Math.cos(a) * 0.2, 1.38, -2.5 + Math.sin(a) * 0.2],
scale: [1, 0.42, 1],
});
}
addMesh(gB, new THREE.SphereGeometry(0.12, 24, 18), makeMat('toy', '#F2C96B'), {
pos: [2.3, 1.42, -2.5],
});
const hum = makeHummingbird();
hum.group.position.set(2.3, 1.75, -2.5);
hum.group.scale.setScalar(1.35);
gB.add(hum.group);
refs.humming = hum.group; refs.hummingWingL = hum.wingL; refs.hummingWingR = hum.wingR;
const plateHum = makeLabelPlate('1.260', { w: 0.96, h: 0.38 });
plateHum.position.set(2.3, 0.26, -1.96);
gB.add(plateHum);
// Ranjang lab kiri depan (-2.8, 0, 0.5) + Monitor EKG (-1.9, 0, 0.2)
const bedB = makeBed();
bedB.position.set(-2.8, 0, 0.5);
gB.add(bedB);
const ekgStand = new THREE.Group();
ekgStand.position.set(-1.9, 0, 0.2);
gB.add(ekgStand);
addMesh(ekgStand, new THREE.CylinderGeometry(0.24, 0.28, 0.08, 24), makeMat('metal', '#68737E'), {
pos: [0, 0.04, 0],
});
addMesh(ekgStand, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 24), makeMat('metal', '#8B96A2'), {
pos: [0, 0.65, 0],
});
addMesh(ekgStand, roundedBox(0.76, 0.54, 0.14, 0.04, 4), makeMat('toy', '#29323B'), {
pos: [0, 1.35, 0],
rot: [0, 0.35, 0],
});
const ekgScreen = new THREE.Group();
ekgScreen.position.set(0, 1.35, 0);
ekgScreen.rotation.y = 0.35;
ekgStand.add(ekgScreen);
const matEkgGlow = new THREE.MeshStandardMaterial({
color: '#7CF59B',
emissive: '#39E66B',
emissiveIntensity: 1.6,
roughness: 0.35,
});
const ekgLine = new THREE.Group();
ekgLine.position.set(0, 0, 0.08);
ekgScreen.add(ekgLine);
refs.ekgLine = ekgLine;
const segs = [
[-0.26, 0, 0.14, 0],
[-0.12, 0, 0.04, 0.16],
[-0.08, 0.16, 0.04, -0.28],
[-0.04, -0.12, 0.04, 0.12],
[0.0, 0, 0.16, 0],
[0.16, 0, 0.04, 0.09],
[0.2, 0.09, 0.08, -0.09],
];
for (const [sx, sy, dx, dy] of segs) {
const len = Math.hypot(dx, dy);
const ang = Math.atan2(dy, dx);
addMesh(ekgLine, roundedBox(len, 0.022, 0.016, 0.005, 2), matEkgGlow, {
pos: [sx + dx * 0.5, sy + dy * 0.5, 0],
rot: [0, 0, ang],
noShadow: true,
});
}
const ekgDot = addMesh(ekgScreen, new THREE.SphereGeometry(0.032, 24, 18), matEkgGlow, {
pos: [0.24, 0, 0.085],
noShadow: true,
});
refs.ekgDot = ekgDot;
// Meja kopi tengah (0.35, 0, 1.0)
const coffeeTbl = new THREE.Group();
coffeeTbl.position.set(0.35, 0, 1.0);
gB.add(coffeeTbl);
addMesh(coffeeTbl, new THREE.CylinderGeometry(0.46, 0.46, 0.07, 32), matWoodB, {
pos: [0, 0.68, 0],
});
addMesh(coffeeTbl, new THREE.CylinderGeometry(0.07, 0.14, 0.66, 24), matWoodB, {
pos: [0, 0.33, 0],
});
addMesh(coffeeTbl, new THREE.CylinderGeometry(0.11, 0.09, 0.14, 24), makeMat('toy', '#F3EFE6'), {
pos: [-0.1, 0.78, 0.06],
});
const coffeeDisk = addMesh(
coffeeTbl,
new THREE.CylinderGeometry(0.095, 0.095, 0.02, 24),
makeMat('toy', '#593622'),
{ pos: [-0.1, 0.845, 0.06] }
);
refs.coffee = coffeeDisk;
addMesh(coffeeTbl, new THREE.CylinderGeometry(0.11, 0.14, 0.24, 24), makeMat('metal', '#A8B2BC'), {
pos: [0.16, 0.83, -0.08],
});
coffeeTbl.add(contactShadow(0.95, 0.22));
// Tangga kanan (3.2, 0, -0.7) + Tabung pengukur (2.45, 0, -1.5)
const stairs = new THREE.Group();
stairs.position.set(3.2, 0, -0.7);
gB.add(stairs);
for (let s = 0; s < 6; s++) {
const sh = (s + 1) * 0.175;
addMesh(stairs, roundedBox(0.95, sh, 0.32, 0.025, 4), matWoodB, {
pos: [0, sh * 0.5, 0.75 - s * 0.28],
});
}
addMesh(stairs, roundedBox(0.95, 1.05, 0.75, 0.03, 4), matWoodB, {
pos: [0, 0.525, -0.98],
});
addMesh(stairs, new THREE.CylinderGeometry(0.025, 0.025, 1.9, 24), makeMat('metal', '#7D8792'), {
pos: [0.44, 1.05, -0.1],
rot: [0.54, 0, 0],
});
stairs.add(contactShadow(1.6, 0.24));
const tubeGrp = new THREE.Group();
tubeGrp.position.set(2.45, 0, -1.5);
gB.add(tubeGrp);
addMesh(tubeGrp, new THREE.CylinderGeometry(0.24, 0.26, 0.1, 24), makeMat('metal', '#78828D'), {
pos: [0, 0.05, 0],
});
addMesh(tubeGrp, new THREE.CylinderGeometry(0.18, 0.18, 1.5, 28), makeMat('glass', '#D5E8F2'), {
pos: [0, 0.84, 0],
noShadow: true,
});
const stairCol = addMesh(
tubeGrp,
new THREE.CylinderGeometry(0.15, 0.15, 1.0, 28),
makeMat('organ', '#C0453E'),
{ pos: [0, 0.6, 0] }
);
refs.stairColumn = stairCol;
for (let m = 1; m <= 5; m++) {
addMesh(tubeGrp, roundedBox(0.12, 0.016, 0.02, 0.005, 2), makeMat('toy', '#3A424A'), {
pos: [0, 0.14 + m * 0.26, 0.185],
});
}
// Meja makan porsi raksasa kanan depan (2.7, 0, 1.7)
const feastTbl = makeTable(1.15, 0.85, 0.72, '#966649');
feastTbl.position.set(2.7, 0, 1.7);
gB.add(feastTbl);
addMesh(gB, new THREE.CylinderGeometry(0.32, 0.26, 0.05, 28), makeMat('toy', '#F4F1EA'), {
pos: [2.62, 0.75, 1.68],
});
addMesh(gB, new THREE.SphereGeometry(0.24, 28, 22), makeMat('toy', '#F7F4EC'), {
pos: [2.62, 0.84, 1.68],
scale: [1.1, 0.85, 1.1],
});
addMesh(gB, new THREE.SphereGeometry(0.1, 24, 18), makeMat('toy', '#D96D48'), {
pos: [2.98, 0.79, 1.56],
});
addMesh(gB, new THREE.SphereGeometry(0.09, 24, 18), makeMat('toy', '#7DA174'), {
pos: [2.96, 0.78, 1.82],
});
// Meja lab tengah-kanan (1.55, 0, 0.75) tempat heartModel
const labTbl = makeTable(0.84, 0.68, 0.56, '#D6DCE2');
labTbl.position.set(1.55, 0, 0.75);
gB.add(labTbl);
// NPC peneliti plum (3.6, 0, -2.6) & NPC denim (-3.8, 0, -1.8)
const npcPlum = makeHero({ shirt: '#7A4A6B', hair: '#3B2C26', blinkSeed: 2201 });
npcPlum.group.position.set(3.6, 0, -2.6);
npcPlum.group.rotation.y = -0.45;
gB.add(npcPlum.group);
npcs.push(npcPlum);
const npcDenim = makeHero({ shirt: '#4A6583', hair: '#5A3E2D', blinkSeed: 3307 });
npcDenim.group.position.set(-3.8, 0, -1.8);
npcDenim.group.rotation.y = 0.55;
gB.add(npcDenim.group);
npcs.push(npcDenim);
// Rak 6 botol warna kiri depan, bangku putar, pot, lampu meja
const bottleRack = new THREE.Group();
bottleRack.position.set(-4.1, 0, 1.9);
gB.add(bottleRack);
addMesh(bottleRack, roundedBox(0.55, 1.15, 0.95, 0.03, 4), matWoodB, { pos: [0, 0.575, 0] });
const bCols = ['#D95D39', '#4A6583', '#8FA88B', '#E09F3E', '#7A4A6B', '#6BA3B8'];
for (let i = 0; i < 6; i++) {
const row = Math.floor(i / 3);
const col = i % 3;
addMesh(
bottleRack,
new THREE.CylinderGeometry(0.065, 0.065, 0.24, 24),
makeMat('toy', bCols[i]),
{ pos: [0.06, 0.42 + row * 0.48, -0.26 + col * 0.26] }
);
}
const stoolB = new THREE.Group();
stoolB.position.set(1.05, 0, 1.55);
gB.add(stoolB);
addMesh(stoolB, new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), makeMat('toy', '#4A6583'), {
pos: [0, 0.48, 0],
});
addMesh(stoolB, new THREE.CylinderGeometry(0.04, 0.05, 0.46, 24), makeMat('metal', '#7D8792'), {
pos: [0, 0.23, 0],
});
stoolB.add(contactShadow(0.55, 0.2));
const potB = new THREE.Group();
potB.position.set(-3.95, 0, -0.45);
gB.add(potB);
addMesh(potB, new THREE.CylinderGeometry(0.22, 0.18, 0.36, 24), makeMat('toy', '#D5CFC3'), {
pos: [0, 0.18, 0],
});
addMesh(potB, new THREE.SphereGeometry(0.28, 24, 18), makeMat('toy', '#7E9F79'), {
pos: [0, 0.5, 0],
});
const lampB = new THREE.Group();
lampB.position.set(1.82, 0.56, 0.54);
gB.add(lampB);
addMesh(lampB, new THREE.CylinderGeometry(0.07, 0.09, 0.05, 24), makeMat('metal', '#6C7682'), {
pos: [0, 0.025, 0],
});
addMesh(lampB, new THREE.CylinderGeometry(0.018, 0.018, 0.34, 24), makeMat('metal', '#6C7682'), {
pos: [0, 0.2, 0],
});
addMesh(
lampB,
new THREE.SphereGeometry(0.09, 24, 18),
new THREE.MeshStandardMaterial({
color: '#FFF4D2',
emissive: '#FFE08A',
emissiveIntensity: 1.4,
roughness: 0.4,
}),
{ pos: [0, 0.38, 0], noShadow: true }
);
}
// __PART2__
{
const rngC = mulberry32(20261202);
const rngD = mulberry32(20261203);
const grassGoldC = makeMat('floor', '#9CA978');
const grassGoldD = makeMat('floor', '#A4A770');
const pathCreamMat = makeMat('floor', '#E2D7C1');
const hillBackMat = makeMat('floor', '#7B9475');
const hillBackDuskMat = makeMat('floor', '#748668');
const fenceWoodMat = makeMat('wood', '#8C6245');
const stonePedMat = makeMat('wall', '#C9C2B5');
const benchWoodMat = makeMat('wood', '#966544');
const benchIronMat = makeMat('metal', '#3A3E47');
const lampPoleMat = makeMat('metal', '#2F333B');
const bushGreenMat = makeMat('cloth', '#6F8F68');
const bushGoldMat = makeMat('cloth', '#869B66');
const crownGreenMat = makeMat('cloth', '#668761');
const crownGoldEdgeMat = makeMat('cloth', '#99A364');
const trunkMat = makeMat('wood', '#735038');
const potTerraMat = makeMat('wall', '#B86F52');
const warmBulbMatC = new THREE.MeshStandardMaterial({
color: '#FFE6B0',
emissive: '#FFB85C',
emissiveIntensity: 1.35,
roughness: 0.35
});
const warmBulbMatD = new THREE.MeshStandardMaterial({
color: '#FFD996',
emissive: '#FF9E44',
emissiveIntensity: 1.65,
roughness: 0.35
});
const torusGlowMat = new THREE.MeshStandardMaterial({
color: '#F6E8C8',
emissive: '#FFD28A',
emissiveIntensity: 0.9,
roughness: 0.4
});
const sunDuskMat = new THREE.MeshStandardMaterial({
color: '#FF9A48',
emissive: '#FF6E2E',
emissiveIntensity: 1.85,
roughness: 0.45
});
const cloudEveningMat = new THREE.MeshStandardMaterial({
color: '#F2DEC8',
emissive: '#E5B48A',
emissiveIntensity: 0.25,
roughness: 0.92
});
const cloudDuskMat = new THREE.MeshStandardMaterial({
color: '#F4C9A8',
emissive: '#E8895A',
emissiveIntensity: 0.38,
roughness: 0.92
});
function buildLocalTree(parent, x, z, s, hasGoldEdge) {
const tg = new THREE.Group();
tg.position.set(x, 0, z);
tg.scale.setScalar(s);
addMesh(tg, new THREE.CylinderGeometry(0.14, 0.22, 1.35, 14), trunkMat, { pos: [0, 0.675, 0] });
addMesh(tg, new THREE.SphereGeometry(0.88, 18, 14), crownGreenMat, { pos: [0, 1.85, 0], scale: [1.08, 0.94, 1.05] });
addMesh(tg, new THREE.SphereGeometry(0.66, 16, 12), hasGoldEdge ? crownGoldEdgeMat : crownGreenMat, { pos: [-0.52, 1.62, 0.22] });
addMesh(tg, new THREE.SphereGeometry(0.62, 16, 12), hasGoldEdge ? crownGoldEdgeMat : crownGreenMat, { pos: [0.54, 1.66, -0.18] });
addMesh(tg, new THREE.SphereGeometry(0.55, 16, 12), hasGoldEdge ? crownGoldEdgeMat : crownGreenMat, { pos: [0.05, 2.38, 0.08] });
const sh = contactShadow(1.9 * s, 0.28);
sh.position.set(x, 0.004, z);
parent.add(sh);
parent.add(tg);
return tg;
}
function buildLocalBush(parent, x, z, s, goldTint) {
const bg = new THREE.Group();
bg.position.set(x, 0, z);
bg.scale.setScalar(s);
const mat = goldTint ? bushGoldMat : bushGreenMat;
addMesh(bg, new THREE.SphereGeometry(0.42, 14, 12), mat, { pos: [0, 0.32, 0], scale: [1.15, 0.85, 1.05] });
addMesh(bg, new THREE.SphereGeometry(0.32, 12, 10), mat, { pos: [-0.28, 0.25, 0.12] });
addMesh(bg, new THREE.SphereGeometry(0.3, 12, 10), mat, { pos: [0.27, 0.24, -0.08] });
const sh = contactShadow(0.95 * s, 0.22);
sh.position.set(x, 0.004, z);
parent.add(sh);
parent.add(bg);
return bg;
}
function buildLocalCloud(parent, x, y, z, s, mat) {
const cg = new THREE.Group();
cg.position.set(x, y, z);
cg.scale.setScalar(s);
addMesh(cg, new THREE.SphereGeometry(0.85, 16, 12), mat, { pos: [0, 0, 0], scale: [1.3, 0.78, 0.9] });
addMesh(cg, new THREE.SphereGeometry(0.64, 14, 10), mat, { pos: [-0.75, -0.08, 0.06], scale: [1.1, 0.76, 0.88] });
addMesh(cg, new THREE.SphereGeometry(0.62, 14, 10), mat, { pos: [0.76, -0.06, -0.05], scale: [1.12, 0.75, 0.88] });
addMesh(cg, new THREE.SphereGeometry(0.52, 14, 10), mat, { pos: [0.15, 0.34, 0.04], scale: [1.15, 0.78, 0.85] });
parent.add(cg);
return cg;
}
function buildParkBench(parent, x, z, rotY) {
const bg = new THREE.Group();
bg.position.set(x, 0, z);
bg.rotation.y = rotY;
addMesh(bg, roundedBox(1.45, 0.07, 0.44, 0.025, 3), benchWoodMat, { pos: [0, 0.44, 0] });
addMesh(bg, roundedBox(1.45, 0.36, 0.06, 0.02, 3), benchWoodMat, { pos: [0, 0.72, -0.19], rot: [-0.14, 0, 0] });
for (const lx of [-0.56, 0.56]) {
addMesh(bg, roundedBox(0.07, 0.44, 0.4, 0.02, 2), benchIronMat, { pos: [lx, 0.22, 0] });
addMesh(bg, roundedBox(0.06, 0.42, 0.07, 0.02, 2), benchIronMat, { pos: [lx, 0.62, -0.18], rot: [-0.14, 0, 0] });
}
const sh = contactShadow(1.55, 0.26);
sh.position.set(x, 0.004, z);
sh.rotation.y = rotY;
parent.add(sh);
parent.add(bg);
return bg;
}
function buildWoodenFence(parent, zPos) {
for (let fx = -9.0; fx <= 9.0; fx += 1.5) {
addMesh(parent, roundedBox(0.11, 0.68, 0.11, 0.03, 2), fenceWoodMat, { pos: [fx, 0.34, zPos] });
}
addMesh(parent, roundedBox(18.4, 0.08, 0.07, 0.025, 2), fenceWoodMat, { pos: [0, 0.52, zPos] });
addMesh(parent, roundedBox(18.4, 0.08, 0.07, 0.025, 2), fenceWoodMat, { pos: [0, 0.26, zPos] });
}
function buildBackdropHills(parent, zBase, mat) {
addMesh(parent, new THREE.SphereGeometry(5.6, 22, 14), mat, { pos: [-6.5, -1.6, zBase - 1.5], scale: [1.5, 0.58, 0.55] });
addMesh(parent, new THREE.SphereGeometry(6.4, 22, 14), mat, { pos: [0.4, -1.8, zBase - 3.2], scale: [1.65, 0.62, 0.55] });
addMesh(parent, new THREE.SphereGeometry(5.4, 22, 14), mat, { pos: [7.2, -1.5, zBase - 1.0], scale: [1.45, 0.56, 0.55] });
}
function buildFlowerInstances(parent, count, rng, excludeFn) {
const stemMat = makeMat('cloth', '#5E8255');
const petalPalette = ['#F4D36E', '#F09A82', '#F5EFE2', '#D896C8', '#F2B866'];
const stemGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.14, 6);
const headGeo = new THREE.SphereGeometry(0.048, 8, 6);
const valid = [];
let guard = 0;
while (valid.length < count && guard < count * 8) {
guard++;
const fx = lerp(-6.2, 6.2, rng());
const fz = lerp(-3.0, 4.4, rng());
if (excludeFn(fx, fz)) continue;
valid.push({ x: fx, z: fz, s: 0.78 + rng() * 0.52, cIdx: Math.floor(rng() * petalPalette.length) });
}
if (valid.length === 0) return;
const stems = new THREE.InstancedMesh(stemGeo, stemMat, valid.length);
stems.castShadow = true;
stems.receiveShadow = true;
const dummy = new THREE.Object3D();
for (let i = 0; i < valid.length; i++) {
const f = valid[i];
dummy.position.set(f.x, 0.07 * f.s, f.z);
dummy.scale.setScalar(f.s);
dummy.updateMatrix();
stems.setMatrixAt(i, dummy.matrix);
}
stems.instanceMatrix.needsUpdate = true;
parent.add(stems);
for (let c = 0; c < petalPalette.length; c++) {
const subset = valid.filter((v) => v.cIdx === c);
if (subset.length === 0) continue;
const headMat = makeMat('toy', petalPalette[c]);
const heads = new THREE.InstancedMesh(headGeo, headMat, subset.length);
heads.castShadow = true;
heads.receiveShadow = true;
for (let i = 0; i < subset.length; i++) {
const f = subset[i];
dummy.position.set(f.x, 0.155 * f.s, f.z);
dummy.scale.set(f.s * 1.18, f.s * 0.72, f.s * 1.18);
dummy.updateMatrix();
heads.setMatrixAt(i, dummy.matrix);
}
heads.instanceMatrix.needsUpdate = true;
parent.add(heads);
}
}
// ==================== SET C: TAMAN KOTA SORE (x=240) ====================
addMesh(gC, roundedBox(36, 0.24, 16, 0.05, 2), grassGoldC, { pos: [0, -0.12, 0] });
// Setapak tanah krem diagonal dari (-1,0,3.4) ke (2.4,0,-2.6) + jalur hero melintang z=0.9
for (let i = 0; i <= 14; i++) {
const u = i / 14;
const px = lerp(-1.0, 2.4, u);
const pz = lerp(3.4, -2.6, u);
addMesh(gC, roundedBox(1.18, 0.03, 0.62, 0.015, 2), pathCreamMat, {
pos: [px, 0.012, pz],
rot: [0, -0.52, 0]
});
}
addMesh(gC, roundedBox(8.2, 0.028, 0.92, 0.014, 2), pathCreamMat, { pos: [-0.1, 0.011, 0.9] });
buildWoodenFence(gC, -3.4);
buildBackdropHills(gC, -10.5, hillBackMat);
refs.cloudsC = [
buildLocalCloud(gC, -4.4, 5.2, -8.5, 1.05, cloudEveningMat),
buildLocalCloud(gC, 0.8, 5.8, -9.8, 1.22, cloudEveningMat),
buildLocalCloud(gC, 4.9, 4.9, -8.2, 0.95, cloudEveningMat)
];
// Patung jantung tengah-kanan (1.9, 0, -2.1)
addMesh(gC, roundedBox(1.06, 0.55, 1.06, 0.07, 4), stonePedMat, { pos: [1.9, 0.275, -2.1] });
addMesh(gC, roundedBox(1.18, 0.1, 1.18, 0.04, 3), stonePedMat, { pos: [1.9, 0.05, -2.1] });
const shStatueC = contactShadow(1.4, 0.3);
shStatueC.position.set(1.9, 0.004, -2.1);
gC.add(shStatueC);
const heartStatueC = makeHeart(0.5, '140');
heartStatueC.position.set(1.9, 1.06, -2.1);
gC.add(heartStatueC);
refs.heartStatueC = heartStatueC;
// Jantung melayang tumbuh kiri (-2.0, 1.65, -1.9) + cincin torus cahaya krem di bawahnya
const growHeart = makeHeart(0.34);
growHeart.position.set(-2.0, 1.65, -1.9);
growHeart.scale.setScalar(0.8);
gC.add(growHeart);
refs.growHeart = growHeart;
addMesh(gC, new THREE.TorusGeometry(0.46, 0.045, 12, 28), torusGlowMat, {
pos: [-2.0, 1.12, -1.9],
rot: [Math.PI / 2, 0, 0],
noShadow: true
});
const shGrowC = contactShadow(0.95, 0.2);
shGrowC.position.set(-2.0, 0.004, -1.9);
gC.add(shGrowC);
// 3 lampu taman berdenyut
refs.parkLamps = [];
const lampCoordsC = [
[-3.4, -0.6],
[0.2, -2.9],
[3.6, -0.8]
];
for (const [lx, lz] of lampCoordsC) {
addMesh(gC, roundedBox(0.24, 0.14, 0.24, 0.04, 2), lampPoleMat, { pos: [lx, 0.07, lz] });
addMesh(gC, new THREE.CylinderGeometry(0.045, 0.06, 1.85, 12), lampPoleMat, { pos: [lx, 0.98, lz] });
const bulbMatClone = warmBulbMatC.clone();
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), bulbMatClone);
bulb.position.set(lx, 2.02, lz);
gC.add(bulb);
refs.parkLamps.push(bulb);
const shLamp = contactShadow(0.55, 0.24);
shLamp.position.set(lx, 0.004, lz);
gC.add(shLamp);
}
// 3 pohon clay Set C
buildLocalTree(gC, -3.8, -2.2, 1.18, false);
buildLocalTree(gC, 3.9, -2.4, 0.96, false);
buildLocalTree(gC, -0.6, -3.6, 1.04, false);
// Bangku kayu kanan depan + pot bunga
buildParkBench(gC, 2.9, 1.2, -0.45);
addMesh(gC, new THREE.CylinderGeometry(0.22, 0.16, 0.28, 14), potTerraMat, { pos: [2.15, 0.14, 1.45] });
addMesh(gC, new THREE.SphereGeometry(0.22, 12, 10), bushGreenMat, { pos: [2.15, 0.34, 1.45], scale: [1.1, 0.8, 1.1] });
const shPot = contactShadow(0.5, 0.22);
shPot.position.set(2.15, 0.004, 1.45);
gC.add(shPot);
// 8 semak Set C
const bushesC = [
[-4.3, 0.6, 0.95],
[-3.1, -2.9, 0.85],
[-1.1, -3.1, 0.8],
[0.9, -3.1, 0.85],
[3.1, -2.9, 0.9],
[4.4, 0.4, 0.95],
[3.9, 2.1, 0.82],
[-3.6, 2.3, 0.88]
];
for (const [bx, bz, bs] of bushesC) {
buildLocalBush(gC, bx, bz, bs, false);
}
// ±50 bunga kecil PRNG Set C
buildFlowerInstances(gC, 52, rngC, (fx, fz) => {
if (Math.abs(fz - 0.9) < 0.62 && fx > -3.8 && fx < 3.6) return true;
if (Math.hypot(fx - 1.9, fz + 2.1) < 0.85) return true;
if (Math.hypot(fx - 2.9, fz - 1.2) < 0.95) return true;
return false;
});
// NPC Set C: pejalan mustard (-1.2,0,-2.8), sage (3.0,0,-3.0), jogger plum (1.2,0,0.6)
const walkerMustardC = makeHero({ shirt: '#D9A441', blinkSeed: 21 });
walkerMustardC.group.position.set(-1.2, 0, -2.8);
walkerMustardC.group.rotation.y = 0.55;
gC.add(walkerMustardC.group);
const shWalkC = contactShadow(0.75, 0.24);
shWalkC.position.set(-1.2, 0.004, -2.8);
gC.add(shWalkC);
npcs.push(walkerMustardC);
const npcSageC = makeHero({ shirt: '#6E9478', blinkSeed: 22 });
npcSageC.group.position.set(3.0, 0, -3.0);
npcSageC.group.rotation.y = -0.7;
gC.add(npcSageC.group);
const shSageC = contactShadow(0.75, 0.24);
shSageC.position.set(3.0, 0.004, -3.0);
gC.add(shSageC);
npcs.push(npcSageC);
const joggerC = makeHero({ shirt: '#7A5478', blinkSeed: 23 });
joggerC.group.position.set(1.2, 0, 0.6);
joggerC.group.rotation.y = -0.5;
joggerC.parts.upper.rotation.x = 0.22;
joggerC.parts.shoulderL.rotation.x = -0.65;
joggerC.parts.elbowL.rotation.x = -0.95;
joggerC.parts.shoulderR.rotation.x = 0.55;
joggerC.parts.elbowR.rotation.x = -0.95;
joggerC.parts.hipL.rotation.x = 0.42;
joggerC.parts.kneeL.rotation.x = 0.45;
joggerC.parts.hipR.rotation.x = -0.35;
joggerC.parts.kneeR.rotation.x = 0.3;
gC.add(joggerC.group);
const shJogC = contactShadow(0.78, 0.26);
shJogC.position.set(1.2, 0.004, 0.6);
gC.add(shJogC);
npcs.push(joggerC);
refs.jogger = joggerC;
// ==================== SET D: LAPANGAN SENJA (x=360) ====================
addMesh(gD, roundedBox(36, 0.24, 16, 0.05, 2), grassGoldD, { pos: [0, -0.12, 0] });
// Setapak tanah krem dari depan tengah ke tengah (0,0,-0.6)
addMesh(gD, roundedBox(1.38, 0.03, 4.4, 0.016, 2), pathCreamMat, { pos: [0, 0.012, 1.55] });
addMesh(gD, new THREE.CylinderGeometry(0.95, 0.98, 0.03, 20), pathCreamMat, { pos: [0, 0.012, -0.6] });
buildWoodenFence(gD, -3.4);
buildBackdropHills(gD, -10.5, hillBackDuskMat);
// Matahari rendah bola emissive oranye (-6.5, 2.2, -11)
addMesh(gD, new THREE.SphereGeometry(1.45, 24, 18), sunDuskMat, {
pos: [-6.5, 2.2, -11.0],
noShadow: true
});
refs.cloudsD = [
buildLocalCloud(gD, -4.8, 4.6, -9.2, 1.12, cloudDuskMat),
buildLocalCloud(gD, 0.4, 5.4, -10.2, 1.25, cloudDuskMat),
buildLocalCloud(gD, 5.1, 4.5, -8.8, 0.98, cloudDuskMat)
];
// Patung jantung raksasa kanan (2.25, 0, -2.0) untuk komposisi poster
addMesh(gD, roundedBox(1.28, 0.6, 1.28, 0.08, 4), stonePedMat, { pos: [0.92, 0.3, -1.6] });
addMesh(gD, roundedBox(1.42, 0.11, 1.42, 0.04, 3), stonePedMat, { pos: [0.92, 0.055, -1.6] });
const shStatueD = contactShadow(1.65, 0.32);
shStatueD.position.set(0.92, 0.004, -1.6);
gD.add(shStatueD);
const heartStatueD = makeHeart(0.62, '140');
heartStatueD.position.set(0.92, 1.24, -1.6);
gD.add(heartStatueD);
refs.heartStatue = heartStatueD;
// Koin emas raksasa kiri (-2.2, 1.55, -1.9)
const coinD = makeCoin(0.62);
coinD.position.set(-0.90, 1.55, -1.6);
gD.add(coinD);
refs.coin = coinD;
const shCoinD = contactShadow(1.15, 0.22);
shCoinD.position.set(-2.2, 0.004, -1.9);
gD.add(shCoinD);
// Pohon besar bertepi emas kiri belakang (-3.9, 0, -2.6)
buildLocalTree(gD, -3.9, -2.6, 1.26, true);
// 2 lampu taman menyala Set D
const lampCoordsD = [
[-3.5, 0.5],
[3.8, -0.6]
];
for (const [lx, lz] of lampCoordsD) {
addMesh(gD, roundedBox(0.24, 0.14, 0.24, 0.04, 2), lampPoleMat, { pos: [lx, 0.07, lz] });
addMesh(gD, new THREE.CylinderGeometry(0.045, 0.06, 1.85, 12), lampPoleMat, { pos: [lx, 0.98, lz] });
addMesh(gD, new THREE.SphereGeometry(0.19, 16, 14), warmBulbMatD, { pos: [lx, 2.02, lz], noShadow: true });
const shLampD = contactShadow(0.55, 0.24);
shLampD.position.set(lx, 0.004, lz);
gD.add(shLampD);
}
// Bangku kayu kanan depan (3.2, 0, 1.4)
buildParkBench(gD, 3.2, 1.4, -0.52);
// 8 semak Set D
const bushesD = [
[-4.4, 1.4, 0.92],
[-3.0, -3.0, 0.88],
[-0.9, -3.1, 0.82],
[1.0, -3.1, 0.84],
[3.5, -2.9, 0.92],
[4.4, 0.3, 0.9],
[3.9, 2.3, 0.84],
[-3.4, 2.5, 0.86]
];
for (const [bx, bz, bs] of bushesD) {
buildLocalBush(gD, bx, bz, bs, true);
}
// ±60 bunga kecil PRNG Set D (terutama sepertiga bawah komposisi poster)
buildFlowerInstances(gD, 62, rngD, (fx, fz) => {
if (Math.abs(fx) < 0.78 && fz > -1.3 && fz < 3.8) return true;
if (Math.hypot(fx - 2.25, fz + 2.0) < 0.95) return true;
if (Math.hypot(fx - 3.2, fz - 1.4) < 0.95) return true;
return false;
});
// NPC denim melambai (-1.4, 0, 0.4) + NPC mustard latar (3.4, 0, -3.0)
const guestD = makeHero({ shirt: '#4A6583', blinkSeed: 31 });
guestD.group.position.set(-1.4, 0, 0.4);
guestD.group.rotation.y = 0.48;
guestD.parts.shoulderR.rotation.z = -2.35;
guestD.parts.elbowR.rotation.z = -0.35;
gD.add(guestD.group);
const shGuestD = contactShadow(0.75, 0.25);
shGuestD.position.set(-1.4, 0.004, 0.4);
gD.add(shGuestD);
npcs.push(guestD);
refs.guestD = guestD;
const npcMustardD = makeHero({ shirt: '#D9A441', blinkSeed: 32 });
npcMustardD.group.position.set(3.4, 0, -3.0);
npcMustardD.group.rotation.y = -0.55;
gD.add(npcMustardD.group);
const shMustD = contactShadow(0.75, 0.24);
shMustD.position.set(3.4, 0.004, -3.0);
gD.add(shMustD);
npcs.push(npcMustardD);
// ==================== FISIKA PROPERTI MURNI DETERMINISTIK ====================
refs.pulseScale = function (t, hz) {
const s = Math.max(0, Math.sin(t * 2 * Math.PI * hz));
return 1 + 0.09 * Math.pow(s, 3);
};
refs.wheelAngle = function (t) {
if (t < 15.79) return 0;
const dt = t - 15.79;
return (14 / 0.25) * (1 - Math.exp(-0.25 * dt));
};
refs.coffeeRipple = function (t) {
if (t < 25.36 || t > 30.80) return 0;
return 0.004 * Math.sin(t * 2 * Math.PI * 2.333);
};
refs.ekgX = function (t) {
if (t < 15.79 || t > 36.99) return 0;
return -((t * 0.55) % 0.9);
};
refs.columnH = function (t) {
if (t <= 31.24) return 0.3;
if (t >= 36.55) return 1.32;
const u = invLerp(31.24, 36.55, t);
const stepIdx = Math.min(6, Math.floor(u * 7));
const stepFrac = ss(0, 1, (u * 7) - stepIdx);
const level = (stepIdx + stepFrac) / 7;
return lerp(0.3, 1.32, level);
};
refs.growScale = function (t) {
return 0.8 + 0.55 * ss(37.2, 43.0, t);
};
refs.coinY = function (t) {
return 1.55 + 0.10 * Math.sin(t * 1.7);
};
refs.coinRot = function (t) {
return t * 0.9;
};
refs.odoAngle = function (t) {
if (t <= 7.92) return 0;
if (t >= 15.35) return 24;
return 24 * ss(7.92, 15.35, t);
};
const wheelThetaEndB = refs.wheelAngle(36.99);
const wheelOmegaEndB = 14 * Math.exp(-0.25 * (36.99 - 15.79));
window.__physicsReport = {
pulseTurboHz: 2.333,
pulseNormalHz: 1.167,
wheelOmega0: 14,
wheelOmegaEndB: Number(wheelOmegaEndB.toFixed(4)),
wheelTheta: Number(wheelThetaEndB.toFixed(4)),
coffeeHz: 2.333,
columnMax: 1.32,
growFrom: 0.8,
growTo: 1.35
};
}
// __PART3__
const ACTIONS = [
[0.05, () => {
hero.setExpression('surprised', { duration: 0.01 });
hero.setPose({
upper: { x: 0.14 }, head: { x: 0.1 },
shoulderL: { x: -0.55, z: 0.25 }, shoulderR: { x: -0.55, z: -0.25 },
elbowL: { x: -2.1 }, elbowR: { x: -2.1 },
hipL: { x: -1.5 }, hipR: { x: -1.5 }, kneeL: { x: 1.5 }, kneeR: { x: 1.5 }
});
}],
[2.40, () => {
hero.faceTo({ x: 1.55, z: -1.7 });
hero.setPose({ head: { x: -0.18 }, shoulderR: { x: -2.2, z: -0.15 }, elbowR: { x: -0.2 } });
}],
[4.60, () => {
hero.teleport(-1.7, 0, 0.15, 0);
hero.setPose({
hipL: { x: 0 }, hipR: { x: 0 }, kneeL: { x: 0 }, kneeR: { x: 0 },
upper: { x: 0.05 }, head: { x: 0.05 },
shoulderL: { x: -0.55, z: 0.25 }, shoulderR: { x: -0.55, z: -0.25 },
elbowL: { x: -2.1 }, elbowR: { x: -2.1 }
});
}],
[6.00, () => {
hero.walkTo({ x: 0.4, z: 0.6 }, { speed: 0.85 });
hero.setExpression('worried', { duration: 0.4 });
}],
[7.92, () => {
hero.faceTo({ x: 0.1, z: -3.05 });
hero.setPose({ shoulderR: { x: -2.5, z: -0.1 }, elbowR: { x: -0.15 }, head: { x: -0.32 }, upper: { x: -0.03 } });
}],
[10.20, () => {
hero.walkTo({ x: -1.9, z: 0.6 }, { speed: 0.9 });
hero.setPose({ shoulderR: { x: 0 }, elbowR: { x: 0 }, head: { x: 0 }, upper: { x: 0 } });
}],
[11.80, () => {
hero.faceTo({ x: 1.55, z: -1.7 });
hero.setPose({ shoulderL: { x: -2.3, z: 0.2 }, elbowL: { x: -0.15 }, head: { x: -0.2 } });
hero.setExpression('surprised', { duration: 0.3 });
}],
[13.60, () => {
hero.setPose({ shoulderL: { x: 0 }, elbowL: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: -2.9, z: 0.6 }, { speed: 0.95 });
hero.setExpression('worried', { duration: 0.4 });
}],
[15.79, () => {
hero.teleport(120 - 3.1, 0, 0.9, Math.PI / 2);
hero.walkTo({ x: 120 - 2.2, z: 0.9 }, { speed: 0.92 });
hero.setExpression('happy', { duration: 0.35 });
}],
[17.40, () => {
hero.faceTo({ x: 120 - 2.7, z: -2.7 });
hero.setPose({ shoulderR: { x: -2.4, z: -0.15 }, elbowR: { x: -0.15 }, head: { x: -0.22 } });
}],
[19.60, () => {
hero.walkTo({ x: 120 - 0.1, z: 0.9 }, { speed: 0.95 });
hero.setPose({ shoulderR: { x: 0 }, elbowR: { x: 0 }, head: { x: 0 } });
}],
[20.80, () => {
hero.faceTo({ x: 120 - 0.1, z: -2.3 });
hero.setPose({ shoulderL: { x: -2.3, z: 0.2 }, elbowL: { x: -0.15 }, head: { x: 0.12 } });
hero.setExpression('surprised', { duration: 0.3 });
}],
[22.60, () => {
hero.walkTo({ x: 120 + 2.0, z: 0.9 }, { speed: 0.95 });
hero.setPose({ shoulderL: { x: 0 }, elbowL: { x: 0 }, head: { x: 0 } });
}],
[23.60, () => {
hero.faceTo({ x: 120 + 2.3, z: -2.5 });
hero.setPose({ shoulderR: { x: -2.7, z: -0.1 }, elbowR: { x: -0.1 }, head: { x: -0.4 } });
hero.setExpression('happy', { duration: 0.35 });
}],
[25.36, () => {
hero.walkTo({ x: 120 - 1.55, z: 1.35 }, { speed: 1.4 });
hero.setPose({ shoulderR: { x: 0 }, elbowR: { x: 0 }, head: { x: 0 } });
hero.setExpression('worried', { duration: 0.4 });
}],
[27.20, () => {
hero.faceTo({ x: 120 - 2.8, z: 0.5 });
hero.setPose({
upper: { x: 0.18 }, head: { x: 0.2 },
shoulderL: { x: -0.55, z: 0.25 }, shoulderR: { x: -0.55, z: -0.25 },
elbowL: { x: -2.1 }, elbowR: { x: -2.1 }
});
}],
[28.80, () => {
hero.walkTo({ x: 120 + 0.35, z: 1.55 }, { speed: 0.9 });
hero.setPose({
upper: { x: 0 }, head: { x: 0 },
shoulderL: { x: 0 }, shoulderR: { x: 0 }, elbowL: { x: 0 }, elbowR: { x: 0 }
});
}],
[29.60, () => {
hero.faceTo({ x: 120 + 0.35, z: 1.0 });
hero.setPose({ upper: { x: 0.22 }, head: { x: 0.3 }, shoulderR: { x: -1.2, z: -0.2 }, elbowR: { x: -0.7 } });
}],
[31.24, () => {
hero.walkTo({ x: 120 + 2.9, z: 0.9 }, { speed: 1.0 });
hero.setPose({ upper: { x: 0 }, head: { x: 0 }, shoulderR: { x: 0 }, elbowR: { x: 0 } });
hero.setExpression('worried', { duration: 0.35 });
}],
[32.60, () => {
hero.faceTo({ x: 120 + 3.2, z: -0.7 });
hero.setPose({
upper: { x: 0.28 }, head: { x: 0.18 },
shoulderL: { x: -0.7, z: 0.3 }, shoulderR: { x: -0.7, z: -0.3 },
elbowL: { x: -0.9 }, elbowR: { x: -0.9 }
});
}],
[34.40, () => {
hero.walkTo({ x: 120 + 1.55, z: 1.35 }, { speed: 0.95 });
hero.setPose({
upper: { x: 0.05 }, head: { x: 0 },
shoulderL: { x: 0 }, shoulderR: { x: 0 }, elbowL: { x: 0 }, elbowR: { x: 0 }
});
}],
[35.20, () => {
hero.faceTo({ x: 121.55, z: 0.75 });
hero.pickUp(heartModel, 2);
}],
[36.20, () => {
hero.faceTo({ x: 120 + 2.7, z: 1.7 });
hero.setPose({ head: { x: 0.15 } });
hero.setExpression('happy', { duration: 0.4 });
}],
[36.99, () => {
hero.putDown();
hero.teleport(240 - 3.3, 0, 0.9, Math.PI / 2);
hero.walkTo({ x: 240 - 1.6, z: 0.9 }, { speed: 1.05 });
hero.setExpression('happy', { duration: 0.35 });
}],
[39.20, () => {
hero.faceTo({ x: 240 - 2.0, z: -1.9 });
hero.setPose({ shoulderR: { x: -2.5, z: -0.12 }, elbowR: { x: -0.12 }, head: { x: -0.3 } });
}],
[41.00, () => {
hero.walkTo({ x: 240 + 1.2, z: 0.9 }, { speed: 1.1 });
hero.setPose({ shoulderR: { x: 0 }, elbowR: { x: 0 }, head: { x: 0 } });
}],
[42.60, () => {
hero.faceTo({ x: 240 + 1.9, z: -2.1 });
hero.setPose({ shoulderL: { x: -2.4, z: 0.2 }, elbowL: { x: -0.12 }, head: { x: -0.18 } });
}],
[43.57, () => {
hero.walkTo({ x: 240 + 2.6, z: 0.9 }, { speed: 1.05 });
hero.setPose({ shoulderL: { x: 0 }, elbowL: { x: 0 }, head: { x: 0 } });
}],
[45.00, () => {
hero.hop(0.16);
hero.setPose({
shoulderL: { x: -2.8, z: 0.55 }, shoulderR: { x: -2.8, z: -0.55 },
elbowL: { x: -0.2 }, elbowR: { x: -0.2 }, head: { x: -0.22 }
});
}],
[46.40, () => {
hero.setPose({ shoulderL: { x: -0.4, z: 0.4 }, shoulderR: { x: -0.4, z: -0.4 }, head: { x: 0 } });
hero.walkTo({ x: 240 + 3.2, z: 0.9 }, { speed: 1.0 });
}],
[49.16, () => {
hero.teleport(360 + 0, 0, 1.1, 0);
hero.setExpression('happy', { duration: 0.4 });
hero.setPose({
upper: { x: -0.03 }, head: { x: -0.1 },
shoulderL: { x: -0.4, z: 0.45 }, shoulderR: { x: -0.4, z: -0.45 }
});
}],
[50.60, () => {
hero.faceTo({ x: 360 + 0, z: 6 });
hero.setPose({ shoulderR: { x: -1.4, z: -0.4 }, elbowR: { x: -0.5 }, head: { x: 0.06 } });
}],
[54.90, () => {
hero.setExpression('surprised', { duration: 0.3 });
hero.faceTo({ x: 360 - 0.98, z: -1.6 });
hero.setPose({ shoulderL: { x: -2.6, z: 0.15 }, elbowL: { x: -0.12 }, head: { x: -0.25 }, upper: { x: -0.04 } });
}],
[56.80, () => {
hero.setExpression('happy', { duration: 0.4 });
hero.faceTo({ x: 360 + 0, z: 6 });
hero.setPose({
shoulderR: { x: -2.5, z: -0.5 }, elbowR: { x: -0.3 },
shoulderL: { x: -0.4, z: 0.5 }, head: { x: -0.14 }, upper: { x: 0 }
});
}]
];
const DT_SIM = 1 / 30;
function advanceSim(t) {
const target = clamp(t, 0, TOTAL);
if (target + 1e-6 < simT) {
resetSim();
}
while (simT + DT_SIM * 0.5 < target) {
simT = Math.min(target, simT + DT_SIM);
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= simT + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
hero.update(simT);
for (let i = 0; i < npcs.length; i++) {
if (npcs[i] && npcs[i].update) npcs[i].update(simT);
}
}
}
function smootherstep(a, b, x) {
const u = clamp(invLerp(a, b, x), 0, 1);
return u * u * u * (u * (u * 6 - 15) + 10);
}
const CAM_SEGS = [
// Set A (0 .. 15.79)
[0.00, 2.40, [-0.10, 1.50, 5.30], [0.05, 1.55, 5.45], [-0.10, 1.10, -1.45], [-0.05, 1.12, -1.45], 46, 46], // A1 poster
[2.40, 4.60, [0.05, 1.55, 5.45], [0.75, 1.62, 4.35], [-0.05, 1.12, -1.45], [-0.10, 1.20, -1.50], 46, 43], // A2 orbit
[4.60, 6.00, [0.75, 1.62, 4.35], [-0.85, 1.68, 4.35], [-0.10, 1.20, -1.50], [-0.70, 1.05, -0.40], 43, 44], // A3 pull-back
[6.00, 7.92, [-0.85, 1.68, 4.35], [0.25, 1.60, 4.25], [-0.70, 1.05, -0.40], [0.25, 1.12, -0.55], 44, 43], // A4 tracking
[7.92, 10.20, [0.25, 1.60, 4.25], [0.45, 1.85, 4.10], [0.25, 1.12, -0.55], [0.20, 1.58, -1.75], 43, 42], // A5 tilt-up odo
[10.20, 11.80, [0.45, 1.85, 4.10], [-1.35, 1.62, 4.25], [0.20, 1.58, -1.75], [-1.10, 1.10, -0.55], 42, 43], // A6 track left
[11.80, 13.60, [-1.35, 1.62, 4.25], [-0.45, 1.65, 4.15], [-1.10, 1.10, -0.55], [0.10, 1.22, -1.25], 43, 42], // A7 orbit heart
[13.60, 15.35, [-0.45, 1.65, 4.15], [-2.15, 1.58, 3.95], [0.10, 1.22, -1.25], [-2.45, 1.05, 0.25], 42, 45], // A8 track door
[15.35, 15.79, [-2.15, 1.58, 3.95], [-3.20, 1.55, 2.75], [-2.45, 1.05, 0.25], [-3.80, 1.10, 0.50], 45, 58], // A9 whip to B
// Set B (15.79 .. 36.99)
[15.79, 17.40, [116.80, 1.75, 4.70], [117.75, 1.68, 4.55], [118.40, 1.15, -1.10], [117.95, 1.22, -1.25], 54, 43], // B1 wide lab
[17.40, 19.60, [117.75, 1.68, 4.55], [118.55, 1.72, 4.35], [117.95, 1.22, -1.25], [117.70, 1.30, -1.35], 43, 42], // B2 orbit whale
[19.60, 20.80, [118.55, 1.72, 4.35], [119.75, 1.62, 4.20], [117.70, 1.30, -1.35], [119.85, 1.08, -0.85], 42, 42], // B3 track wheel
[20.80, 22.60, [119.75, 1.62, 4.20], [120.05, 1.48, 3.55], [119.85, 1.08, -0.85], [119.90, 0.98, -1.05], 42, 40], // B4 push-in wheel
[22.60, 23.60, [120.05, 1.48, 3.55], [121.65, 1.60, 4.15], [119.90, 0.98, -1.05], [121.95, 1.15, -0.95], 40, 42], // B5 track humming
[23.60, 25.36, [121.65, 1.60, 4.15], [121.85, 1.78, 4.30], [121.95, 1.15, -0.95], [122.05, 1.38, -1.15], 42, 42], // B6 tilt humming
[25.36, 27.20, [121.85, 1.78, 4.30], [119.60, 1.65, 4.40], [122.05, 1.38, -1.15], [118.60, 1.02, 0.95], 42, 43], // B7 track bed
[27.20, 28.80, [119.60, 1.65, 4.40], [119.45, 1.58, 4.15], [118.60, 1.02, 0.95], [118.50, 1.00, 1.00], 43, 42], // B8 med bed+EKG
[28.80, 29.60, [119.45, 1.58, 4.15], [120.20, 1.58, 3.95], [118.50, 1.00, 1.00], [120.35, 1.02, 1.15], 42, 42], // B9 track coffee
[29.60, 31.24, [120.20, 1.58, 3.95], [120.45, 1.45, 3.40], [120.35, 1.02, 1.15], [120.35, 0.95, 1.18], 42, 40], // B10 push coffee
[31.24, 32.60, [120.45, 1.45, 3.40], [122.35, 1.65, 4.25], [120.35, 0.95, 1.18], [122.95, 1.12, 0.15], 40, 42], // B11 track stair
[32.60, 34.40, [121.55, 1.70, 4.35], [121.85, 1.75, 4.15], [123.00, 1.12, -0.10], [123.05, 1.18, -0.15], 42, 42], // B12 orbit stair
[34.40, 35.20, [121.85, 1.75, 4.15], [121.95, 1.60, 4.35], [123.05, 1.18, -0.15], [121.70, 1.02, 0.95], 42, 42], // B13 track table
[35.20, 36.20, [121.95, 1.60, 4.35], [122.10, 1.55, 4.15], [121.70, 1.02, 0.95], [121.85, 1.05, 1.05], 42, 42], // B14 med heart70
[36.20, 36.99, [122.10, 1.55, 4.15], [123.60, 1.85, 4.65], [121.85, 1.05, 1.05], [124.50, 1.15, 0.80], 42, 60], // B15 whip to C
// Set C (36.99 .. 49.16)
[36.99, 39.20, [236.90, 1.72, 4.55], [238.25, 1.65, 4.35], [237.80, 1.12, -0.35], [238.25, 1.25, -0.75], 55, 43], // C1 track jog in
[39.20, 41.00, [238.25, 1.65, 4.35], [238.95, 1.72, 4.20], [238.25, 1.25, -0.75], [238.15, 1.32, -0.85], 43, 42], // C2 orbit growHeart
[41.00, 42.60, [238.95, 1.72, 4.20], [241.05, 1.65, 4.35], [238.15, 1.32, -0.85], [241.35, 1.15, -0.55], 42, 42], // C3 track statue
[42.60, 43.57, [241.05, 1.65, 4.35], [241.65, 1.68, 4.25], [241.35, 1.15, -0.55], [241.65, 1.22, -0.75], 42, 42], // C4 pan statue
[43.57, 45.00, [241.65, 1.68, 4.25], [242.45, 1.62, 4.10], [241.65, 1.22, -0.75], [242.55, 1.12, 0.25], 42, 42], // C5 track lamps
[45.00, 46.40, [242.45, 1.62, 4.10], [242.85, 1.56, 3.65], [242.55, 1.12, 0.25], [242.65, 1.15, 0.65], 42, 41], // C6 med hop orbit
[46.40, 49.16, [242.85, 1.56, 3.65], [244.40, 2.65, 4.80], [242.65, 1.15, 0.65], [245.50, 1.45, -0.40], 41, 58], // C7 fly-through D
// Set D (49.16 .. 59.7667)
[49.16, 50.60, [359.75, 2.45, 5.60], [359.95, 1.60, 5.05], [360.00, 1.10, -0.40], [360.00, 1.02, -0.20], 54, 47], // D1 crane down
[50.60, 54.90, [359.95, 1.60, 5.05], [360.20, 1.58, 4.95], [360.00, 1.02, -0.20], [360.00, 1.02, -0.25], 47, 47], // D2 med question
[54.90, 56.80, [360.20, 1.58, 4.95], [359.80, 1.58, 5.05], [360.00, 1.02, -0.25], [359.85, 1.05, -0.30], 47, 47], // D3 tilt gold coin
[56.80, TOTAL, [359.85, 1.58, 5.10], [360.02, 1.60, 4.95], [360.00, 1.02, -0.25], [360.00, 1.02, -0.25], 47, 47]  // D4 poster closing
];
const CARD_SCHED = [
['card-hook', -0.35, 7.60],
['card-hitung', 7.92, 15.50],
['card-hewan', 15.79, 25.10],
['card-tidur', 25.36, 31.00],
['card-tangga', 31.24, 36.80],
['card-adaptasi', 36.99, 43.40],
['card-berkesan', 43.57, 49.00],
['card-tanya', 49.16, 54.70],
['card-tease', 54.90, TOTAL + 0.5]
];
function showCard(id, t0, t1, t) {
const el = document.getElementById(id);
if (!el) return;
if (t < t0 || t > t1) {
el.style.opacity = '0';
el.style.pointerEvents = 'none';
return;
}
const fadeIn = clamp((t - t0) / 0.28, 0, 1);
const fadeOut = clamp((t1 - t) / 0.25, 0, 1);
const alpha = Math.min(fadeIn, fadeOut);
let sc = 1;
if (fadeIn < 1) {
sc = fadeIn < 0.72
? lerp(0.7, 1.04, fadeIn / 0.72)
: lerp(1.04, 1.0, (fadeIn - 0.72) / 0.28);
}
el.style.opacity = alpha.toFixed(3);
el.style.transform = `scale(${sc.toFixed(3)})`;
}
function applyFrame(t) {
const tt = clamp(t, 0, TOTAL);
advanceSim(tt);
// Jantung TURBO & NORMAL
const turboS = refs.pulseScale(tt, 2.333);
const turboY = 1 - 0.55 * (turboS - 1);
if (refs.heartA) {
refs.heartA.scale.set(turboS, turboY, turboS);
}
if (refs.heartStatueC) {
refs.heartStatueC.scale.set(turboS, turboY, turboS);
}
if (refs.heartStatue) {
refs.heartStatue.scale.set(turboS, turboY, turboS);
}
if (heartModel) {
const normS = refs.pulseScale(tt, 1.167);
heartModel.scale.setScalar(normS);
}
// Odometer drums
if (refs.odoDrums && refs.odoAngle) {
const baseAng = refs.odoAngle(tt);
for (let i = 0; i < refs.odoDrums.length; i++) {
refs.odoDrums[i].rotation.x = baseAng * (1 + i * 0.37);
}
}
// Set B: roda tikus, kolibri, paus
if (refs.mouseWheel && refs.wheelAngle) {
refs.mouseWheel.rotation.z = -refs.wheelAngle(tt);
}
if (refs.humming) {
refs.humming.position.y = 1.75 + 0.07 * Math.sin(tt * 9);
const wingA = 0.35 * Math.sin(tt * 2 * Math.PI * 40);
if (refs.hummingWingL) refs.hummingWingL.rotation.z = wingA;
if (refs.hummingWingR) refs.hummingWingR.rotation.z = -wingA;
if (refs.humming.children) {
for (let i = 0; i < refs.humming.children.length; i++) {
const ch = refs.humming.children[i];
if (ch.name === 'wingL') ch.rotation.z = wingA;
else if (ch.name === 'wingR') ch.rotation.z = -wingA;
}
}
}
if (refs.whale) {
refs.whale.position.y = 1.45 + 0.05 * Math.sin(tt * 1.4);
refs.whale.rotation.z = 0.03 * Math.sin(tt * 1.1);
if (refs.whaleTail) {
refs.whaleTail.rotation.x = 0.14 * Math.sin(tt * 1.8);
} else if (refs.whale.children) {
for (let i = 0; i < refs.whale.children.length; i++) {
if (refs.whale.children[i].name === 'tail') {
refs.whale.children[i].rotation.x = 0.14 * Math.sin(tt * 1.8);
}
}
}
}
// EKG & kopi
if (refs.ekgLine && refs.ekgX) {
refs.ekgLine.position.x = refs.ekgX(tt);
}
if (refs.ekgDot) {
refs.ekgDot.scale.setScalar(turboS);
}
if (refs.coffee && refs.coffeeRipple) {
const cY0 = typeof refs.coffeeY0 === 'number' ? refs.coffeeY0 : 0.78;
refs.coffee.position.y = cY0 + refs.coffeeRipple(tt);
}
// Tabung tangga pivot bawah
if (refs.stairColumn && refs.columnH) {
const hNow = refs.columnH(tt);
const colY0 = typeof refs.stairColumnY0 === 'number' ? refs.stairColumnY0 : 0;
refs.stairColumn.scale.y = hNow / 1.32;
refs.stairColumn.position.y = colY0 + hNow * 0.5;
}
// Jantung tumbuh & lampu taman Set C
if (refs.growHeart && refs.growScale) {
refs.growHeart.scale.setScalar(refs.growScale(tt) * turboS);
}
if (refs.parkLamps) {
const lampS = 0.9 + 0.25 * ((turboS - 1) / 0.09);
for (let i = 0; i < refs.parkLamps.length; i++) {
refs.parkLamps[i].scale.setScalar(lampS);
}
}
// Koin Set D
if (refs.coin && refs.coinY && refs.coinRot) {
refs.coin.position.y = refs.coinY(tt);
refs.coin.rotation.y = refs.coinRot(tt);
}
// Awan C & D
if (refs.cloudsC) {
for (let i = 0; i < refs.cloudsC.length; i++) {
const c = refs.cloudsC[i];
const baseX = c.userData && typeof c.userData.baseX === 'number' ? c.userData.baseX : (240 - 6 + i * 4);
const spd = 0.22 + i * 0.05;
c.position.x = 240 + (((baseX - 240 + tt * spd + 9) % 18) - 9);
}
}
if (refs.cloudsD) {
for (let i = 0; i < refs.cloudsD.length; i++) {
const c = refs.cloudsD[i];
const baseX = c.userData && typeof c.userData.baseX === 'number' ? c.userData.baseX : (360 - 6 + i * 4);
const spd = 0.18 + i * 0.04;
c.position.x = 360 + (((baseX - 360 + tt * spd + 9) % 18) - 9);
}
}
// NPC & Jogger
if (refs.jogger) {
const jx = 240 + (((tt * 1.15 - 3.0 + 5.5) % 11) - 5.5);
refs.jogger.group.position.x = jx;
refs.jogger.group.position.y = Math.abs(Math.sin(tt * 7.5)) * 0.06;
if (refs.jogger.parts) {
const sw = Math.sin(tt * 7.5) * 0.65;
if (refs.jogger.parts.shoulderL) refs.jogger.parts.shoulderL.rotation.x = sw;
if (refs.jogger.parts.shoulderR) refs.jogger.parts.shoulderR.rotation.x = -sw;
if (refs.jogger.parts.hipL) refs.jogger.parts.hipL.rotation.x = -sw * 0.8;
if (refs.jogger.parts.hipR) refs.jogger.parts.hipR.rotation.x = sw * 0.8;
}
}
if (refs.guestD && refs.guestD.parts && refs.guestD.parts.shoulderR) {
refs.guestD.parts.shoulderR.rotation.z = -0.35 + 0.28 * Math.sin(tt * 3.8);
}
for (let i = 0; i < npcs.length; i++) {
const n = npcs[i];
if (n && n !== refs.jogger && n.parts && n.parts.shoulderR) {
n.parts.shoulderR.rotation.z = -0.25 + 0.18 * Math.sin(tt * 3.1 + i * 1.3);
}
}
// Kartu DOM
for (let i = 0; i < CARD_SCHED.length; i++) {
showCard(CARD_SCHED[i][0], CARD_SCHED[i][1], CARD_SCHED[i][2], tt);
}
const elSeries = document.getElementById('card-series');
if (elSeries) {
elSeries.style.opacity = tt >= 54.90 ? '0' : '1';
}
// Kamera
let seg = CAM_SEGS[CAM_SEGS.length - 1];
for (let i = 0; i < CAM_SEGS.length; i++) {
if (tt >= CAM_SEGS[i][0] && tt <= CAM_SEGS[i][1]) {
seg = CAM_SEGS[i];
break;
}
}
const e = smootherstep(seg[0], seg[1], tt);
const p0 = seg[2], p1 = seg[3], g0 = seg[4], g1 = seg[5];
const cx = lerp(p0[0], p1[0], e);
const cy = lerp(p0[1], p1[1], e);
const cz = lerp(p0[2], p1[2], e);
const tx = lerp(g0[0], g1[0], e);
const ty = lerp(g0[1], g1[1], e);
const tz = lerp(g0[2], g1[2], e);
const fov = lerp(seg[6], seg[7], e);
if (window.__app && window.__app.camera) {
const cam = window.__app.camera;
cam.position.set(cx, cy, cz);
if (Math.abs(cam.fov - fov) > 1e-4) {
cam.fov = fov;
cam.updateProjectionMatrix();
}
if (window.__app.controls) {
window.__app.controls.target.set(tx, ty, tz);
}
cam.lookAt(tx, ty, tz);
}
window.__focusX = tx;
window.__focusZ = tz;
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let prevNow = null;
let elapsed = 0;
function update(now) {
const ts = typeof now === 'number' ? now : performance.now();
if (prevNow === null) {
prevNow = ts;
}
const dt = clamp((ts - prevNow) * 0.001, 0, 0.1);
prevNow = ts;
elapsed = (elapsed + dt) % TOTAL;
applyFrame(elapsed);
}
return { group: root, recordFrame, update };
}
