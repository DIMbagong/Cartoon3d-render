import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';
const TOTAL = 59.63;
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
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => (a === b ? 0 : clamp((v - a) / (b - a), 0, 1));
function ss(a, b, x) {
const t = invLerp(a, b, x);
return t * t * (3 - 2 * t);
}
function addMesh(parent, geo, mat, opts = {}) {
const m = new THREE.Mesh(geo, mat);
if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
const noShadow = Boolean(opts.noShadow);
m.castShadow = !noShadow;
m.receiveShadow = !noShadow;
parent.add(m);
return m;
}
function makeClayTree(rng, h = 2.6, foliageCol = '#6E9465') {
const g = new THREE.Group();
const trunkMat = makeMat('wood', '#7A543B');
const leafMat = makeMat('toy', foliageCol);
const leafHi = makeMat('toy', '#8AB07D');
addMesh(g, new THREE.CylinderGeometry(0.11, 0.19, h * 0.52, 24), trunkMat, { pos: [0, h * 0.26, 0] });
const crowns = [
[0, h * 0.68, 0, h * 0.34, leafMat],
[-h * 0.16, h * 0.58, h * 0.1, h * 0.24, leafHi],
[h * 0.17, h * 0.60, -h * 0.08, h * 0.25, leafMat],
[0.02, h * 0.84, 0.04, h * 0.22, leafHi]
];
for (const [cx, cy, cz, cr, cm] of crowns) {
const wob = 0.94 + rng() * 0.12;
addMesh(g, new THREE.SphereGeometry(cr * wob, 28, 24), cm, { pos: [cx, cy, cz] });
}
const sh = contactShadow(h * 0.9, 0.28);
g.add(sh);
return g;
}
function makeBush(rng, r = 0.42, withFlowers = true) {
const g = new THREE.Group();
const bMat = makeMat('toy', '#6A8E62');
const fCols = ['#E8B84B', '#E57A6B', '#F2EDE2'];
addMesh(g, new THREE.SphereGeometry(r, 24, 20), bMat, { pos: [0, r * 0.72, 0], scale: [1.15, 0.85, 1.05] });
addMesh(g, new THREE.SphereGeometry(r * 0.72, 24, 20), bMat, { pos: [r * 0.65, r * 0.55, r * 0.2], scale: [1, 0.82, 1] });
if (withFlowers) {
for (let i = 0; i < 5; i++) {
const a = (i / 5) * Math.PI * 2 + rng() * 0.4;
const fm = makeMat('toy', fCols[i % fCols.length]);
addMesh(g, new THREE.SphereGeometry(0.045, 16, 14), fm, {
pos: [Math.cos(a) * r * 0.85, r * (0.68 + rng() * 0.35), Math.sin(a) * r * 0.85]
});
}
}
return g;
}
function makeCloud(rng, scale = 1) {
const g = new THREE.Group();
const mat = makeMat('toy', '#EFECE6');
const puffs = [
[0, 0, 0, 0.55],
[-0.48, -0.06, 0.05, 0.42],
[0.50, -0.05, -0.04, 0.44],
[-0.22, 0.22, 0.06, 0.38],
[0.24, 0.20, -0.05, 0.36]
];
for (const [x, y, z, r] of puffs) {
addMesh(g, new THREE.SphereGeometry(r * (0.95 + rng() * 0.1), 24, 20), mat, {
pos: [x, y, z],
noShadow: true
});
}
g.scale.setScalar(scale);
return g;
}
function makeNpc(opts = {}) {
const npc = makeHero({
shirt: opts.shirt || '#4A6583',
skin: opts.skin || PALETTE.skin,
hair: opts.hair || '#3B2B23',
pants: opts.pants || '#3C4654',
blinkSeed: opts.blinkSeed || 101
});
npc.group.scale.setScalar(opts.scale || 0.85);
return npc;
}
function makeHeart(r = 0.30) {
const g = new THREE.Group();
const orgMat = makeMat('organ', '#C0453E');
const pipeMat = makeMat('organ', '#A63A34');
const lobeGeo = new THREE.SphereGeometry(r * 0.58, 48, 36);
addMesh(g, lobeGeo, orgMat, { pos: [-r * 0.34, r * 0.22, 0], scale: [1.0, 1.05, 0.92] });
addMesh(g, lobeGeo, orgMat, { pos: [r * 0.34, r * 0.22, 0], scale: [1.0, 1.05, 0.92] });
addMesh(g, new THREE.ConeGeometry(r * 0.88, r * 1.35, 48, 1, false), orgMat, {
pos: [0, -r * 0.36, 0],
rot: [Math.PI, 0, 0],
scale: [1.0, 1.0, 0.86]
});
addMesh(g, new THREE.SphereGeometry(r * 0.22, 32, 24), orgMat, { pos: [0, -r * 0.92, 0] });
addMesh(g, new THREE.CapsuleGeometry(r * 0.14, r * 0.42, 16, 28), pipeMat, {
pos: [-r * 0.12, r * 0.78, 0.02],
rot: [0, 0, 0.18]
});
addMesh(g, new THREE.CapsuleGeometry(r * 0.11, r * 0.34, 16, 28), pipeMat, {
pos: [r * 0.20, r * 0.72, -0.02],
rot: [0, 0, -0.26]
});
return g;
}
function makeDoorFrame(h = 1.73, w = 0.85, color = '#8D5E3C') {
const g = new THREE.Group();
const mat = makeMat('wood', color);
const thick = 0.10;
const depth = 0.16;
addMesh(g, roundedBox(thick, h + thick, depth, 0.02, 3), mat, { pos: [-w * 0.5 - thick * 0.5, (h + thick) * 0.5, 0] });
addMesh(g, roundedBox(thick, h + thick, depth, 0.02, 3), mat, { pos: [w * 0.5 + thick * 0.5, (h + thick) * 0.5, 0] });
addMesh(g, roundedBox(w + thick * 2, thick, depth, 0.02, 3), mat, { pos: [0, h + thick * 0.5, 0] });
return g;
}
function makeAirplaneSeat(w = 0.48, pitch = 0.65) {
const g = new THREE.Group();
const fabric = makeMat('cloth', '#4A6583');
const frame = makeMat('metal', '#B8BFC8');
addMesh(g, roundedBox(w, 0.10, 0.44, 0.03, 3), fabric, { pos: [0, 0.36, 0] });
addMesh(g, roundedBox(w, 0.62, 0.10, 0.03, 3), fabric, { pos: [0, 0.68, -0.18], rot: [-0.12, 0, 0] });
addMesh(g, roundedBox(0.05, 0.18, 0.38, 0.015, 2), frame, { pos: [-w * 0.5 + 0.03, 0.48, 0] });
addMesh(g, roundedBox(0.05, 0.18, 0.38, 0.015, 2), frame, { pos: [w * 0.5 - 0.03, 0.48, 0] });
addMesh(g, roundedBox(0.06, 0.34, 0.06, 0.015, 2), frame, { pos: [-w * 0.36, 0.17, 0.10] });
addMesh(g, roundedBox(0.06, 0.34, 0.06, 0.015, 2), frame, { pos: [w * 0.36, 0.17, 0.10] });
addMesh(g, roundedBox(0.06, 0.34, 0.06, 0.015, 2), frame, { pos: [-w * 0.36, 0.17, -0.14] });
addMesh(g, roundedBox(0.06, 0.34, 0.06, 0.015, 2), frame, { pos: [w * 0.36, 0.17, -0.14] });
g.userData.pitch = pitch;
return g;
}
function makeBed(len = 1.70, w = 0.95) {
const g = new THREE.Group();
const wood = makeMat('wood', '#8B5D3E');
const sheet = makeMat('cloth', '#EFECE4');
const blanket = makeMat('cloth', '#8FA88B');
const pillow = makeMat('cloth', '#E09F3E');
addMesh(g, roundedBox(w + 0.08, 0.22, len + 0.08, 0.03, 3), wood, { pos: [0, 0.16, 0] });
addMesh(g, roundedBox(w + 0.08, 0.72, 0.08, 0.03, 3), wood, { pos: [0, 0.36, -len * 0.5 - 0.02] });
addMesh(g, roundedBox(w, 0.16, len, 0.04, 3), sheet, { pos: [0, 0.33, 0] });
addMesh(g, roundedBox(w + 0.02, 0.08, len * 0.62, 0.03, 3), blanket, { pos: [0, 0.40, len * 0.17] });
addMesh(g, roundedBox(w * 0.66, 0.11, 0.30, 0.04, 3), pillow, { pos: [0, 0.45, -len * 0.34] });
const sh = contactShadow(len * 1.05, 0.25);
g.add(sh);
return g;
}
export function buildScene() {
const root = new THREE.Group();
const gA = new THREE.Group(); gA.position.x = SET_X.A; root.add(gA);
const gB = new THREE.Group(); gB.position.x = SET_X.B; root.add(gB);
const gC = new THREE.Group(); gC.position.x = SET_X.C; root.add(gC);
const gD = new THREE.Group(); gD.position.x = SET_X.D; root.add(gD);
const refs = {};
const npcs = [];
let hero, heartModel, tray, simT = 0, firedIdx = 0;
function spawnHero() {
hero = makeHero({ blinkSeed: 4242 });
hero.group.position.set(0, 0, -1.4);
hero.group.rotation.y = 0;
root.add(hero.group);
heartModel = new THREE.Group();
const hm = makeHeart(0.30);
hm.position.y = 0.30;
heartModel.add(hm);
const p11 = makeLabelPlate('11 kg', { title: 'JANTUNG', w: 0.42, h: 0.18 });
p11.position.set(0, 0.09, 0.28);
heartModel.add(p11);
heartModel.position.set(SET_X.B + 2.5, 0.78, 0.6);
root.add(heartModel);
tray = new THREE.Group();
addMesh(tray, roundedBox(0.56, 0.04, 0.40, 0.015, 3), makeMat('wood', '#8E5E3E'), { pos: [0, 0.02, 0] });
addMesh(tray, new THREE.SphereGeometry(0.16, 28, 22, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), makeMat('toy', '#4A6583'), { pos: [-0.11, 0.15, 0] });
addMesh(tray, new THREE.SphereGeometry(0.145, 28, 20), makeMat('toy', '#EFECE3'), { pos: [-0.11, 0.15, 0], scale: [1, 0.72, 1] });
addMesh(tray, roundedBox(0.18, 0.07, 0.14, 0.02, 3), makeMat('toy', '#C96A42'), { pos: [0.13, 0.07, -0.05] });
addMesh(tray, new THREE.SphereGeometry(0.06, 20, 16), makeMat('toy', '#7E9E6B'), { pos: [0.13, 0.07, 0.10] });
tray.position.set(SET_X.C - 2.4, 0.95, -2.6);
root.add(tray);
}
function resetSim() {
if (hero) root.remove(hero.group);
if (heartModel) root.remove(heartModel);
if (tray) root.remove(tray);
spawnHero();
simT = 0;
firedIdx = 0;
}
spawnHero();
// ================= SET A: RUMAH PAGI MENYUSUT (x = 0) =================
const rngA = mulberry32(20261212);
addMesh(gA, roundedBox(13, 0.24, 10, 0.04, 3), makeMat('floor', PALETTE.floorWood), { pos: [0, -0.12, 0] });
addMesh(gA, roundedBox(4.4, 0.025, 3.0, 0.02, 3), makeMat('cloth', PALETTE.sage), { pos: [-0.2, 0.012, 0.2] });
// Dinding belakang rendah y=2.07 + bukaan jendela kanan + balok plafon
const wallCream = makeMat('wall', PALETTE.cream);
const beamWood = makeMat('wood', '#7E5338');
addMesh(gA, roundedBox(5.2, 2.07, 0.18, 0.03, 3), wallCream, { pos: [-1.4, 1.035, -3.2] });
addMesh(gA, roundedBox(1.8, 0.42, 0.18, 0.03, 3), wallCream, { pos: [2.1, 1.86, -3.2] });
addMesh(gA, roundedBox(1.8, 0.55, 0.18, 0.03, 3), wallCream, { pos: [2.1, 0.275, -3.2] });
addMesh(gA, roundedBox(1.0, 2.07, 0.18, 0.03, 3), wallCream, { pos: [3.5, 1.035, -3.2] });
// Kusen jendela & kaca
addMesh(gA, roundedBox(1.76, 1.06, 0.04, 0.01, 2), makeMat('glass', '#CFE2EE', { transparent: true, opacity: 0.35 }), { pos: [2.1, 1.08, -3.2], noShadow: true });
addMesh(gA, roundedBox(0.06, 1.06, 0.10, 0.015, 2), beamWood, { pos: [2.1, 1.08, -3.2] });
// Backdrop taman luar jendela
addMesh(gA, roundedBox(3.4, 2.2, 0.08, 0.02, 2), makeMat('toy', '#A8C996'), { pos: [2.2, 1.0, -4.3], noShadow: true });
addMesh(gA, new THREE.SphereGeometry(0.45, 24, 20), makeMat('toy', '#6A945E'), { pos: [1.5, 1.1, -4.1], scale: [1.2, 1, 0.35], noShadow: true });
addMesh(gA, new THREE.SphereGeometry(0.52, 24, 20), makeMat('toy', '#7DA46B'), { pos: [2.7, 1.2, -4.15], scale: [1.2, 1, 0.35], noShadow: true });
addMesh(gA, new THREE.SphereGeometry(0.24, 24, 20), makeMat('toy', '#F2C14E', { emissive: '#E6A832', emissiveIntensity: 0.35 }), { pos: [2.5, 1.72, -4.2], noShadow: true });
// Dinding samping kiri sebagian & balok plafon y=2.07
addMesh(gA, roundedBox(0.18, 2.07, 4.4, 0.03, 3), wallCream, { pos: [-3.9, 1.035, -1.1] });
for (const bz of [-2.4, -0.5, 1.4]) {
addMesh(gA, roundedBox(7.8, 0.12, 0.14, 0.02, 3), beamWood, { pos: [-0.1, 2.13, bz] });
}
// Kusen pintu standar (0, 0, -1.4) + plat 2,03 m
const doorA = makeDoorFrame(1.73, 0.85, '#8A5B3C');
doorA.position.set(0, 0, -1.4);
const plateDoor = makeLabelPlate('2,03 m', { title: 'KUSEN', w: 0.44, h: 0.18 });
plateDoor.position.set(0.68, 1.42, 0.06);
doorA.add(plateDoor);
gA.add(doorA);
refs.doorA = doorA;
// Lampu gantung bandul di (0.55, 2.07, -0.5)
const lampPivot = new THREE.Group();
lampPivot.position.set(0.55, 2.07, -0.5);
addMesh(lampPivot, new THREE.CylinderGeometry(0.012, 0.012, 0.39, 16), makeMat('metal', '#3B3A38'), { pos: [0, -0.195, 0] });
addMesh(lampPivot, new THREE.ConeGeometry(0.16, 0.14, 28, 1, false), makeMat('toy', '#E09F3E'), { pos: [0, -0.43, 0] });
addMesh(lampPivot, new THREE.SphereGeometry(0.055, 24, 18), makeMat('toy', '#FFF2CC', { emissive: '#FFD27D', emissiveIntensity: 0.75 }), { pos: [0, -0.49, 0], noShadow: true });
gA.add(lampPivot);
refs.lampPivot = lampPivot;
// Papan meteran dinding kiri (-2.6, 1.05, -3.1)
const ruler = new THREE.Group();
ruler.position.set(-2.6, 1.05, -3.1);
addMesh(ruler, roundedBox(0.32, 1.90, 0.05, 0.015, 3), makeMat('toy', '#F4EFE4'), { pos: [0, 0, 0] });
for (let h = 0.2; h <= 1.81; h += 0.2) {
const isRed = Math.abs(h - 1.73) < 0.12;
addMesh(ruler, roundedBox(0.18, 0.016, 0.02, 0.005, 2), makeMat('toy', isRed ? '#C94A38' : '#3E3A36'), {
pos: [-0.04, h - 0.95, 0.03]
});
}
addMesh(ruler, roundedBox(0.28, 0.022, 0.025, 0.005, 2), makeMat('toy', '#C94A38'), { pos: [0, 1.73 - 0.95, 0.032] });
gA.add(ruler);
refs.ruler = ruler;
// Sofa menyusut kiri depan (-2.2, 0, 0.9) + bantal + meja kopi
const sofaA = new THREE.Group();
sofaA.position.set(-2.2, 0, 0.9);
sofaA.rotation.y = 0.55;
const sofaMat = makeMat('cloth', '#7E997B');
addMesh(sofaA, roundedBox(1.35, 0.26, 0.58, 0.04, 3), sofaMat, { pos: [0, 0.18, 0] });
addMesh(sofaA, roundedBox(1.35, 0.44, 0.14, 0.04, 3), sofaMat, { pos: [0, 0.44, -0.22] });
addMesh(sofaA, roundedBox(0.14, 0.34, 0.58, 0.04, 3), sofaMat, { pos: [-0.62, 0.32, 0] });
addMesh(sofaA, roundedBox(0.14, 0.34, 0.58, 0.04, 3), sofaMat, { pos: [0.62, 0.32, 0] });
addMesh(sofaA, roundedBox(0.26, 0.24, 0.12, 0.04, 3), makeMat('cloth', '#E09F3E'), { pos: [-0.36, 0.38, -0.10], rot: [0, 0.15, 0.1] });
addMesh(sofaA, roundedBox(0.26, 0.24, 0.12, 0.04, 3), makeMat('cloth', '#D97B59'), { pos: [0.34, 0.38, -0.10], rot: [0, -0.15, -0.08] });
const shSofa = contactShadow(1.5, 0.25); sofaA.add(shSofa);
gA.add(sofaA);
addMesh(gA, roundedBox(0.75, 0.06, 0.44, 0.02, 3), beamWood, { pos: [-1.45, 0.28, 1.45], rot: [0, 0.55, 0] });
addMesh(gA, roundedBox(0.55, 0.24, 0.32, 0.02, 3), beamWood, { pos: [-1.45, 0.13, 1.45], rot: [0, 0.55, 0] });
// Rak buku kanan (2.7, 0, -2.2)
const shelfA = new THREE.Group();
shelfA.position.set(2.7, 0, -2.2);
addMesh(shelfA, roundedBox(0.08, 1.45, 0.34, 0.02, 3), beamWood, { pos: [-0.42, 0.725, 0] });
addMesh(shelfA, roundedBox(0.08, 1.45, 0.34, 0.02, 3), beamWood, { pos: [0.42, 0.725, 0] });
const bookCols = ['#4A6583', '#E09F3E', '#8FA88B', '#C9684B', '#7A5B7A'];
for (let row = 0; row < 3; row++) {
const sy = 0.22 + row * 0.46;
addMesh(shelfA, roundedBox(0.88, 0.05, 0.34, 0.015, 3), beamWood, { pos: [0, sy, 0] });
for (let b = 0; b < 5; b++) {
const bh = 0.24 + ((row + b) % 3) * 0.04;
addMesh(shelfA, roundedBox(0.08, bh, 0.22, 0.012, 2), makeMat('toy', bookCols[(row * 2 + b) % bookCols.length]), {
pos: [-0.28 + b * 0.13, sy + 0.025 + bh * 0.5, 0]
});
}
}
const shShelf = contactShadow(1.05, 0.24); shelfA.add(shShelf);
gA.add(shelfA);
// Meja makan kecil kanan depan (2.3, 0, 1.1) + 2 kursi mungil
addMesh(gA, new THREE.CylinderGeometry(0.46, 0.46, 0.05, 32), beamWood, { pos: [2.3, 0.56, 1.1] });
addMesh(gA, new THREE.CylinderGeometry(0.07, 0.14, 0.54, 24), beamWood, { pos: [2.3, 0.27, 1.1] });
for (const sx of [-0.58, 0.58]) {
addMesh(gA, roundedBox(0.30, 0.05, 0.30, 0.015, 3), makeMat('toy', '#D6C7B2'), { pos: [2.3 + sx, 0.34, 1.1] });
addMesh(gA, roundedBox(0.06, 0.34, 0.30, 0.015, 3), makeMat('toy', '#D6C7B2'), { pos: [2.3 + sx * 1.2, 0.50, 1.1] });
}
// Pot tanaman, lukisan dinding gunung, jam dinding
addMesh(gA, new THREE.CylinderGeometry(0.16, 0.12, 0.26, 24), makeMat('toy', '#C46D4E'), { pos: [-3.1, 0.13, -2.5] });
addMesh(gA, new THREE.SphereGeometry(0.22, 24, 20), makeMat('toy', '#6E9465'), { pos: [-3.1, 0.38, -2.5], scale: [1, 1.25, 1] });
addMesh(gA, roundedBox(0.86, 0.54, 0.04, 0.015, 3), beamWood, { pos: [-1.2, 1.38, -3.09] });
addMesh(gA, roundedBox(0.76, 0.44, 0.02, 0.01, 2), makeMat('toy', '#DCE4EC'), { pos: [-1.2, 1.38, -3.07] });
addMesh(gA, new THREE.ConeGeometry(0.18, 0.24, 24), makeMat('toy', '#6E8599'), { pos: [-1.32, 1.31, -3.05], scale: [1, 1, 0.2] });
addMesh(gA, new THREE.ConeGeometry(0.15, 0.20, 24), makeMat('toy', '#8FA88B'), { pos: [-1.08, 1.29, -3.05], scale: [1, 1, 0.2] });
addMesh(gA, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 28), makeMat('toy', '#F5F1E8'), { pos: [0.85, 1.56, -3.09], rot: [Math.PI * 0.5, 0, 0] });
addMesh(gA, roundedBox(0.018, 0.11, 0.015, 0.004, 2), makeMat('toy', '#2E2A26'), { pos: [0.85, 1.60, -3.065] });
addMesh(gA, roundedBox(0.08, 0.016, 0.015, 0.004, 2), makeMat('toy', '#2E2A26'), { pos: [0.89, 1.56, -3.065] });
// Tamu normal (skala 0.85) di (1.35, 0, -0.7)
const guestA = makeNpc({ shirt: PALETTE.denim, scale: 0.85, blinkSeed: 211 });
guestA.group.position.set(1.35, 0, -0.7);
guestA.group.rotation.y = -0.65;
gA.add(guestA.group);
npcs.push(guestA);
refs.guestA = guestA;
const shHeroA = contactShadow(0.95, 0.26);
shHeroA.position.set(0, 0.004, -1.4);
gA.add(shHeroA);
// ================= SET B: LAB SKALA (x = 120) =================
addMesh(gB, roundedBox(13, 0.24, 10, 0.04, 3), makeMat('floor', '#E8E3D8'), { pos: [0, -0.12, 0] });
const labWall = makeMat('wall', '#DCE6EE');
addMesh(gB, roundedBox(8.2, 2.7, 0.18, 0.03, 3), labWall, { pos: [-1.4, 1.35, -3.4] });
addMesh(gB, roundedBox(1.8, 0.65, 0.18, 0.03, 3), labWall, { pos: [3.6, 2.375, -3.4] });
addMesh(gB, roundedBox(1.8, 0.72, 0.18, 0.03, 3), labWall, { pos: [3.6, 0.36, -3.4] });
addMesh(gB, roundedBox(1.6, 2.7, 0.18, 0.03, 3), labWall, { pos: [5.3, 1.35, -3.4] });
addMesh(gB, roundedBox(1.76, 1.33, 0.04, 0.01, 2), makeMat('glass', '#CFE2EE', { transparent: true, opacity: 0.32 }), { pos: [3.6, 1.385, -3.4], noShadow: true });
// Backdrop lapangan kanan
addMesh(gB, roundedBox(3.4, 2.4, 0.08, 0.02, 2), makeMat('toy', '#B5D1A2'), { pos: [3.6, 1.1, -4.5], noShadow: true });
addMesh(gB, new THREE.SphereGeometry(0.42, 24, 20), makeMat('toy', '#759B69'), { pos: [3.1, 1.25, -4.3], scale: [1.3, 1, 0.35], noShadow: true });
// Papan tulis geometri kiri belakang
addMesh(gB, roundedBox(1.9, 1.05, 0.06, 0.02, 3), makeMat('wood', '#8B5E3E'), { pos: [-2.5, 1.48, -3.28] });
addMesh(gB, roundedBox(1.76, 0.92, 0.03, 0.01, 2), makeMat('toy', '#4E6B56'), { pos: [-2.5, 1.48, -3.25] });
for (let i = 0; i < 4; i++) {
addMesh(gB, roundedBox(0.55 - i * 0.08, 0.024, 0.015, 0.005, 2), makeMat('toy', '#EFECE4'), {
pos: [-2.85 + i * 0.06, 1.72 - i * 0.16, -3.23]
});
}
// Kolom perbandingan kiri (-3.2, 0, -1.6) + NPC Belanda mustard skala 0.92
const postMat = makeMat('metal', '#C8CFD6');
const markRed = makeMat('toy', '#C94A38');
addMesh(gB, roundedBox(0.75, 0.08, 0.55, 0.02, 3), postMat, { pos: [-3.2, 0.04, -1.6] });
addMesh(gB, new THREE.CylinderGeometry(0.035, 0.035, 2.1, 24), postMat, { pos: [-3.38, 1.05, -1.6] });
addMesh(gB, new THREE.CylinderGeometry(0.035, 0.035, 2.1, 24), postMat, { pos: [-3.02, 1.05, -1.6] });
addMesh(gB, roundedBox(0.24, 0.04, 0.08, 0.01, 2), markRed, { pos: [-3.38, 1.56, -1.56] });
addMesh(gB, roundedBox(0.24, 0.04, 0.08, 0.01, 2), markRed, { pos: [-3.02, 1.70, -1.56] });
// Bendera Belanda kecil merah-putih-biru di tiang kiri
addMesh(gB, roundedBox(0.24, 0.05, 0.02, 0.005, 2), makeMat('toy', '#C43D3B'), { pos: [-3.52, 2.02, -1.6] });
addMesh(gB, roundedBox(0.24, 0.05, 0.02, 0.005, 2), makeMat('toy', '#EFECE4'), { pos: [-3.52, 1.97, -1.6] });
addMesh(gB, roundedBox(0.24, 0.05, 0.02, 0.005, 2), makeMat('toy', '#35588A'), { pos: [-3.52, 1.92, -1.6] });
const dutch = makeNpc({ shirt: '#E09F3E', scale: 0.92, blinkSeed: 313 });
dutch.group.position.set(-3.2, 0, -0.9);
gB.add(dutch.group);
npcs.push(dutch);
refs.dutch = dutch;
// Dua timbangan pegas tengah (-0.9 dan 0.7, 0, -1.8)
function buildScaleRig(xPos, labelTxt, cubeCol, cubeSize) {
const baseG = new THREE.Group();
baseG.position.set(xPos, 0, -1.8);
addMesh(baseG, roundedBox(0.78, 0.12, 0.78, 0.03, 3), makeMat('metal', '#B8C0C8'), { pos: [0, 0.06, 0] });
const springMat = makeMat('metal', '#7D8792');
for (let s = 0; s < 5; s++) {
addMesh(baseG, new THREE.TorusGeometry(0.14, 0.022, 16, 28), springMat, {
pos: [0, 0.15 + s * 0.048, 0],
rot: [Math.PI * 0.5, 0, 0]
});
}
const dial = addMesh(baseG, new THREE.CylinderGeometry(0.11, 0.11, 0.04, 28), makeMat('toy', '#F4F1EA'), {
pos: [0, 0.14, 0.40],
rot: [Math.PI * 0.5, 0, 0]
});
addMesh(dial, roundedBox(0.015, 0.07, 0.015, 0.004, 2), markRed, { pos: [0, 0.025, 0.022] });
const platG = new THREE.Group();
platG.position.set(0, 0.42, 0);
addMesh(platG, roundedBox(0.72, 0.06, 0.72, 0.02, 3), makeMat('metal', '#D5DCE2'), { pos: [0, 0, 0] });
addMesh(platG, roundedBox(cubeSize, cubeSize, cubeSize, 0.03, 3), makeMat('toy', cubeCol), {
pos: [0, 0.03 + cubeSize * 0.5, 0]
});
const lbl = makeLabelPlate(labelTxt, { w: 0.46, h: 0.18 });
lbl.position.set(0, 0.03 + cubeSize * 0.5, cubeSize * 0.5 + 0.02);
platG.add(lbl);
baseG.add(platG);
const sh = contactShadow(0.95, 0.24); baseG.add(sh);
gB.add(baseG);
return platG;
}
refs.scale70 = buildScaleRig(-0.9, '70 kg', PALETTE.sage, 0.42);
refs.scale114 = buildScaleRig(0.7, '114 kg', '#C9684B', 0.50);
// Kubus vs pelat (2.1, 0, -2.3)
const cubeSet = new THREE.Group();
cubeSet.position.set(2.1, 0, -2.3);
addMesh(cubeSet, roundedBox(0.86, 0.18, 0.86, 0.03, 3), makeMat('metal', '#B8C0C8'), { pos: [0, 0.09, 0] });
addMesh(cubeSet, roundedBox(0.72, 0.04, 0.72, 0.01, 2), makeMat('toy', '#E09F3E'), { pos: [0, 0.20, 0] });
const cubeVol = addMesh(cubeSet, roundedBox(0.70, 0.70, 0.70, 0.03, 3), makeMat('glass', '#9CC4DC', { transparent: true, opacity: 0.38 }), {
pos: [0, 0.57, 0],
noShadow: true
});
gB.add(cubeSet);
refs.cubeVol = cubeVol;
// Jantung raksasa kanan (2.9, 0, -1.3) + kolom cairan di sampingnya
const pedG = new THREE.Group();
pedG.position.set(2.9, 0, -1.3);
addMesh(pedG, new THREE.CylinderGeometry(0.46, 0.52, 0.62, 32), makeMat('wall', '#D4DCE4'), { pos: [0, 0.31, 0] });
const giantHeart = makeHeart(0.55);
giantHeart.position.set(0, 1.15, 0);
pedG.add(giantHeart);
gB.add(pedG);
refs.giantHeart = giantHeart;
const colG = new THREE.Group();
colG.position.set(3.65, 0, -1.3);
addMesh(colG, new THREE.CylinderGeometry(0.22, 0.24, 0.14, 28), makeMat('metal', '#B8C0C8'), { pos: [0, 0.07, 0] });
addMesh(colG, new THREE.CylinderGeometry(0.16, 0.16, 1.50, 32), makeMat('glass', '#D5E8F2', { transparent: true, opacity: 0.35 }), {
pos: [0, 0.89, 0],
noShadow: true
});
const liqGeo = new THREE.CylinderGeometry(0.135, 0.135, 1.0, 32);
liqGeo.translate(0, 0.5, 0);
const heartColumn = addMesh(colG, liqGeo, makeMat('organ', '#C0453E'), { pos: [0, 0.15, 0] });
heartColumn.scale.y = 0.65;
const columnTop = addMesh(colG, new THREE.CylinderGeometry(0.138, 0.138, 0.025, 28), makeMat('organ', '#DF655D'), {
pos: [0, 0.15 + 0.65, 0]
});
gB.add(colG);
refs.heartColumn = heartColumn;
refs.columnTop = columnTop;
// Lukisan jerapah geometri dinding belakang kanan
addMesh(gB, roundedBox(0.68, 0.96, 0.04, 0.015, 3), makeMat('wood', '#8B5E3E'), { pos: [2.2, 1.62, -3.28] });
addMesh(gB, roundedBox(0.58, 0.86, 0.02, 0.01, 2), makeMat('toy', '#F2EDE2'), { pos: [2.2, 1.62, -3.26] });
const girMat = makeMat('toy', '#E09F3E');
const spotMat = makeMat('toy', '#8B5A2B');
addMesh(gB, roundedBox(0.12, 0.56, 0.02, 0.01, 2), girMat, { pos: [2.18, 1.54, -3.24], rot: [0, 0, -0.14] });
addMesh(gB, roundedBox(0.18, 0.09, 0.02, 0.01, 2), girMat, { pos: [2.26, 1.83, -3.24] });
for (let sp = 0; sp < 4; sp++) {
addMesh(gB, roundedBox(0.045, 0.045, 0.022, 0.008, 2), spotMat, { pos: [2.15 + (sp % 2) * 0.05, 1.40 + sp * 0.10, -3.235] });
}
// Meja lab depan kanan (2.5, 0, 0.6) untuk heartModel + mikroskop + 2 bangku
addMesh(gB, roundedBox(1.35, 0.08, 0.72, 0.02, 3), makeMat('metal', '#CFD6DD'), { pos: [2.5, 0.74, 0.6] });
for (const lx of [-0.58, 0.58]) {
for (const lz of [-0.28, 0.28]) {
addMesh(gB, new THREE.CylinderGeometry(0.03, 0.03, 0.72, 20), postMat, { pos: [2.5 + lx, 0.36, 0.6 + lz] });
}
}
// Mikroskop & lampu meja emissive
addMesh(gB, roundedBox(0.16, 0.04, 0.20, 0.01, 2), makeMat('metal', '#4D5864'), { pos: [2.05, 0.80, 0.55] });
addMesh(gB, new THREE.CylinderGeometry(0.025, 0.03, 0.24, 20), makeMat('metal', '#4D5864'), { pos: [2.05, 0.92, 0.50], rot: [-0.25, 0, 0] });
addMesh(gB, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 24), makeMat('metal', '#4D5864'), { pos: [2.95, 0.795, 0.45] });
addMesh(gB, new THREE.CylinderGeometry(0.014, 0.014, 0.32, 16), postMat, { pos: [2.95, 0.95, 0.45] });
addMesh(gB, new THREE.SphereGeometry(0.06, 20, 16), makeMat('toy', '#FFF2CC', { emissive: '#FFE08A', emissiveIntensity: 0.7 }), { pos: [2.92, 1.10, 0.48], noShadow: true });
for (const bx of [2.1, 2.9]) {
addMesh(gB, new THREE.CylinderGeometry(0.18, 0.18, 0.05, 24), makeMat('toy', '#4A6583'), { pos: [bx, 0.46, 1.25] });
addMesh(gB, new THREE.CylinderGeometry(0.03, 0.05, 0.44, 20), postMat, { pos: [bx, 0.22, 1.25] });
}
// Rak 6 botol warna kiri depan (-3.5, 0, 1.6) + pot
const rackB = new THREE.Group();
rackB.position.set(-3.5, 0, 1.6);
addMesh(rackB, roundedBox(0.84, 0.86, 0.34, 0.02, 3), postMat, { pos: [0, 0.43, 0] });
const botCols = ['#C94A38', '#4A6583', '#E09F3E', '#8FA88B', '#7A4A6B', '#5C9EAD'];
for (let b = 0; b < 6; b++) {
addMesh(rackB, new THREE.CylinderGeometry(0.045, 0.048, 0.20, 20), makeMat('toy', botCols[b]), {
pos: [-0.28 + (b % 3) * 0.28, b < 3 ? 0.96 : 0.56, b < 3 ? 0 : 0.14]
});
}
gB.add(rackB);
addMesh(gB, new THREE.CylinderGeometry(0.16, 0.12, 0.26, 24), makeMat('toy', '#D4D9DF'), { pos: [-4.1, 0.13, 0.8] });
addMesh(gB, new THREE.SphereGeometry(0.22, 24, 20), makeMat('toy', '#7B9E75'), { pos: [-4.1, 0.38, 0.8] });
// 1 NPC peneliti plum latar kanan
const researcher = makeNpc({ shirt: '#7A4A6B', scale: 0.85, blinkSeed: 419 });
researcher.group.position.set(1.5, 0, -0.9);
researcher.group.rotation.y = -0.5;
gB.add(researcher.group);
npcs.push(researcher);
refs.researcher = researcher;
// __PART2__
const rng2 = mulberry32(20261210);
const mAsphalt = makeMat('floor', '#545861', { roughness: 0.9 });
const mSidewalk = makeMat('floor', '#E5DEC9', { roughness: 0.86 });
const mFacadeCream = makeMat('wall', '#EAE2D0', { roughness: 0.88 });
const mFacadeBlue = makeMat('wall', '#8FA1B3', { roughness: 0.88 });
const mFacadeSage = makeMat('wall', '#97AB92', { roughness: 0.88 });
const mRoofTrim = makeMat('wall', '#C7BFA9', { roughness: 0.85 });
const mWinWarm = makeMat('wall', '#F7DF9C', { emissive: '#F5C45E', emissiveIntensity: 0.65, roughness: 0.4 });
const mWinSoft = makeMat('wall', '#D9E5EC', { emissive: '#A5C4D4', emissiveIntensity: 0.35, roughness: 0.4 });
const mWoodWarm = makeMat('wood', '#9C6B4E', { roughness: 0.82 });
const mWoodDark = makeMat('wood', '#684632', { roughness: 0.84 });
const mWoodFaded = makeMat('wood', '#9A8B7A', { roughness: 0.88 });
const mMustard = makeMat('cloth', '#D8A24A', { roughness: 0.85 });
const mSageCloth = makeMat('cloth', '#8FA88B', { roughness: 0.88 });
const mDenim = makeMat('cloth', '#4A6583', { roughness: 0.85 });
const mCream = makeMat('cloth', '#F4F1EA', { roughness: 0.85 });
const mSteel = makeMat('metal', '#9AA3AD', { roughness: 0.48, metalness: 0.35 });
const mDarkMetal = makeMat('metal', '#3C424A', { roughness: 0.55, metalness: 0.3 });
const mGlass = makeMat('glass', '#DCEAF2', { transparent: true, opacity: 0.42, roughness: 0.25 });
const mLampGlow = makeMat('wall', '#FFE29A', { emissive: '#FFBD4A', emissiveIntensity: 1.1, roughness: 0.3 });
const mDuskGrass = makeMat('floor', '#98A672', { roughness: 0.92 });
const mDuskHill1 = makeMat('floor', '#7E8F64', { roughness: 0.94 });
const mDuskHill2 = makeMat('floor', '#697B56', { roughness: 0.95 });
const mSunDisc = makeMat('wall', '#F59A45', { emissive: '#F07C28', emissiveIntensity: 1.35, roughness: 0.3 });
const mGoldLeaf = makeMat('toy', '#D8A84E', { roughness: 0.78 });
const mStone = makeMat('wall', '#B5B0A4', { roughness: 0.9 });
const mTerre = makeMat('wall', '#B86B4B', { roughness: 0.88 });
function makeClayTreeLocal(parent, x, y, z, s, leafMat) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.scale.setScalar(s);
parent.add(g);
addMesh(g, new THREE.CylinderGeometry(0.11, 0.17, 1.3, 12), mWoodDark, { pos: [0, 0.65, 0] });
const lMat = leafMat || mSageCloth;
addMesh(g, new THREE.SphereGeometry(0.68, 16, 14), lMat, { pos: [0, 1.62, 0] });
addMesh(g, new THREE.SphereGeometry(0.52, 14, 12), lMat, { pos: [-0.42, 1.42, 0.14] });
addMesh(g, new THREE.SphereGeometry(0.5, 14, 12), lMat, { pos: [0.44, 1.45, -0.1] });
addMesh(g, new THREE.SphereGeometry(0.45, 14, 12), lMat, { pos: [0.05, 2.02, 0.08] });
const sh = contactShadow(1.6 * s, 0.24);
sh.position.set(x, 0.004, z);
parent.add(sh);
return g;
}
function makeBushLocal(parent, x, y, z, s) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.scale.setScalar(s);
parent.add(g);
addMesh(g, new THREE.SphereGeometry(0.36, 12, 10), mSageCloth, { pos: [0, 0.28, 0] });
addMesh(g, new THREE.SphereGeometry(0.28, 12, 10), mSageCloth, { pos: [-0.26, 0.22, 0.08] });
addMesh(g, new THREE.SphereGeometry(0.26, 12, 10), mSageCloth, { pos: [0.25, 0.21, -0.06] });
const sh = contactShadow(0.95 * s, 0.22);
sh.position.set(x, 0.004, z);
parent.add(sh);
return g;
}
function makeCloudLocal(parent, x, y, z, s, mat) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.scale.setScalar(s);
parent.add(g);
const cMat = mat || mCream;
addMesh(g, new THREE.SphereGeometry(0.65, 14, 12), cMat, { pos: [0, 0, 0], noShadow: true });
addMesh(g, new THREE.SphereGeometry(0.5, 12, 10), cMat, { pos: [-0.55, -0.08, 0.06], noShadow: true });
addMesh(g, new THREE.SphereGeometry(0.52, 12, 10), cMat, { pos: [0.56, -0.06, -0.04], noShadow: true });
addMesh(g, new THREE.SphereGeometry(0.42, 12, 10), cMat, { pos: [0.18, 0.28, 0.05], noShadow: true });
return g;
}
function makeStreetLamp(parent, x, z, h) {
const g = new THREE.Group();
g.position.set(x, 0, z);
parent.add(g);
addMesh(g, new THREE.CylinderGeometry(0.08, 0.13, 0.28, 12), mDarkMetal, { pos: [0, 0.14, 0] });
addMesh(g, new THREE.CylinderGeometry(0.045, 0.06, h, 10), mDarkMetal, { pos: [0, h * 0.5, 0] });
addMesh(g, roundedBox(0.32, 0.24, 0.32, 0.06), mDarkMetal, { pos: [0, h + 0.1, 0] });
addMesh(g, new THREE.SphereGeometry(0.13, 12, 10), mLampGlow, { pos: [0, h + 0.08, 0], noShadow: true });
const sh = contactShadow(0.55, 0.25);
sh.position.set(x, 0.004, z);
parent.add(sh);
return g;
}
// ==================== SET C: JALAN KOTA SORE (gC, x=240) ====================
addMesh(gC, roundedBox(36, 0.12, 7.0, 0.03), mAsphalt, { pos: [0, -0.06, -1.6] });
addMesh(gC, roundedBox(36, 0.16, 3.6, 0.04), mSidewalk, { pos: [0, -0.04, 1.7] });
addMesh(gC, roundedBox(36, 0.16, 2.4, 0.04), mSidewalk, { pos: [0, -0.04, -4.3] });
addMesh(gC, roundedBox(36, 0.06, 0.18, 0.02), mRoofTrim, { pos: [0, 0.03, 0.02] });
addMesh(gC, roundedBox(36, 0.06, 0.18, 0.02), mRoofTrim, { pos: [0, 0.03, -3.22] });
for (let dx = -15; dx <= 15; dx += 2.2) {
addMesh(gC, roundedBox(1.1, 0.02, 0.12, 0.01), mCream, { pos: [dx, 0.01, -1.6] });
}
// 3 Gedung fasad berbeda latar z=-5.6 dengan pintu mungil tinggi 1.73
const bldSpecs = [
{ x: -4.4, w: 4.4, h: 6.2, d: 2.6, mat: mFacadeCream, cols: 3, rows: 4, doorX: -4.4 },
{ x: 0.4, w: 4.8, h: 7.4, d: 2.8, mat: mFacadeBlue, cols: 4, rows: 5, doorX: -0.4 },
{ x: 5.3, w: 4.5, h: 5.5, d: 2.5, mat: mFacadeSage, cols: 3, rows: 3, doorX: 5.3 }
];
for (let i = 0; i < bldSpecs.length; i++) {
const b = bldSpecs[i];
const bz = -5.6 - b.d * 0.5;
addMesh(gC, roundedBox(b.w, b.h, b.d, 0.12), b.mat, { pos: [b.x, b.h * 0.5, bz] });
addMesh(gC, roundedBox(b.w + 0.18, 0.22, b.d + 0.18, 0.06), mRoofTrim, { pos: [b.x, b.h + 0.08, bz] });
const frontZ = -5.6 + 0.02;
const spanX = b.w - 1.1;
const startX = b.x - spanX * 0.5;
const stepX = b.cols > 1 ? spanX / (b.cols - 1) : 0;
for (let r = 0; r < b.rows; r++) {
const wy = 2.45 + r * ((b.h - 3.0) / Math.max(1, b.rows - 1));
for (let c = 0; c < b.cols; c++) {
const wx = startX + c * stepX;
const lit = ((r + c + i) % 2 === 0) ? mWinWarm : mWinSoft;
addMesh(gC, roundedBox(0.56, 0.68, 0.08, 0.03), lit, { pos: [wx, wy, frontZ], noShadow: true });
}
}
// Pintu mungil 1.73 m di dasar gedung (kota terasa kecil untuk hero 2 m)
addMesh(gC, roundedBox(0.96, 1.82, 0.12, 0.04), mRoofTrim, { pos: [b.doorX, 0.91, frontZ] });
addMesh(gC, roundedBox(0.8, 1.73, 0.1, 0.03), mWoodDark, { pos: [b.doorX, 0.865, frontZ + 0.03] });
}
// KEDAI NASI kiri (-2.4, 0, -3.2) + meja depan (-2.4, 0, -2.6)
const stallGroup = new THREE.Group();
stallGroup.position.set(-2.4, 0, -3.2);
gC.add(stallGroup);
addMesh(stallGroup, roundedBox(2.2, 0.92, 0.95, 0.07), mWoodWarm, { pos: [0, 0.56, 0] });
addMesh(stallGroup, roundedBox(2.32, 0.1, 1.05, 0.04), mWoodDark, { pos: [0, 1.04, 0] });
// Roda gerobak
addMesh(stallGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), mDarkMetal, { pos: [-0.85, 0.24, 0.36], rot: [0, 0, Math.PI * 0.5] });
addMesh(stallGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), mDarkMetal, { pos: [0.85, 0.24, 0.36], rot: [0, 0, Math.PI * 0.5] });
// Tiang + kanopi mustard
addMesh(stallGroup, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), mWoodDark, { pos: [-0.98, 1.65, 0.4] });
addMesh(stallGroup, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), mWoodDark, { pos: [0.98, 1.65, 0.4] });
addMesh(stallGroup, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), mWoodDark, { pos: [-0.98, 1.65, -0.4] });
addMesh(stallGroup, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), mWoodDark, { pos: [0.98, 1.65, -0.4] });
addMesh(stallGroup, roundedBox(2.46, 0.18, 1.26, 0.08), mMustard, { pos: [0, 2.28, 0.02], rot: [0.08, 0, 0] });
// Etalase kaca + panci besar + tumpukan piring
addMesh(stallGroup, roundedBox(0.92, 0.52, 0.56, 0.04), mGlass, { pos: [-0.45, 1.35, 0.06], noShadow: true });
addMesh(stallGroup, new THREE.CylinderGeometry(0.26, 0.23, 0.34, 16), mSteel, { pos: [0.46, 1.26, 0.04] });
addMesh(stallGroup, new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), mSteel, { pos: [0.46, 1.45, 0.04] });
for (let p = 0; p < 5; p++) {
addMesh(stallGroup, new THREE.CylinderGeometry(0.15, 0.12, 0.035, 14), mCream, { pos: [0.9, 1.11 + p * 0.036, 0.12] });
}
const stallSh = contactShadow(2.4, 0.26);
stallSh.position.set(-2.4, 0.004, -3.2);
gC.add(stallSh);
// Meja kedai di (-2.4, 0, -2.6) permukaan y=0.95 untuk tray dunia (237.6, 0.95, -2.6)
addMesh(gC, roundedBox(1.18, 0.08, 0.72, 0.03), mWoodWarm, { pos: [-2.4, 0.91, -2.6] });
addMesh(gC, roundedBox(0.09, 0.88, 0.09, 0.02), mWoodDark, { pos: [-2.9, 0.44, -2.88] });
addMesh(gC, roundedBox(0.09, 0.88, 0.09, 0.02), mWoodDark, { pos: [-1.9, 0.44, -2.88] });
addMesh(gC, roundedBox(0.09, 0.88, 0.09, 0.02), mWoodDark, { pos: [-2.9, 0.44, -2.32] });
addMesh(gC, roundedBox(0.09, 0.88, 0.09, 0.02), mWoodDark, { pos: [-1.9, 0.44, -2.32] });
const tblSh = contactShadow(1.3, 0.24);
tblSh.position.set(-2.4, 0.004, -2.6);
gC.add(tblSh);
// NPC penjual sage skala 0.85 di belakang gerobak
const vendorC = makeHero({ shirt: '#8FA88B', blinkSeed: 14 });
vendorC.group.scale.setScalar(0.85);
vendorC.group.position.set(-2.4, 0, -3.95);
gC.add(vendorC.group);
npcs.push(vendorC);
refs.vendorC = vendorC;
// RANJANG tengah-kanan (1.3, 0, -2.4): panjang 1.70, lebar 0.8 (terlalu pendek untuk hero)
const bedGroup = new THREE.Group();
bedGroup.position.set(1.3, 0, -2.4);
gC.add(bedGroup);
addMesh(bedGroup, roundedBox(1.70, 0.22, 0.80, 0.05), mWoodWarm, { pos: [0, 0.24, 0] });
addMesh(bedGroup, roundedBox(0.10, 0.72, 0.82, 0.04), mWoodDark, { pos: [-0.82, 0.36, 0] });
addMesh(bedGroup, roundedBox(0.10, 0.46, 0.82, 0.04), mWoodDark, { pos: [0.82, 0.23, 0] });
addMesh(bedGroup, roundedBox(1.62, 0.18, 0.74, 0.06), mCream, { pos: [0, 0.42, 0] });
addMesh(bedGroup, roundedBox(0.36, 0.12, 0.54, 0.05), mCream, { pos: [-0.56, 0.55, 0], rot: [0, 0, -0.12] });
addMesh(bedGroup, roundedBox(1.02, 0.14, 0.76, 0.06), mSageCloth, { pos: [0.28, 0.48, 0] });
const bedPlate = makeLabelPlate('1,70 m');
bedPlate.position.set(0, 0.86, 0.38);
bedGroup.add(bedPlate);
const bedSh = contactShadow(1.85, 0.26);
bedSh.position.set(1.3, 0.004, -2.4);
gC.add(bedSh);
refs.bed = bedGroup;
// Meja kecil + lampu tidur emissive di samping ranjang
addMesh(gC, roundedBox(0.44, 0.48, 0.44, 0.05), mWoodWarm, { pos: [0.12, 0.24, -2.56] });
addMesh(gC, new THREE.CylinderGeometry(0.06, 0.09, 0.14, 12), mWoodDark, { pos: [0.12, 0.55, -2.56] });
addMesh(gC, new THREE.CylinderGeometry(0.10, 0.15, 0.18, 14), mLampGlow, { pos: [0.12, 0.69, -2.56], noShadow: true });
const nightSh = contactShadow(0.55, 0.22);
nightSh.position.set(0.12, 0.004, -2.56);
gC.add(nightSh);
// DERET KURSI PESAWAT kanan (3.4, 0, -1.8): 3 kursi denim pitch 0.65 menghadap +Z, sandaran tinggi 0.95, jendela oval belakang
const seatsGroup = new THREE.Group();
seatsGroup.position.set(3.4, 0, -1.8);
gC.add(seatsGroup);
// Panel kabin belakang dengan 2 jendela oval
addMesh(seatsGroup, roundedBox(0.95, 1.55, 0.14, 0.05), mCream, { pos: [0, 0.78, -0.95] });
addMesh(seatsGroup, new THREE.CylinderGeometry(0.16, 0.16, 0.16, 16), mWinSoft, { pos: [-0.22, 1.08, -0.95], rot: [Math.PI * 0.5, 0, 0], scale: [0.85, 1, 1.25], noShadow: true });
addMesh(seatsGroup, new THREE.CylinderGeometry(0.16, 0.16, 0.16, 16), mWinSoft, { pos: [0.22, 1.08, -0.95], rot: [Math.PI * 0.5, 0, 0], scale: [0.85, 1, 1.25], noShadow: true });
const seatPitch = 0.65;
for (let s = 0; s < 3; s++) {
const sz = -0.65 + s * seatPitch;
const sg = new THREE.Group();
sg.position.set(0, 0, sz);
seatsGroup.add(sg);
addMesh(sg, roundedBox(0.54, 0.12, 0.48, 0.04), mDenim, { pos: [0, 0.42, 0.06] });
addMesh(sg, roundedBox(0.52, 0.95, 0.13, 0.05), mDenim, { pos: [0, 0.88, -0.16], rot: [-0.1, 0, 0] });
addMesh(sg, roundedBox(0.06, 0.06, 0.42, 0.02), mDarkMetal, { pos: [-0.28, 0.58, 0.04] });
addMesh(sg, roundedBox(0.06, 0.06, 0.42, 0.02), mDarkMetal, { pos: [0.28, 0.58, 0.04] });
addMesh(sg, roundedBox(0.42, 0.36, 0.08, 0.02), mDarkMetal, { pos: [0, 0.18, 0.04] });
}
const seatsPlate = makeLabelPlate('Pitch 65 cm');
seatsPlate.position.set(0, 1.68, -0.82);
seatsGroup.add(seatsPlate);
const seatsSh = contactShadow(1.6, 0.26);
seatsSh.position.set(3.4, 0.004, -1.8);
gC.add(seatsSh);
refs.seats = seatsGroup;
// Halte kanan depan (3.8, 0, 0.9) tiang + atap + bangku
const stopGroup = new THREE.Group();
stopGroup.position.set(3.8, 0, 0.9);
gC.add(stopGroup);
addMesh(stopGroup, new THREE.CylinderGeometry(0.05, 0.05, 2.25, 10), mDarkMetal, { pos: [-0.75, 1.12, -0.25] });
addMesh(stopGroup, new THREE.CylinderGeometry(0.05, 0.05, 2.25, 10), mDarkMetal, { pos: [0.75, 1.12, -0.25] });
addMesh(stopGroup, roundedBox(1.85, 0.14, 0.95, 0.06), mFacadeBlue, { pos: [0, 2.26, -0.05], rot: [0.06, 0, 0] });
addMesh(stopGroup, roundedBox(1.35, 0.09, 0.38, 0.03), mWoodWarm, { pos: [0, 0.44, 0] });
addMesh(stopGroup, roundedBox(0.1, 0.42, 0.32, 0.02), mDarkMetal, { pos: [-0.52, 0.21, 0] });
addMesh(stopGroup, roundedBox(0.1, 0.42, 0.32, 0.02), mDarkMetal, { pos: [0.52, 0.21, 0] });
const stopSh = contactShadow(1.8, 0.24);
stopSh.position.set(3.8, 0.004, 0.9);
gC.add(stopSh);
// 2 Lampu jalan emissive hangat
makeStreetLamp(gC, -4.6, 0.35, 3.2);
makeStreetLamp(gC, 2.3, 0.35, 3.2);
// 3 Pohon clay trotoar
makeClayTreeLocal(gC, -5.8, 0, 0.45, 0.92, mSageCloth);
makeClayTreeLocal(gC, -0.5, 0, 0.35, 0.85, mGoldLeaf);
makeClayTreeLocal(gC, 5.6, 0, 0.5, 0.95, mSageCloth);
// Pot bunga, sepeda parkir sederhana, tong sampah
const potCoords = [[-3.7, 0.45], [0.55, 0.42]];
for (let i = 0; i < potCoords.length; i++) {
const px = potCoords[i][0];
const pz = potCoords[i][1];
addMesh(gC, new THREE.CylinderGeometry(0.22, 0.16, 0.34, 12), mTerre, { pos: [px, 0.17, pz] });
addMesh(gC, new THREE.SphereGeometry(0.22, 10, 8), mSageCloth, { pos: [px, 0.42, pz] });
addMesh(gC, new THREE.SphereGeometry(0.07, 8, 8), mMustard, { pos: [px + 0.08, 0.56, pz + 0.05] });
}
// Sepeda parkir sederhana di (-1.1, 0, 0.48)
const bike = new THREE.Group();
bike.position.set(-1.1, 0, 0.48);
bike.rotation.y = 0.18;
gC.add(bike);
addMesh(bike, new THREE.TorusGeometry(0.28, 0.035, 8, 18), mDarkMetal, { pos: [-0.46, 0.31, 0] });
addMesh(bike, new THREE.TorusGeometry(0.28, 0.035, 8, 18), mDarkMetal, { pos: [0.46, 0.31, 0] });
addMesh(bike, roundedBox(0.62, 0.045, 0.045, 0.02), mFacadeBlue, { pos: [-0.04, 0.52, 0], rot: [0, 0, 0.25] });
addMesh(bike, roundedBox(0.05, 0.52, 0.05, 0.02), mFacadeBlue, { pos: [0.34, 0.56, 0], rot: [0, 0, 0.22] });
addMesh(bike, roundedBox(0.18, 0.05, 0.12, 0.02), mWoodDark, { pos: [-0.22, 0.72, 0] });
addMesh(bike, roundedBox(0.05, 0.05, 0.36, 0.02), mSteel, { pos: [0.28, 0.82, 0] });
// Tong sampah di (2.75, 0, 0.55)
addMesh(gC, new THREE.CylinderGeometry(0.2, 0.17, 0.58, 14), mDarkMetal, { pos: [2.75, 0.29, 0.55] });
addMesh(gC, new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14), mSteel, { pos: [2.75, 0.6, 0.55] });
// 2 NPC pejalan skala 0.85 latar trotoar seberang (mustard, plum)
const walkerC1 = makeHero({ shirt: '#D8A24A', blinkSeed: 21 });
walkerC1.group.scale.setScalar(0.85);
walkerC1.group.position.set(-4.8, 0, -4.1);
walkerC1.group.rotation.y = Math.PI * 0.5;
gC.add(walkerC1.group);
npcs.push(walkerC1);
refs.walkerC1 = walkerC1;
const walkerC2 = makeHero({ shirt: '#7A5478', blinkSeed: 29 });
walkerC2.group.scale.setScalar(0.85);
walkerC2.group.position.set(4.6, 0, -4.2);
walkerC2.group.rotation.y = -Math.PI * 0.5;
gC.add(walkerC2.group);
npcs.push(walkerC2);
refs.walkerC2 = walkerC2;
// Awan sore refs.cloudsC
const mCloudDusk = makeMat('wall', '#F3DFC8', { roughness: 0.9 });
refs.cloudsC = [
makeCloudLocal(gC, -5.2, 5.4, -8.5, 1.25, mCloudDusk),
makeCloudLocal(gC, 0.8, 6.1, -9.2, 1.4, mCloudDusk),
makeCloudLocal(gC, 6.0, 5.2, -8.0, 1.15, mCloudDusk)
];
// ==================== SET D: LAPANGAN SENJA (gD, x=360) ====================
addMesh(gD, roundedBox(36, 0.16, 16, 0.04), mDuskGrass, { pos: [0, -0.08, -2.5] });
// Setapak tanah krem diagonal dari depan tengah ke kusen baru (0.55, 0, -2.0)
for (let s = 0; s < 14; s++) {
const u = s / 13;
const px = lerp(-0.35, 0.55, u) + Math.sin(u * Math.PI) * 0.18;
const pz = lerp(3.4, -1.75, u);
addMesh(gD, roundedBox(0.95 - u * 0.14, 0.04, 0.46, 0.02), mSidewalk, { pos: [px, 0.012, pz], rot: [0, -0.16, 0] });
}
// Pagar kayu belakang z=-3.2
addMesh(gD, roundedBox(18, 0.08, 0.08, 0.02), mWoodWarm, { pos: [0, 0.78, -3.2] });
addMesh(gD, roundedBox(18, 0.08, 0.08, 0.02), mWoodWarm, { pos: [0, 0.42, -3.2] });
for (let fx = -8.5; fx <= 8.5; fx += 1.7) {
addMesh(gD, roundedBox(0.12, 1.02, 0.12, 0.03), mWoodDark, { pos: [fx, 0.51, -3.2] });
}
// 3 Bukit backdrop pipih hijau redam z=-10..-14
addMesh(gD, new THREE.SphereGeometry(5.5, 20, 14), mDuskHill1, { pos: [-5.2, -1.4, -10.5], scale: [1.5, 0.62, 0.45] });
addMesh(gD, new THREE.SphereGeometry(6.2, 20, 14), mDuskHill2, { pos: [1.4, -1.6, -12.2], scale: [1.65, 0.68, 0.45] });
addMesh(gD, new THREE.SphereGeometry(5.0, 20, 14), mDuskHill1, { pos: [6.8, -1.5, -13.6], scale: [1.45, 0.58, 0.45] });
// Matahari rendah bola emissive oranye (-6, 2.4, -11) + awan senja refs.cloudsD
addMesh(gD, new THREE.SphereGeometry(1.15, 20, 16), mSunDisc, { pos: [-6, 2.4, -11], noShadow: true });
const mCloudSunset = makeMat('wall', '#F5CFA6', { roughness: 0.9 });
refs.cloudsD = [
makeCloudLocal(gD, -4.4, 3.8, -9.8, 1.2, mCloudSunset),
makeCloudLocal(gD, 1.6, 4.9, -10.5, 1.35, mCloudSunset),
makeCloudLocal(gD, 5.4, 4.3, -9.5, 1.1, mCloudSunset)
];
// KUSEN LAMA kiri (-2.3, 0, -2.0): bukaan 1.73 warna kayu pudar + plat "2,03 m"
const doorOld = makeDoorFrame(1.73, 0.86, '#9A8B7A');
doorOld.position.set(-2.3, 0, -2.0);
gD.add(doorOld);
const oldPlate = makeLabelPlate('2,03 m');
oldPlate.position.set(0, 2.02, 0.14);
doorOld.add(oldPlate);
const oldSh = contactShadow(1.15, 0.25);
oldSh.position.set(-2.3, 0.004, -2.0);
gD.add(oldSh);
refs.doorOld = doorOld;
// KUSEN BARU tengah-kanan (0.55, 0, -2.0): bukaan 2.04 lebar 1.0 warna kayu hangat + plat "2,4 m" + untaian bunga
const doorNew = makeDoorFrame(2.04, 1.0, '#9C6B4E');
doorNew.position.set(0.55, 0, -2.0);
gD.add(doorNew);
const newPlate = makeLabelPlate('2,4 m');
newPlate.position.set(0, 2.34, 0.15);
doorNew.add(newPlate);
// Untaian bunga kecil di palang atas kusen baru
addMesh(doorNew, roundedBox(1.06, 0.07, 0.07, 0.03), mSageCloth, { pos: [0, 2.09, 0.12] });
const garlandColors = ['#F2B84B', '#E88B6B', '#F4F1EA', '#F2B84B', '#E88B6B', '#F4F1EA', '#F2B84B'];
for (let g = 0; g < garlandColors.length; g++) {
const gx = -0.42 + g * 0.14;
const gy = 2.04 - Math.sin((g / (garlandColors.length - 1)) * Math.PI) * 0.06;
addMesh(doorNew, new THREE.SphereGeometry(0.042, 8, 8), makeMat('toy', garlandColors[g]), { pos: [gx, gy, 0.15] });
}
const newSh = contactShadow(1.35, 0.26);
newSh.position.set(0.55, 0.004, -2.0);
gD.add(newSh);
refs.doorNew = doorNew;
// PATUNG JANTUNG BESAR kanan (2.35, 0, -1.7): makeHeart(0.62) di pedestal batu
const statuePedestal = new THREE.Group();
statuePedestal.position.set(2.35, 0, -1.7);
gD.add(statuePedestal);
addMesh(statuePedestal, roundedBox(1.05, 0.22, 1.05, 0.06), mStone, { pos: [0, 0.11, 0] });
addMesh(statuePedestal, roundedBox(0.84, 0.56, 0.84, 0.06), mStone, { pos: [0, 0.48, 0] });
const statuePlate = makeLabelPlate('Jantung Turbo');
statuePlate.position.set(0, 0.48, 0.45);
statuePedestal.add(statuePlate);
const heartStatue = makeHeart(0.62);
heartStatue.position.set(1.95, 1.42, -1.7);
gD.add(heartStatue);
const statueSh = contactShadow(1.3, 0.28);
statueSh.position.set(2.35, 0.004, -1.7);
gD.add(statueSh);
refs.heartStatue = heartStatue;
// Pohon besar bertepi emas kiri (-3.6, 0, -1.4)
makeClayTreeLocal(gD, -3.6, 0, -1.4, 1.38, mGoldLeaf);
// 2 Lampu taman menyala
makeStreetLamp(gD, -1.15, -2.55, 1.85);
makeStreetLamp(gD, 1.65, -2.55, 1.85);
// 8 Semak senja
const bushCoordsD = [
[-3.1, 1.4, 0.85],
[-2.2, 2.2, 0.72],
[-1.2, 2.6, 0.68],
[1.35, 2.5, 0.74],
[2.35, 2.2, 0.82],
[3.4, 0.3, 0.88],
[-3.9, -0.2, 0.9],
[3.7, -2.4, 0.85]
];
for (let b = 0; b < bushCoordsD.length; b++) {
makeBushLocal(gD, bushCoordsD[b][0], 0, bushCoordsD[b][1], bushCoordsD[b][2]);
}
// +-60 Bunga kecil InstancedMesh + PRNG
const flowerCount = 60;
const flowerGeo = new THREE.SphereGeometry(0.055, 8, 8);
const flowerMat = makeMat('toy', '#F4F1EA', { roughness: 0.75 });
const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
flowerInst.castShadow = true;
flowerInst.receiveShadow = true;
const dummyFlower = new THREE.Object3D();
const fPalette = [new THREE.Color('#F2B84B'), new THREE.Color('#E88B6B'), new THREE.Color('#F4F1EA'), new THREE.Color('#D99B52')];
for (let f = 0; f < flowerCount; f++) {
let fx = (rng2() * 2 - 1) * 3.8;
let fz = 0.2 + rng2() * 2.8;
if (Math.abs(fx - 0.1) < 0.65 && fz > 0.6) {
fx += fx >= 0.1 ? 0.85 : -0.85;
}
const fs = 0.75 + rng2() * 0.55;
dummyFlower.position.set(fx, 0.055 * fs, fz);
dummyFlower.scale.set(fs, fs * 0.85, fs);
dummyFlower.updateMatrix();
flowerInst.setMatrixAt(f, dummyFlower.matrix);
flowerInst.setColorAt(f, fPalette[f % fPalette.length]);
}
flowerInst.instanceMatrix.needsUpdate = true;
if (flowerInst.instanceColor) {
flowerInst.instanceColor.needsUpdate = true;
}
gD.add(flowerInst);
// Bangku kayu kanan depan (3.1, 0, 1.5)
const benchD = new THREE.Group();
benchD.position.set(3.1, 0, 1.5);
benchD.rotation.y = -0.35;
gD.add(benchD);
addMesh(benchD, roundedBox(1.32, 0.09, 0.44, 0.03), mWoodWarm, { pos: [0, 0.44, 0] });
addMesh(benchD, roundedBox(1.32, 0.42, 0.08, 0.03), mWoodWarm, { pos: [0, 0.72, -0.18], rot: [-0.12, 0, 0] });
addMesh(benchD, roundedBox(0.1, 0.44, 0.38, 0.02), mWoodDark, { pos: [-0.52, 0.22, 0] });
addMesh(benchD, roundedBox(0.1, 0.44, 0.38, 0.02), mWoodDark, { pos: [0.52, 0.22, 0] });
const benchSh = contactShadow(1.45, 0.24);
benchSh.position.set(3.1, 0.004, 1.5);
gD.add(benchSh);
// Tamu normal denim skala 0.85 melambai di (-1.5, 0, 0.6)
const guestD = makeHero({ shirt: '#4A6583', blinkSeed: 37 });
guestD.group.scale.setScalar(0.85);
guestD.group.position.set(-1.5, 0, 0.6);
guestD.group.rotation.y = 0.42;
gD.add(guestD.group);
npcs.push(guestD);
refs.guestD = guestD;
// ==================== FISIKA PROPERTI (FUNGSI MURNI t) ====================
refs.lampAngle = function (t) {
if (t <= 5.3 || t > 15.4) {
return 0;
}
const dt = t - 5.3;
return 0.366 * Math.exp(-dt / 6.0) * Math.cos((2 * Math.PI * dt) / 1.255);
};
refs.scaleY = function (massaKg, t) {
const settle = massaKg * 0.00109;
if (t < 22.9) {
return 0.3 * settle;
}
const dt = t - 22.9;
return settle * (1 - Math.exp(-dt * 2.2) * Math.cos(dt * 7.0));
};
refs.columnH = function (t) {
if (t < 30.9) {
return 0.25;
}
if (t >= 38.3) {
return 1.0;
}
const totalDur = 38.3 - 30.9;
const pumps = 9;
const period = totalDur / pumps;
const elapsed = t - 30.9;
const idx = Math.min(pumps - 1, Math.floor(elapsed / period));
const u = (elapsed - idx * period) / period;
const basePrev = idx === 0 ? 0.25 : lerp(0.25, 1.0, idx / pumps);
const peakCurr = lerp(0.42, 1.132, (idx + 1) / pumps);
const settleNext = lerp(0.25, 1.0, (idx + 1) / pumps);
if (u < 0.38) {
return lerp(basePrev, peakCurr, ss(0, 0.38, u));
}
return lerp(peakCurr, settleNext, ss(0.38, 1.0, u));
};
refs.heartPulse = function (t) {
const hz = t > 55.07 ? 2.333 : 1.167;
const s = Math.max(0, Math.sin(t * 2 * Math.PI * hz));
return 1 + 0.06 * s * s * s;
};
window.__physicsReport = {
lampPeriod: 1.255,
lampThetaMax: 0.366,
scale70: 0.076,
scale114: 0.124,
columnMax: 1.132,
pulseHz: 1.167,
pulseTurboHz: 2.333
};
// __PART3__
const ACTIONS = [
[0.00, () => {
hero.setExpression('surprised', { duration: 0.01 });
hero.setPose({ upper: { x: 0.32 }, head: { x: 0.18 }, shoulderL: { x: -0.5, z: 0.35 }, shoulderR: { x: -0.5, z: -0.35 } });
}],
[2.60, () => {
hero.setPose({ upper: { x: 0.38 }, head: { x: -0.28 }, shoulderR: { x: -2.5, z: -0.15 } });
}],
[4.60, () => {
hero.walkTo({ x: 0.55, z: 0.3 }, { speed: 0.75 });
hero.setPose({ upper: { x: 0.30 }, head: { x: 0.15 } });
}],
[6.20, () => {
hero.setPose({ upper: { x: 0.05 }, head: { x: -0.3 }, shoulderR: { x: -2.3, z: -0.2 } });
hero.faceTo({ x: 0.55, z: -0.5 });
hero.setExpression('worried', { duration: 0.35 });
}],
[7.68, () => {
hero.faceTo({ x: 0, z: -1.4 });
hero.setPose({ shoulderR: { x: -2.6, z: -0.1 }, head: { x: -0.35 }, upper: { x: -0.04 } });
}],
[10.00, () => {
hero.walkTo({ x: -1.7, z: 0.3 }, { speed: 0.9 });
hero.setPose({ shoulderR: { x: 0 }, head: { x: 0 }, upper: { x: 0 } });
}],
[11.60, () => {
hero.faceTo({ x: -2.6, z: -3.1 });
hero.setPose({ shoulderL: { x: -2.9, z: 0.2 }, head: { x: -0.45 } });
hero.setExpression('surprised', { duration: 0.3 });
}],
[13.40, () => {
hero.setPose({ shoulderL: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: 1.0, z: 0.3 }, { speed: 0.92 });
hero.setExpression('worried', { duration: 0.4 });
}],
[14.70, () => {
hero.faceTo({ x: 1.35, z: -0.7 });
hero.setPose({ head: { x: 0.32 }, upper: { x: 0.16 }, shoulderR: { x: -1.1, z: -0.3 } });
}],
[15.40, () => {
hero.teleport(120 - 2.2, 0, 0.5, Math.PI / 2);
hero.walkTo({ x: 120 - 2.55, z: 0.5 }, { speed: 0.9 });
hero.setExpression('happy', { duration: 0.35 });
}],
[17.20, () => {
hero.faceTo({ x: 120 - 3.2, z: -0.9 });
hero.setPose({ shoulderR: { x: -2.4, z: -0.15 }, head: { x: -0.2 } });
}],
[19.80, () => {
hero.setPose({ shoulderR: { x: 0 }, head: { x: 0 } });
hero.walkTo({ x: 120 - 0.1, z: 0.5 }, { speed: 0.92 });
}],
[22.78, () => {
hero.faceTo({ x: 120 + 0.7, z: -1.8 });
hero.setPose({ upper: { x: 0.22 }, head: { x: 0.25 }, shoulderL: { x: -0.6, z: 0.3 }, shoulderR: { x: -0.6, z: -0.3 } });
hero.setExpression('worried', { duration: 0.4 });
}],
[25.60, () => {
hero.walkTo({ x: 120 + 1.7, z: 0.5 }, { speed: 0.9 });
hero.setPose({ upper: { x: 0 }, head: { x: 0 }, shoulderL: { x: 0 }, shoulderR: { x: 0 } });
}],
[27.40, () => {
hero.faceTo({ x: 120 + 2.1, z: -2.3 });
hero.setPose({ shoulderL: { x: -2.2, z: 0.25 }, head: { x: -0.25 } });
}],
[30.77, () => {
hero.walkTo({ x: 120 + 2.5, z: 0.9 }, { speed: 0.9 });
hero.setExpression('surprised', { duration: 0.35 });
}],
[32.30, () => {
hero.faceTo({ x: 122.5, z: 0.6 });
hero.pickUp(heartModel, 11);
}],
[33.40, () => {
hero.faceTo({ x: 120 + 2.9, z: -1.3 });
hero.setPose({ head: { x: -0.38 } });
}],
[36.40, () => {
hero.faceTo({ x: 122.5, z: 0.6 });
hero.putDown();
hero.setExpression('happy', { duration: 0.4 });
}],
[37.30, () => {
hero.walkTo({ x: 120 + 3.1, z: 0.5 }, { speed: 0.95 });
}],
[38.50, () => {
hero.teleport(240 - 3.4, 0, 1.7, Math.PI / 2);
hero.walkTo({ x: 240 - 2.4, z: 1.55 }, { speed: 0.92 });
hero.setExpression('happy', { duration: 0.35 });
}],
[40.10, () => {
hero.faceTo({ x: 237.6, z: -2.6 });
hero.pickUp(tray, 6);
}],
[41.20, () => {
hero.walkTo({ x: 240 + 0.9, z: 1.7 }, { speed: 1.9 });
}],
[42.60, () => {
hero.faceTo({ x: 240 + 1.3, z: -2.4 });
hero.setPose({ head: { x: 0.15 } });
}],
[43.80, () => {
hero.walkTo({ x: 240 + 2.9, z: 1.7 }, { speed: 1.6 });
}],
[44.90, () => {
hero.faceTo({ x: 240 + 3.4, z: -1.8 });
hero.setPose({ upper: { x: 0.14 }, head: { x: 0.2 } });
hero.setExpression('worried', { duration: 0.35 });
}],
[45.30, () => { hero.putDown(); }],
[45.60, () => {
hero.teleport(360 + 0.55, 0, -1.55, 0);
hero.setExpression('happy', { duration: 0.4 });
hero.setPose({ upper: { x: -0.03 }, head: { x: -0.12 }, shoulderL: { x: -0.4, z: 0.45 }, shoulderR: { x: -0.4, z: -0.45 } });
}],
[47.80, () => {
hero.hop(0.18);
hero.setPose({ shoulderL: { x: -2.8, z: 0.55 }, shoulderR: { x: -2.8, z: -0.55 }, head: { x: -0.25 } });
}],
[49.60, () => {
hero.setPose({ shoulderL: { x: -0.5, z: 0.35 }, shoulderR: { x: -0.5, z: -0.35 }, head: { x: 0 } });
}],
[50.56, () => {
hero.faceTo({ x: 360 + 0.55, z: 6 });
hero.setPose({ shoulderR: { x: -1.4, z: -0.4 }, head: { x: 0.06 } });
}],
[55.07, () => {
hero.setExpression('surprised', { duration: 0.3 });
hero.faceTo({ x: 360 + 1.95, z: -1.7 });
hero.setPose({ shoulderR: { x: -2.6, z: -0.15 }, head: { x: -0.3 }, upper: { x: -0.05 } });
}],
[57.20, () => {
hero.setExpression('happy', { duration: 0.4 });
hero.faceTo({ x: 360 + 0.55, z: 6 });
hero.setPose({ shoulderR: { x: -2.5, z: -0.5 }, shoulderL: { x: -0.4, z: 0.5 }, head: { x: -0.15 } });
}]
];
function advanceSim(t) {
const target = clamp(t, 0, TOTAL);
if (target + 1e-6 < simT) {
resetSim();
}
const dt = 1 / 30;
while (simT + dt <= target + 1e-6) {
simT += dt;
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= simT + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
hero.update(simT);
for (let i = 0; i < npcs.length; i++) {
npcs[i].update(simT);
}
}
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= target + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
}
function smootherstep(a, b, x) {
const u = clamp((x - a) / (b - a), 0, 1);
return u * u * u * (u * (u * 6 - 15) + 10);
}
const cardCache = {};
function getCardEl(id) {
if (!(id in cardCache)) {
cardCache[id] = typeof document !== 'undefined' ? document.getElementById(id) : null;
}
return cardCache[id];
}
function showCard(id, t0, t1, t) {
const el = getCardEl(id);
if (!el) return;
if (t < t0 || t > t1) {
el.style.opacity = '0';
el.style.transform = 'scale(0.7)';
return;
}
const ein = clamp((t - t0) / 0.28, 0, 1);
const eout = clamp((t1 - t) / 0.25, 0, 1);
const op = Math.min(ein, eout);
let sc = 1;
if (ein < 1) {
sc = ein < 0.7 ? lerp(0.7, 1.04, ein / 0.7) : lerp(1.04, 1.0, (ein - 0.7) / 0.3);
} else if (eout < 1) {
sc = lerp(0.92, 1.0, eout);
}
el.style.opacity = op.toFixed(3);
el.style.transform = `scale(${sc.toFixed(3)})`;
}
const CARD_SCHEDULE = [
['card-hook', -0.35, 7.30],
['card-pintu', 7.68, 15.20],
['card-belanda', 15.85, 22.40],
['card-kubus', 22.78, 30.40],
['card-jantung', 30.77, 38.40],
['card-ranjang', 38.83, 45.90],
['card-berkesan', 46.20, 50.20],
['card-tanya', 50.56, 54.80],
['card-tease', 55.07, 59.63]
];
const CAM_SEGS = [
// Set A (x = 0)
[0.00, 2.60, [0.90, 1.35, 2.20], [1.15, 1.42, 2.70], [0.00, 1.05, -1.20], [0.05, 1.15, -1.25]],
[2.60, 4.60, [1.15, 1.42, 2.70], [1.05, 1.65, 2.55], [0.05, 1.15, -1.25], [0.10, 1.68, -1.30]],
[4.60, 6.20, [1.05, 1.65, 2.55], [1.65, 1.58, 2.45], [0.10, 1.68, -1.30], [0.55, 1.45, -0.35]],
[6.20, 7.68, [1.65, 1.58, 2.45], [1.35, 1.55, 1.75], [0.55, 1.45, -0.35], [0.55, 1.52, -0.20]],
[7.68, 10.00, [2.35, 1.60, 3.60], [2.65, 1.55, 3.90], [0.35, 1.05, -0.80], [0.35, 1.02, -0.80]],
[10.00, 11.60, [2.65, 1.55, 3.90], [-0.85, 1.45, 3.60], [0.35, 1.02, -0.80], [-1.75, 1.05, -0.60]],
[11.60, 13.40, [-1.05, 1.38, 2.85], [-1.25, 1.52, 1.95], [-1.85, 1.10, -0.60], [-2.05, 1.35, -1.35]],
[13.40, 14.70, [-1.25, 1.52, 1.95], [1.85, 1.36, 2.65], [-2.05, 1.35, -1.35], [1.15, 1.05, -0.25]],
[14.70, 15.40, [1.85, 1.36, 2.65], [0.25, 1.25, -1.35], [1.15, 1.05, -0.25], [0.00, 1.15, -3.50]],
// Set B (x = 120)
[15.40, 17.20, [115.60, 1.70, 5.20], [116.60, 1.60, 4.90], [117.45, 1.00, -0.20], [117.30, 1.00, -0.35]],
[17.20, 19.80, [116.60, 1.60, 4.90], [118.20, 1.55, 4.40], [117.30, 1.00, -0.35], [117.55, 1.02, -0.55]],
[19.80, 22.78, [118.40, 1.48, 2.95], [120.15, 1.35, 3.20], [117.05, 1.10, -0.55], [120.15, 0.98, -0.45]],
[22.78, 25.60, [120.15, 1.35, 3.20], [120.45, 1.28, 2.15], [120.15, 0.98, -0.45], [120.30, 0.92, -0.95]],
[25.60, 27.40, [120.45, 1.28, 2.15], [121.85, 1.36, 3.10], [120.30, 0.92, -0.95], [121.90, 1.02, -0.75]],
[27.40, 30.77, [121.85, 1.36, 3.10], [123.15, 1.42, 2.75], [121.90, 1.02, -0.75], [122.00, 1.05, -1.20]],
[30.77, 32.30, [123.15, 1.42, 2.75], [123.35, 1.32, 2.65], [122.00, 1.05, -1.20], [122.50, 1.02, 0.65]],
[32.30, 33.40, [124.30, 1.55, 4.30], [124.55, 1.60, 4.70], [122.55, 1.02, 0.30], [122.75, 1.05, -0.10]],
[33.40, 36.40, [124.55, 1.60, 4.70], [124.85, 1.70, 5.10], [122.75, 1.05, -0.10], [122.85, 1.10, -0.45]],
[36.40, 38.50, [124.45, 1.55, 3.35], [126.20, 1.65, 4.20], [122.80, 1.25, -0.65], [123.20, 1.15, 0.20]],
// Set C (x = 240)
[38.50, 40.10, [235.60, 1.45, 4.10], [237.40, 1.38, 3.85], [236.90, 1.05, 1.10], [237.60, 1.05, 0.40]],
[40.10, 41.20, [237.40, 1.38, 3.85], [238.60, 1.50, 4.90], [237.60, 1.05, 0.40], [238.20, 1.02, 0.55]],
[41.20, 42.60, [239.30, 1.55, 5.70], [240.10, 1.55, 5.55], [239.90, 1.00, 0.70], [240.85, 1.00, 0.45]],
[42.60, 43.80, [240.10, 1.55, 5.55], [241.10, 1.55, 5.35], [240.85, 1.00, 0.45], [241.35, 0.98, 0.20]],
[43.80, 44.90, [241.05, 1.55, 5.10], [242.85, 1.52, 4.90], [241.35, 0.95, -0.35], [243.05, 0.98, 0.10]],
[44.90, 45.60, [242.95, 1.42, 4.05], [243.60, 2.35, 2.20], [243.15, 1.00, 0.15], [243.40, 1.35, -1.80]],
// Set D (x = 360)
[45.60, 47.80, [361.10, 2.90, 6.10], [361.05, 1.62, 5.35], [361.00, 1.25, -1.55], [361.00, 1.12, -1.50]],
[47.80, 49.60, [361.05, 1.62, 5.35], [361.15, 1.58, 4.95], [361.00, 1.12, -1.50], [361.05, 1.14, -1.45]],
[49.60, 50.56, [361.15, 1.58, 4.95], [361.10, 1.58, 5.05], [361.05, 1.14, -1.45], [361.05, 1.14, -1.45]],
[50.56, 55.07, [361.10, 1.58, 5.05], [360.95, 1.60, 5.25], [361.05, 1.14, -1.45], [361.10, 1.14, -1.45]],
[55.07, 57.20, [360.95, 1.60, 5.25], [361.20, 1.62, 5.35], [361.10, 1.14, -1.45], [361.25, 1.18, -1.50]],
[57.20, 59.63, [361.20, 1.62, 5.35], [361.25, 1.64, 5.15], [361.25, 1.14, -1.45], [361.25, 1.14, -1.45]]
];
function applyFrame(rawT) {
const t = clamp(rawT, 0, TOTAL);
advanceSim(t);
// Set A: Lamp swing after hero brushes it around t = 5.3
if (refs.lampPivot && typeof refs.lampAngle === 'function') {
refs.lampPivot.rotation.z = refs.lampAngle(t);
refs.lampPivot.rotation.x = t > 5.6 ? 0.4 * refs.lampAngle(t - 0.3) : 0;
}
// Set B: Weighing scales deflection
if (refs.scale70 && typeof refs.scaleY === 'function') {
refs.scale70.position.y = -refs.scaleY(70, t);
}
if (refs.scale114 && typeof refs.scaleY === 'function') {
refs.scale114.position.y = -refs.scaleY(114, t);
}
// Set B: Heart fluid column & giant heart pulse
if (refs.heartColumn && typeof refs.columnH === 'function') {
const h = refs.columnH(t);
const sy = Math.max(0.01, h / 1.132);
refs.heartColumn.scale.y = sy;
if (refs.heartColumnBaseY !== undefined) {
refs.heartColumn.position.y = refs.heartColumnBaseY + h * 0.5;
}
}
if (typeof refs.heartPulse === 'function') {
const p = refs.heartPulse(t);
if (refs.giantHeart) {
refs.giantHeart.scale.setScalar(p);
}
if (refs.heartStatue) {
refs.heartStatue.scale.setScalar(p);
}
}
// Clouds drift in Set C and Set D
if (refs.cloudsC) {
for (let i = 0; i < refs.cloudsC.length; i++) {
const c = refs.cloudsC[i];
const base = c.userData && c.userData.baseX !== undefined ? c.userData.baseX : (i - 1) * 4.5;
c.position.x = ((base + t * 0.32 + 12) % 24) - 12;
}
}
if (refs.cloudsD) {
for (let i = 0; i < refs.cloudsD.length; i++) {
const c = refs.cloudsD[i];
const base = c.userData && c.userData.baseX !== undefined ? c.userData.baseX : (i - 1) * 4.5;
c.position.x = ((base + t * 0.28 + 12) % 24) - 12;
}
}
// Gentle idle waves & vendor nod
if (refs.guestA && refs.guestA.parts && refs.guestA.parts.shoulderR) {
refs.guestA.parts.shoulderR.rotation.z = -0.25 + 0.14 * Math.sin(t * 3.2);
}
if (refs.guestD && refs.guestD.parts && refs.guestD.parts.shoulderR) {
refs.guestD.parts.shoulderR.rotation.z = -0.25 + 0.16 * Math.sin(t * 3.5 + 1.1);
}
if (refs.dutch && refs.dutch.parts && refs.dutch.parts.shoulderR) {
refs.dutch.parts.shoulderR.rotation.z = -0.22 + 0.12 * Math.sin(t * 2.8 + 0.5);
}
if (refs.vendor && refs.vendor.parts && refs.vendor.parts.head) {
refs.vendor.parts.head.rotation.x = 0.08 * Math.sin(t * 3.0);
}
// DOM Cards
for (let i = 0; i < CARD_SCHEDULE.length; i++) {
const [cid, t0, t1] = CARD_SCHEDULE[i];
showCard(cid, t0, t1, t);
}
const seriesEl = getCardEl('card-series');
if (seriesEl) {
seriesEl.style.opacity = t >= 55.07 ? '0' : '1';
}
// Camera interpolation & transitions
const app = typeof window !== 'undefined' ? window.__app : null;
if (app && app.camera) {
let seg = CAM_SEGS[CAM_SEGS.length - 1];
for (let i = 0; i < CAM_SEGS.length; i++) {
if (t >= CAM_SEGS[i][0] && t <= CAM_SEGS[i][1]) {
seg = CAM_SEGS[i];
break;
}
}
const [st0, st1, p0, p1, g0, g1] = seg;
const e = smootherstep(st0, st1, t);
const cx = lerp(p0[0], p1[0], e);
const cy = lerp(p0[1], p1[1], e);
const cz = lerp(p0[2], p1[2], e);
const tx = lerp(g0[0], g1[0], e);
const ty = lerp(g0[1], g1[1], e);
const tz = lerp(g0[2], g1[2], e);
app.camera.position.set(cx, cy, cz);
if (app.controls && app.controls.target) {
app.controls.target.set(tx, ty, tz);
}
app.camera.lookAt(tx, ty, tz);
let fov = 42;
if (t >= 14.70 && t <= 15.40) {
fov = lerp(42, 58, smootherstep(14.70, 15.40, t));
} else if (t > 15.40 && t <= 16.00) {
fov = lerp(54, 42, smootherstep(15.40, 16.00, t));
} else if (t >= 37.80 && t <= 38.50) {
fov = lerp(42, 56, smootherstep(37.80, 38.50, t));
} else if (t > 38.50 && t <= 39.10) {
fov = lerp(52, 42, smootherstep(38.50, 39.10, t));
} else if (t >= 44.90 && t <= 45.60) {
fov = lerp(42, 56, smootherstep(44.90, 45.60, t));
} else if (t > 45.60 && t <= 46.20) {
fov = lerp(52, 42, smootherstep(45.60, 46.20, t));
}
if (Math.abs(app.camera.fov - fov) > 1e-3) {
app.camera.fov = fov;
app.camera.updateProjectionMatrix();
}
if (typeof window !== 'undefined') {
window.__focusX = tx;
window.__focusZ = tz;
}
}
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let startTime = null;
function update(now) {
if (startTime === null) {
startTime = now;
}
const elapsed = (now - startTime) * 0.001;
applyFrame(elapsed % TOTAL);
}
return {
group: root,
recordFrame,
update
};
}
