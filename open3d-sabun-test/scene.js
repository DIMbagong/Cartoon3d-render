import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';
export function buildScene() {
const TOTAL = 57.07;
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
const group = new THREE.Group();
const gA = new THREE.Group(); gA.position.x = 0; group.add(gA);
const gB = new THREE.Group(); gB.position.x = 120; group.add(gB);
const gC = new THREE.Group(); gC.position.x = 240; group.add(gC);
const gD = new THREE.Group(); gD.position.x = 360; group.add(gD);
const refs = {};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, t) => {
const x = clamp((t - a) / (b - a), 0, 1);
return x * x * (3 - 2 * x);
};
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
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
const rng = mulberry32(20261212);
const mat = (kind, color, opts) => makeMat(kind, color, opts);
function addBox(parent, w, h, d, x, y, z, color, kind = 'wood', r = 0.04) {
const geo = roundedBox(w, h, d, Math.min(r, w * 0.45, h * 0.45, d * 0.45), 3);
const mesh = new THREE.Mesh(geo, mat(kind, color));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
function addBall(parent, rad, x, y, z, color, kind = 'toy', seg = 24) {
const mesh = new THREE.Mesh(new THREE.SphereGeometry(rad, seg, seg), mat(kind, color));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
function addCyl(parent, rt, rb, h, x, y, z, color, kind = 'wood', seg = 24) {
const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(kind, color));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
const COL = {
emerald: '#17663C',
gold: '#E9B44C',
money: '#7FB069',
moneyDark: '#4E9B47',
bread: '#D9A05B',
breadDark: '#B57B3B',
stone: '#CBBFA8',
roof: '#8D5B4C',
awningGreen: '#2E7D4F',
boardDark: '#2E2A26',
hallFloor: '#D6D0C4',
mutedRed: '#B5534C',
};
let hero = null;
function spawnHero() {
if (hero && hero.group && hero.group.parent) {
hero.group.parent.remove(hero.group);
}
hero = makeHero({
shirt: PALETTE.heroShirt,
skin: PALETTE.skin,
hair: PALETTE.hair,
pants: PALETTE.denim,
blinkSeed: 7,
});
const sh = contactShadow(0.75, 0.34);
sh.position.y = 0.01;
hero.group.add(sh);
group.add(hero.group);
refs.hero = hero;
return hero;
}
spawnHero();
function makeBreadLoaf(parent, x, y, z, scale = 1, rotY = 0) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.rotation.y = rotY;
g.scale.setScalar(scale);
const body = new THREE.Mesh(
new THREE.CapsuleGeometry(0.11, 0.24, 12, 24),
mat('toy', COL.bread)
);
body.rotation.z = Math.PI / 2;
body.scale.set(1, 1, 0.82);
body.castShadow = true;
body.receiveShadow = true;
g.add(body);
for (let i = -1; i <= 1; i++) {
const score = addBox(g, 0.025, 0.02, 0.14, i * 0.08, 0.085, 0, COL.breadDark, 'toy', 0.008);
score.rotation.y = 0.35;
}
parent.add(g);
return g;
}
function makeMoneyStack(parent, x, y, z, count = 4, rotY = 0, scale = 1) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.rotation.y = rotY;
g.scale.setScalar(scale);
for (let i = 0; i < count; i++) {
const col = i % 2 === 0 ? COL.money : COL.moneyDark;
addBox(g, 0.22, 0.04, 0.11, (rng() - 0.5) * 0.015, 0.02 + i * 0.042, (rng() - 0.5) * 0.015, col, 'toy', 0.008);
}
addBox(g, 0.04, count * 0.042 + 0.005, 0.116, 0, (count * 0.042) * 0.5, 0, COL.gold, 'cloth', 0.005);
parent.add(g);
return g;
}
function makeTree(parent, x, y, z, scale = 1) {
const g = new THREE.Group();
g.position.set(x, y, z);
g.scale.setScalar(scale);
addCyl(g, 0.12, 0.18, 1.3, 0, 0.65, 0, '#7A543E', 'wood', 20);
addBall(g, 0.68, 0, 1.65, 0, PALETTE.sage, 'toy', 24);
addBall(g, 0.52, -0.38, 1.38, 0.2, '#7D9879', 'toy', 20);
addBall(g, 0.48, 0.38, 1.42, -0.18, '#9BB497', 'toy', 20);
const sh = contactShadow(1.3, 0.26);
sh.position.y = 0.015;
g.add(sh);
parent.add(g);
return g;
}
function makeStreetLamp(parent, x, y, z) {
const g = new THREE.Group();
g.position.set(x, y, z);
addCyl(g, 0.12, 0.16, 0.28, 0, 0.14, 0, '#3D4047', 'metal', 20);
addCyl(g, 0.045, 0.06, 3.1, 0, 1.65, 0, '#3D4047', 'metal', 20);
addBox(g, 0.55, 0.06, 0.06, 0.24, 3.12, 0, '#3D4047', 'metal', 0.02);
addBall(g, 0.16, 0.46, 2.98, 0, '#FFF1C9', 'toy', 20);
parent.add(g);
return g;
}
// =========================================================================
// SET A: PASAR ROTI (x = 0)
// =========================================================================
addBox(gA, 14, 0.24, 10, 0, -0.12, 0, COL.stone, 'floor', 0.06);
const paveCols = ['#D9CEB8', '#CFC3AC', '#E0D6C3', '#C5B89F'];
for (let ix = -6; ix <= 6; ix++) {
for (let iz = -4; iz <= 4; iz++) {
if ((ix + iz) % 2 === 0 && rng() > 0.35) {
const pw = 0.72 + rng() * 0.28;
const pd = 0.56 + rng() * 0.24;
const px = ix * 1.02 + (rng() - 0.5) * 0.2;
const pz = iz * 1.02 + (rng() - 0.5) * 0.2;
addBox(gA, pw, 0.04, pd, px, 0.005, pz, paveCols[Math.floor(rng() * paveCols.length)], 'floor', 0.015);
}
}
}
// Lapak Roti at (1.7, 0, -1.7)
const stallA = new THREE.Group();
stallA.position.set(1.7, 0, -1.7);
gA.add(stallA);
addBox(stallA, 2.3, 1.05, 0.85, 0, 0.525, 0, PALETTE.floorWood, 'wood', 0.04);
addBox(stallA, 2.42, 0.09, 0.96, 0, 1.07, 0, '#B5815E', 'wood', 0.03);
addBox(stallA, 2.1, 0.72, 0.06, 0, 0.5, 0.42, '#84573D', 'wood', 0.02);
const polePos = [[-1.06, -0.36], [1.06, -0.36], [-1.06, 0.36], [1.06, 0.36]];
polePos.forEach(([px, pz]) => {
addBox(stallA, 0.08, 2.55, 0.08, px, 1.275, pz, '#7B4F35', 'wood', 0.02);
});
const awningA = new THREE.Group();
awningA.position.set(0, 2.52, 0.08);
awningA.rotation.x = -0.28;
stallA.add(awningA);
for (let i = 0; i < 7; i++) {
const stripeCol = i % 2 === 0 ? COL.awningGreen : PALETTE.cream;
addBox(awningA, 0.36, 0.06, 1.38, -1.08 + i * 0.36, 0, 0, stripeCol, 'cloth', 0.02);
}
// Rak roti 3 tingkat dengan 12 roti kapsul
const rackA = new THREE.Group();
rackA.position.set(-0.62, 1.12, -0.26);
stallA.add(rackA);
addBox(rackA, 0.05, 1.05, 0.34, -0.48, 0.52, 0, '#7B4F35', 'wood', 0.015);
addBox(rackA, 0.05, 1.05, 0.34, 0.48, 0.52, 0, '#7B4F35', 'wood', 0.015);
for (let tier = 0; tier < 3; tier++) {
const ty = 0.16 + tier * 0.34;
addBox(rackA, 0.98, 0.04, 0.32, 0, ty, 0, '#A57252', 'wood', 0.01);
for (let b = 0; b < 4; b++) {
makeBreadLoaf(rackA, -0.34 + b * 0.225, ty + 0.09, 0.02, 0.58, 0.08 * (b - 1.5));
}
}
// Roti hero di konter + plat ROTI
const heroLoafA = makeBreadLoaf(stallA, 0.25, 1.22, 0.12, 1.15, -0.18);
refs.heroLoafA = heroLoafA;
const rotiPlate = makeLabelPlate('ROTI', { w: 0.52, h: 0.24, bg: PALETTE.cream, ink: PALETTE.ink });
rotiPlate.position.set(0.25, 1.22, 0.48);
rotiPlate.rotation.x = -0.22;
stallA.add(rotiPlate);
// Papan harga dinamis (4 plat bertumpuk)
const priceStandA = new THREE.Group();
priceStandA.position.set(0.88, 1.12, 0.2);
stallA.add(priceStandA);
addCyl(priceStandA, 0.03, 0.035, 0.55, 0, 0.275, 0, '#5B3E2B', 'wood', 20);
addBox(priceStandA, 0.86, 0.42, 0.05, 0, 0.62, 0, '#3B2D24', 'wood', 0.02);
const priceLabelsA = ['Rp10 RIBU', 'Rp1 JUTA', 'Rp100 JUTA', '550 JUTA'];
refs.pricePlatesA = priceLabelsA.map((txt, idx) => {
const p = makeLabelPlate(txt, {
title: 'HARGA',
w: 0.78,
h: 0.34,
bg: idx === 3 ? '#FDE68A' : PALETTE.cream,
ink: idx === 3 ? '#991B1B' : PALETTE.ink,
});
p.position.set(0, 0.62, 0.032);
p.visible = idx === 0;
priceStandA.add(p);
return p;
});
// Gerobak uang refs.cartA di (-0.9, 0, 1.5)
const cartA = new THREE.Group();
cartA.position.set(-0.9, 0, 1.5);
cartA.rotation.y = 0.52;
gA.add(cartA);
refs.cartA = cartA;
const trayA = new THREE.Group();
trayA.position.set(0, 0.58, 0);
trayA.rotation.x = -0.14;
cartA.add(trayA);
addBox(trayA, 0.92, 0.42, 1.25, 0, 0, 0, '#9E6846', 'wood', 0.04);
addBox(trayA, 0.98, 0.07, 1.32, 0, 0.21, 0, '#B57B56', 'wood', 0.02);
// Roda depan besar + 2 kaki + pegangan
const wheelA = addCyl(cartA, 0.3, 0.3, 0.1, 0, 0.3, 0.78, '#463A32', 'wood', 28);
wheelA.rotation.z = Math.PI / 2;
const hubA = addCyl(cartA, 0.09, 0.09, 0.13, 0, 0.3, 0.78, COL.gold, 'metal', 20);
hubA.rotation.z = Math.PI / 2;
addBox(cartA, 0.07, 0.44, 0.07, -0.34, 0.22, -0.45, '#6C4730', 'wood', 0.015);
addBox(cartA, 0.07, 0.44, 0.07, 0.34, 0.22, -0.45, '#6C4730', 'wood', 0.015);
addBox(cartA, 0.06, 0.06, 0.72, -0.36, 0.56, -0.86, '#7C5338', 'wood', 0.02);
addBox(cartA, 0.06, 0.06, 0.72, 0.36, 0.56, -0.86, '#7C5338', 'wood', 0.02);
// Gunung uang di gerobak
const moundA = addBall(trayA, 0.52, 0, 0.26, 0, COL.money, 'toy', 24);
moundA.scale.set(0.86, 0.65, 1.08);
for (let i = 0; i < 12; i++) {
const ang = (i / 12) * Math.PI * 2;
const rad = 0.12 + rng() * 0.26;
makeMoneyStack(trayA, Math.cos(ang) * rad, 0.25 + rng() * 0.25, Math.sin(ang) * rad * 1.15, 2 + Math.floor(rng() * 3), rng() * Math.PI, 0.82);
}
for (let c = 0; c < 10; c++) {
addCyl(trayA, 0.055, 0.055, 0.025, (rng() - 0.5) * 0.65, 0.42 + rng() * 0.2, (rng() - 0.5) * 0.78, COL.gold, 'metal', 20);
}
const uangPlateA = makeLabelPlate('UANG', { w: 0.56, h: 0.24, bg: COL.emerald, ink: PALETTE.cream });
uangPlateA.position.set(0, 0.02, 0.64);
trayA.add(uangPlateA);
const cartShadowA = contactShadow(1.5, 0.32);
cartShadowA.position.y = 0.012;
cartA.add(cartShadowA);
// Hujan uang refs.moneyRainA (60 plane hijau dua sisi)
refs.moneyRainA = [];
const billGeoA = new THREE.PlaneGeometry(0.16, 0.09);
const billMat1 = new THREE.MeshStandardMaterial({ color: COL.money, roughness: 0.65, side: THREE.DoubleSide });
const billMat2 = new THREE.MeshStandardMaterial({ color: COL.moneyDark, roughness: 0.65, side: THREE.DoubleSide });
for (let i = 0; i < 60; i++) {
const m = new THREE.Mesh(billGeoA, i % 2 === 0 ? billMat1 : billMat2);
const bx = lerp(-4, 4, rng());
const by = lerp(0, 6, rng());
const bz = lerp(-3, 3, rng());
m.position.set(bx, by, bz);
m.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
gA.add(m);
refs.moneyRainA.push({
mesh: m,
x: bx,
y: by,
z: bz,
speed: 0.55 + rng() * 0.65,
sway: 0.2 + rng() * 0.35,
phase: rng() * Math.PI * 2,
});
}
// NPC penjual di belakang konter (1.7, 0, -2.5)
const sellerA = makeHero({ shirt: PALETTE.sage, skin: PALETTE.skin, hair: '#3B2B22', pants: '#4E5861', blinkSeed: 19 });
sellerA.group.position.set(1.7, 0, -2.5);
sellerA.group.rotation.y = 0;
const sellerSh = contactShadow(0.75, 0.32);
sellerSh.position.y = 0.01;
sellerA.group.add(sellerSh);
if (sellerA.parts && sellerA.parts.shoulderL) {
sellerA.parts.shoulderL.rotation.z = 0.45;
sellerA.parts.shoulderR.rotation.z = -0.45;
if (sellerA.parts.elbowL) sellerA.parts.elbowL.rotation.x = -0.85;
if (sellerA.parts.elbowR) sellerA.parts.elbowR.rotation.x = -0.85;
}
gA.add(sellerA.group);
refs.sellerA = sellerA;
// 3 NPC penawar
const bidderCfg = [
{ pos: [-2.6, 0, -0.6], rotY: 1.25, shirt: PALETTE.denim, seed: 31 },
{ pos: [3.2, 0, 0.6], rotY: -0.78, shirt: PALETTE.cream, seed: 43 },
{ pos: [-3.1, 0, 1.8], rotY: 0.85, shirt: COL.mutedRed, seed: 57 },
];
refs.biddersA = bidderCfg.map((cfg) => {
const npc = makeHero({ shirt: cfg.shirt, skin: PALETTE.skin, hair: PALETTE.hair, pants: '#49525E', blinkSeed: cfg.seed });
npc.group.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
npc.group.rotation.y = cfg.rotY;
const sh = contactShadow(0.75, 0.32);
sh.position.y = 0.01;
npc.group.add(sh);
const heldMoney = makeMoneyStack(npc.group, 0.22, 1.06, 0.34, 4, 0.2, 0.85);
gA.add(npc.group);
return { npc, heldMoney, basePos: cfg.pos };
});
// Latar Set A: 3 rumah krem atap segitiga cokelat di z = -4.6
[-4.4, -0.4, 4.3].forEach((hx, idx) => {
const house = new THREE.Group();
house.position.set(hx, 0, -4.6);
gA.add(house);
const hw = 2.6 + (idx === 1 ? 0.4 : 0);
const hh = 2.5 + (idx === 1 ? 0.35 : 0);
addBox(house, hw, hh, 2.2, 0, hh * 0.5, 0, PALETTE.wall, 'wall', 0.06);
const roof = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.78, 1.35, 4), mat('wood', COL.roof));
roof.position.set(0, hh + 0.62, 0);
roof.rotation.y = Math.PI / 4;
roof.castShadow = true;
roof.receiveShadow = true;
house.add(roof);
addBox(house, 0.55, 0.65, 0.08, -0.58, hh * 0.58, 1.1, '#5D748B', 'toy', 0.02);
addBox(house, 0.55, 0.65, 0.08, 0.58, hh * 0.58, 1.1, '#5D748B', 'toy', 0.02);
addBox(house, 0.56, 1.05, 0.08, 0, 0.525, 1.1, '#7D533B', 'wood', 0.02);
});
// 4 pohon sage + semak
makeTree(gA, -5.6, 0, -2.5, 1.05);
makeTree(gA, 5.5, 0, -2.8, 1.1);
makeTree(gA, -5.2, 0, 2.6, 0.92);
makeTree(gA, 5.4, 0, 2.4, 0.96);
[[-4.2, -3.1], [3.6, -3.3], [-4.8, 0.6], [4.9, 0.2]].forEach(([bx, bz]) => {
addBall(gA, 0.38, bx, 0.28, bz, PALETTE.sage, 'toy', 20);
addBall(gA, 0.28, bx + 0.26, 0.22, bz + 0.14, '#7E987A', 'toy', 20);
});
// Lapak sayur kiri (-4.2, 0, -1.2)
const vegStall = new THREE.Group();
vegStall.position.set(-4.2, 0, -1.2);
vegStall.rotation.y = 0.55;
gA.add(vegStall);
addBox(vegStall, 1.5, 0.85, 0.72, 0, 0.425, 0, '#9E7154', 'wood', 0.03);
addBox(vegStall, 0.52, 0.22, 0.45, -0.35, 0.94, 0, '#785038', 'wood', 0.02);
addBox(vegStall, 0.52, 0.22, 0.45, 0.35, 0.94, 0, '#785038', 'wood', 0.02);
for (let v = 0; v < 5; v++) {
addBall(vegStall, 0.09, -0.45 + v * 0.06, 1.08, (v % 2 - 0.5) * 0.12, '#6BA353', 'toy', 20);
addBall(vegStall, 0.085, 0.24 + v * 0.055, 1.08, (v % 2 - 0.5) * 0.12, '#E07A3B', 'toy', 20);
}
// Lapak ikan kanan kecil (4.5, 0, -1.1)
const fishStall = new THREE.Group();
fishStall.position.set(4.5, 0, -1.1);
fishStall.rotation.y = -0.52;
gA.add(fishStall);
addBox(fishStall, 1.45, 0.85, 0.72, 0, 0.425, 0, '#8A6752', 'wood', 0.03);
addBox(fishStall, 1.25, 0.08, 0.56, 0, 0.89, 0, '#DCE8EF', 'toy', 0.02);
for (let f = 0; f < 4; f++) {
const fish = addBall(fishStall, 0.11, -0.38 + f * 0.25, 0.96, 0, '#8BA6B8', 'toy', 20);
fish.scale.set(1.6, 0.55, 0.75);
}
// Lampu jalan & dressing tambahan
makeStreetLamp(gA, -3.5, 0, -3.1);
makeStreetLamp(gA, 3.8, 0, -3.1);
addBox(gA, 0.52, 0.48, 0.52, 0.15, 0.24, -2.55, '#8E6244', 'wood', 0.03);
addCyl(gA, 0.24, 0.22, 0.56, 3.3, 0.28, -2.2, '#7B5138', 'wood', 20);
addCyl(gA, 0.22, 0.18, 0.34, -2.1, 0.17, -2.7, '#B5895A', 'wood', 20);
// Ambient burung kecil melintas (refs.birdA)
const birdA = new THREE.Group();
birdA.position.set(-5, 3.8, -1.5);
gA.add(birdA);
addBall(birdA, 0.1, 0, 0, 0, '#F4F1EA', 'toy', 20);
const wingL = addBox(birdA, 0.22, 0.025, 0.1, -0.14, 0.02, 0, '#4A6583', 'toy', 0.008);
const wingR = addBox(birdA, 0.22, 0.025, 0.1, 0.14, 0.02, 0, '#4A6583', 'toy', 0.008);
refs.birdA = { group: birdA, wingL, wingR };
// =========================================================================
// SET B: AULA HIPERINFLASI (x = 120)
// =========================================================================
addBox(gB, 14, 0.24, 10, 0, -0.12, 0, COL.hallFloor, 'floor', 0.06);
addBox(gB, 3.6, 0.04, 7.2, 0, 0.015, 0.4, COL.emerald, 'cloth', 0.02);
addBox(gB, 3.8, 0.03, 7.4, 0, 0.01, 0.4, COL.gold, 'cloth', 0.02);
// Dinding belakang papan harga RAKSASA gelap #2E2A26 11x6.5 di z = -3.4
addBox(gB, 11.4, 6.9, 0.35, 0, 3.45, -3.55, '#1F1C19', 'wall', 0.06);
addBox(gB, 11, 6.5, 0.22, 0, 3.35, -3.4, COL.boardDark, 'wall', 0.05);
// Grid 8x5 plat kecil krem pada papan
const miniCols = [PALETTE.cream, '#E6DFD1', '#DDD4C3', '#EAE3D5'];
for (let r = 0; r < 5; r++) {
for (let c = 0; c < 8; c++) {
const gx = -4.2 + c * 1.2;
const gy = 1.15 + r * 1.08;
// Kosongkan area tengah atas untuk 3 plat besar
if (r >= 2 && r <= 3 && c >= 1 && c <= 6) continue;
addBox(gB, 0.92, 0.56, 0.05, gx, gy, -3.26, miniCols[(r + c) % miniCols.length], 'toy', 0.02);
if ((r + c) % 2 === 0) {
addBox(gB, 0.55, 0.09, 0.02, gx, gy + 0.08, -3.22, '#6E665C', 'toy', 0.008);
addBox(gB, 0.38, 0.08, 0.02, gx - 0.08, gy - 0.1, -3.22, COL.emerald, 'toy', 0.008);
}
}
}
// 3 plat besar berlabel di papan
const boardSpecs = [
{ text: '550 JUTA', title: 'ROTI', x: -3.1, y: 3.9, bg: '#FDE68A', ink: '#991B1B' },
{ text: '98%/HARI', title: 'INFLASI', x: 0, y: 4.1, bg: PALETTE.cream, ink: PALETTE.ink },
{ text: '100 TRILIUN', title: 'ZIMBABWE', x: 3.1, y: 3.9, bg: COL.emerald, ink: PALETTE.cream },
];
refs.boardPlates = boardSpecs.map((sp) => {
const plate = makeLabelPlate(sp.text, { title: sp.title, w: 2.55, h: 1.15, bg: sp.bg, ink: sp.ink });
plate.position.set(sp.x, sp.y, -3.24);
gB.add(plate);
return plate;
});
// 3 gunung uang kertas hijau besar + tumpukan balok uang
const moundSpecsB = [
{ x: -3.6, z: -1.1, r: 1.35, sy: 0.72 },
{ x: 3.5, z: -1.2, r: 1.45, sy: 0.78 },
{ x: -3.9, z: 1.6, r: 1.05, sy: 0.65 },
];
moundSpecsB.forEach((ms) => {
const m = addBall(gB, ms.r, ms.x, ms.r * ms.sy * 0.55, ms.z, COL.money, 'toy', 28);
m.scale.set(1.05, ms.sy, 0.95);
for (let k = 0; k < 6; k++) {
const a = (k / 6) * Math.PI * 2;
makeMoneyStack(gB, ms.x + Math.cos(a) * ms.r * 0.75, 0.02, ms.z + Math.sin(a) * ms.r * 0.75, 3 + (k % 3), a, 1.15);
}
});
// Lembaran raksasa refs.bigBill melayang y = 2.6
const bigBill = new THREE.Group();
bigBill.position.set(0, 2.6, -0.9);
bigBill.rotation.set(0.08, -0.14, 0.06);
gB.add(bigBill);
addBox(bigBill, 2.6, 1.5, 0.06, 0, 0, 0, '#9AD18B', 'toy', 0.03);
addBox(bigBill, 2.38, 1.28, 0.07, 0, 0, 0, COL.moneyDark, 'toy', 0.02);
const bigBillPlate = makeLabelPlate('100 TRILIUN', { title: 'BANK NOTE', w: 2.15, h: 1.05, bg: '#E6F4DF', ink: '#174C2D' });
bigBillPlate.position.set(0, 0, 0.045);
bigBill.add(bigBillPlate);
refs.bigBill = bigBill;
// Meja kasir + mesin cetak uang sederhana refs.printerB
const deskB = new THREE.Group();
deskB.position.set(2.8, 0, 1.35);
deskB.rotation.y = -0.45;
gB.add(deskB);
addBox(deskB, 1.9, 0.96, 0.82, 0, 0.48, 0, '#6B4D3B', 'wood', 0.04);
addBox(deskB, 2.0, 0.08, 0.9, 0, 0.98, 0, '#8A634C', 'wood', 0.03);
const printerB = new THREE.Group();
printerB.position.set(-0.32, 1.02, 0.02);
deskB.add(printerB);
addBox(printerB, 0.76, 0.46, 0.54, 0, 0.23, 0, '#4E565E', 'metal', 0.03);
const roller1 = addCyl(printerB, 0.08, 0.08, 0.66, 0, 0.46, 0.08, '#9BA4AD', 'metal', 24);
roller1.rotation.z = Math.PI / 2;
const roller2 = addCyl(printerB, 0.08, 0.08, 0.66, 0, 0.46, -0.1, '#9BA4AD', 'metal', 24);
roller2.rotation.z = Math.PI / 2;
const outPaper = addBox(printerB, 0.44, 0.02, 0.34, 0, 0.32, 0.36, COL.money, 'toy', 0.005);
outPaper.rotation.x = 0.25;
refs.printerB = { group: printerB, roller1, roller2, outPaper };
// NPC kasir shirt denim di meja
const cashierB = makeHero({ shirt: PALETTE.denim, skin: PALETTE.skin, hair: '#2D241E', pants: '#343B44', blinkSeed: 73 });
cashierB.group.position.set(3.25, 0, 2.15);
cashierB.group.rotation.y = -2.6;
const cashierSh = contactShadow(0.75, 0.32);
cashierSh.position.y = 0.01;
cashierB.group.add(cashierSh);
gB.add(cashierB.group);
refs.cashierB = cashierB;
// Dinding samping dengan jendela tinggi & tiang lampu
[-6.8, 6.8].forEach((wx) => {
addBox(gB, 0.26, 6.6, 10, wx, 3.3, 0, PALETTE.wall, 'wall', 0.05);
for (let wz = -2; wz <= 2; wz += 2) {
addBox(gB, 0.32, 3.4, 1.1, wx, 3.5, wz, '#FFF7DF', 'toy', 0.02);
}
});
makeStreetLamp(gB, -5.2, 0, -2.5);
makeStreetLamp(gB, 5.2, 0, -2.5);
{
// Lantai jalan & trotoar
addBox(gC, 14, 0.2, 10, 0, -0.1, 0, '#B9AE9C', 'wall', 0.02);
addBox(gC, 14, 0.14, 2.8, 0, 0.07, -3.2, '#CEC4B4', 'wall', 0.03);
addBox(gC, 14, 0.03, 0.14, 0, 0.015, -1.75, '#A79B88', 'wall', 0.01);
for (let gx = -5.5; gx <= 5.5; gx += 2.2) {
addBox(gC, 1.0, 0.02, 0.14, gx, 0.01, 1.2, '#F4F1EA', 'toy', 0.01);
}
// Deret 3 toko tutup di z = -3.2
const shopConfigs = [
{ x: -4.2, wall: '#E8E0D2', trim: '#7A6A58', w: 3.4, h: 3.3 },
{ x: 0.0,  wall: '#5A7088', trim: '#3D4E61', w: 3.6, h: 3.6 },
{ x: 4.2,  wall: '#8FA88B', trim: '#5D735A', w: 3.4, h: 3.2 }
];
refs.shuttersC = [];
refs.shopMidC = null;
shopConfigs.forEach((sc, idx) => {
const shop = new THREE.Group();
shop.position.set(sc.x, 0.14, -3.2);
gC.add(shop);
if (idx === 1) refs.shopMidC = shop;
// Badan bangunan & atap datar
addBox(shop, sc.w, sc.h, 2.2, 0, sc.h * 0.5, 0, sc.wall, 'wall', 0.05);
addBox(shop, sc.w + 0.24, 0.22, 2.44, 0, sc.h + 0.11, 0, sc.trim, 'wood', 0.04);
// Pintu rol tutup (6 strip horizontal abu #8A8F98)
const shutter = new THREE.Group();
shutter.position.set(-0.35, 0, 1.12);
shop.add(shutter);
addBox(shutter, 1.65, 2.15, 0.08, 0, 1.075, -0.02, '#2B3038', 'toy', 0.02);
for (let s = 0; s < 6; s++) {
addBox(shutter, 1.56, 0.31, 0.07, 0, 0.2 + s * 0.34, 0.03, s % 2 === 0 ? '#8A8F98' : '#7D828B', 'metal', 0.015);
}
const tutupPlate = makeLabelPlate('TUTUP', { w: 0.9, h: 0.34, bg: '#3B2F2F', ink: '#F4F1EA' });
tutupPlate.position.set(0, 1.18, 0.09);
shutter.add(tutupPlate);
refs.shuttersC.push(shutter);
// Jendela gelap di samping pintu rol
addBox(shop, 0.92, 1.1, 0.08, 1.0, 1.45, 1.11, '#3A3532', 'wood', 0.02);
addBox(shop, 0.78, 0.94, 0.05, 1.0, 1.45, 1.14, '#222831', 'toy', 0.01);
});
// 40 lembar uang kertas berserakan di jalan (statis)
refs.litterC = [];
const litterGeo = new THREE.PlaneGeometry(0.24, 0.12);
const litterMatA = makeMat('toy', '#7FB069');
const litterMatB = makeMat('toy', '#5D9456');
for (let i = 0; i < 40; i++) {
const bill = new THREE.Mesh(litterGeo, i % 2 === 0 ? litterMatA : litterMatB);
bill.rotation.x = -Math.PI * 0.5 + (rng() - 0.5) * 0.16;
bill.rotation.z = rng() * Math.PI * 2;
bill.rotation.y = (rng() - 0.5) * 0.14;
bill.position.set((rng() - 0.5) * 11.5, 0.02 + rng() * 0.015, -1.3 + rng() * 5.2);
gC.add(bill);
refs.litterC.push(bill);
}
// Gerobak uang parkir kosong miring di (3.4, 0, 1.6) rotZ 0.12
const cartC = new THREE.Group();
cartC.position.set(3.4, 0, 1.6);
cartC.rotation.z = 0.12;
cartC.rotation.y = -0.35;
gC.add(cartC);
refs.cartC = cartC;
addBox(cartC, 1.25, 0.42, 0.82, 0, 0.56, 0, '#9C6B4E', 'wood', 0.04);
addBox(cartC, 1.08, 0.32, 0.66, 0, 0.64, 0, '#5E402E', 'wood', 0.02);
addCyl(cartC, 0.28, 0.28, 0.1, -0.32, 0.28, 0.44, '#3E3630', 'wood', 14).rotation.x = Math.PI * 0.5;
addCyl(cartC, 0.28, 0.28, 0.1, -0.32, 0.28, -0.44, '#3E3630', 'wood', 14).rotation.x = Math.PI * 0.5;
addBox(cartC, 0.08, 0.32, 0.08, 0.45, 0.2, 0.3, '#6F4D38', 'wood', 0.02);
addBox(cartC, 0.08, 0.32, 0.08, 0.45, 0.2, -0.3, '#6F4D38', 'wood', 0.02);
addBox(cartC, 0.65, 0.06, 0.06, -0.82, 0.66, 0.32, '#8A5D42', 'wood', 0.02);
addBox(cartC, 0.65, 0.06, 0.06, -0.82, 0.66, -0.32, '#8A5D42', 'wood', 0.02);
// Lapak barter hangat di (-1.6, 0, 0.4)
const stallC = new THREE.Group();
stallC.position.set(-1.6, 0, 0.4);
gC.add(stallC);
// Meja kayu
addBox(stallC, 2.6, 0.12, 1.15, 0, 0.82, 0, '#9C6B4E', 'wood', 0.03);
[[-1.12, -0.44], [1.12, -0.44], [-1.12, 0.44], [1.12, 0.44]].forEach(([lx, lz]) => {
addBox(stallC, 0.11, 0.82, 0.11, lx, 0.41, lz, '#7B523B', 'wood', 0.02);
});
// Tiang & tenda sage hangat
addCyl(stallC, 0.045, 0.045, 2.25, -1.2, 1.125, -0.48, '#7B523B', 'wood', 8);
addCyl(stallC, 0.045, 0.045, 2.25, 1.2, 1.125, -0.48, '#7B523B', 'wood', 8);
addCyl(stallC, 0.04, 0.04, 2.0, -1.2, 1.0, 0.48, '#7B523B', 'wood', 8);
addCyl(stallC, 0.04, 0.04, 2.0, 1.2, 1.0, 0.48, '#7B523B', 'wood', 8);
const canopy = addBox(stallC, 2.8, 0.1, 1.45, 0, 2.12, 0, '#8FA88B', 'cloth', 0.03);
canopy.rotation.x = 0.16;
addBox(stallC, 2.8, 0.16, 0.06, 0, 1.94, 0.68, '#E9B44C', 'cloth', 0.02);
// Barang barter di atas meja (y = 0.88)
const eggGrp = new THREE.Group();
eggGrp.position.set(-0.92, 0.88, 0.05);
stallC.add(eggGrp);
addCyl(eggGrp, 0.24, 0.17, 0.14, 0, 0.07, 0, '#B5895A', 'wood', 12);
[[-0.07, 0.15, -0.05], [0.07, 0.15, -0.04], [0, 0.16, 0.07], [0, 0.21, 0]].forEach(([ex, ey, ez]) => {
const egg = addBall(eggGrp, 0.075, ex, ey, ez, '#F4F1EA', 'toy', 10);
egg.scale.set(0.85, 1.18, 0.85);
});
const pEgg = makeLabelPlate('TELUR', { w: 0.46, h: 0.2, bg: '#F4F1EA', ink: '#3B2F2F' });
pEgg.position.set(0, 0.12, 0.34);
pEgg.rotation.x = -0.35;
eggGrp.add(pEgg);
const fishGrp = new THREE.Group();
fishGrp.position.set(-0.44, 0.88, -0.02);
stallC.add(fishGrp);
addBox(fishGrp, 0.36, 0.04, 0.26, 0, 0.02, 0, '#C79B6E', 'wood', 0.01);
const fishBody = addBall(fishGrp, 0.13, -0.03, 0.08, 0, '#7D9BB8', 'toy', 12);
fishBody.scale.set(1.5, 0.48, 0.72);
const fishTail = addBox(fishGrp, 0.11, 0.03, 0.14, 0.17, 0.08, 0, '#5E7C99', 'toy', 0.01);
fishTail.rotation.y = 0.4;
const pFish = makeLabelPlate('IKAN', { w: 0.44, h: 0.2, bg: '#F4F1EA', ink: '#3B2F2F' });
pFish.position.set(0, 0.12, 0.38);
pFish.rotation.x = -0.35;
fishGrp.add(pFish);
const logGrp = new THREE.Group();
logGrp.position.set(0.06, 0.88, -0.04);
stallC.add(logGrp);
[[-0.08, 0.06, 0], [0.08, 0.06, 0], [0, 0.17, 0]].forEach(([lx, ly, lz]) => {
const lg = addCyl(logGrp, 0.065, 0.065, 0.34, lx, ly, lz, '#8C5B3E', 'wood', 10);
lg.rotation.x = Math.PI * 0.5;
});
const pLog = makeLabelPlate('KAYU', { w: 0.44, h: 0.2, bg: '#F4F1EA', ink: '#3B2F2F' });
pLog.position.set(0, 0.12, 0.38);
pLog.rotation.x = -0.35;
logGrp.add(pLog);
const cocoGrp = new THREE.Group();
cocoGrp.position.set(0.54, 0.88, 0.02);
stallC.add(cocoGrp);
addBall(cocoGrp, 0.12, -0.06, 0.11, -0.04, '#6E4730', 'wood', 12);
addBall(cocoGrp, 0.11, 0.09, 0.1, 0.05, '#7D533A', 'wood', 12);
const pCoco = makeLabelPlate('KELAPA', { w: 0.5, h: 0.2, bg: '#F4F1EA', ink: '#3B2F2F' });
pCoco.position.set(0, 0.12, 0.34);
pCoco.rotation.x = -0.35;
cocoGrp.add(pCoco);
const loafGrp = new THREE.Group();
loafGrp.position.set(1.0, 0.88, 0.04);
stallC.add(loafGrp);
makeBreadLoaf(loafGrp, 0, 0.06, 0, 0.72, 0.25);
const pLoaf = makeLabelPlate('ROTI', { w: 0.44, h: 0.2, bg: '#F4F1EA', ink: '#3B2F2F' });
pLoaf.position.set(0, 0.12, 0.34);
pLoaf.rotation.x = -0.35;
loafGrp.add(pLoaf);
refs.barterGoodsC = { egg: eggGrp, fish: fishGrp, log: logGrp, coconut: cocoGrp, loaf: loafGrp };
// 2 NPC barter + 1 penjaga toko lesu
const npcC1 = makeHero({ shirt: '#17663C', blinkSeed: 21 });
npcC1.group.position.set(-2.7, 0, 1.3);
npcC1.group.rotation.y = 0.65;
const npcC1Shadow = contactShadow(0.75);
npcC1.group.add(npcC1Shadow);
gC.add(npcC1.group);
// Keranjang telur kecil di tangan npc1
const handBasket = new THREE.Group();
handBasket.position.set(0.24, 0.92, 0.3);
npcC1.group.add(handBasket);
addCyl(handBasket, 0.16, 0.11, 0.11, 0, 0, 0, '#B5895A', 'wood', 10);
addBall(handBasket, 0.055, -0.04, 0.06, 0, '#F4F1EA', 'toy', 8);
addBall(handBasket, 0.055, 0.05, 0.06, 0.02, '#F4F1EA', 'toy', 8);
const npcC2 = makeHero({ shirt: '#C99A45', blinkSeed: 34 });
npcC2.group.position.set(-0.5, 0, 1.35);
npcC2.group.rotation.y = -0.75;
npcC2.group.add(contactShadow(0.75));
gC.add(npcC2.group);
// Ikan di tangan npc2
const handFish = new THREE.Group();
handFish.position.set(-0.22, 0.95, 0.32);
handFish.rotation.y = 0.4;
npcC2.group.add(handFish);
const hfBody = addBall(handFish, 0.11, 0, 0, 0, '#7D9BB8', 'toy', 10);
hfBody.scale.set(1.5, 0.46, 0.7);
addBox(handFish, 0.09, 0.03, 0.12, 0.15, 0, 0, '#5E7C99', 'toy', 0.01);
refs.barterNpcC = [npcC1, npcC2];
const shopkeeperC = makeHero({ shirt: '#4A6583', blinkSeed: 47 });
shopkeeperC.group.position.set(0.9, 0.14, -2.2);
shopkeeperC.group.rotation.y = 0.25;
shopkeeperC.group.add(contactShadow(0.75));
gC.add(shopkeeperC.group);
// Bangku kecil di bawah penjaga toko
addBox(gC, 0.46, 0.34, 0.36, 0.9, 0.31, -2.28, '#8A5D42', 'wood', 0.03);
refs.shopkeeperC = shopkeeperC;
// Pohon 3, lampu jalan 2, semak, sepeda bersandar, burung
makeTree(gC, -5.8, 0.14, -2.1, 0.95);
makeTree(gC, 5.7, 0.14, -1.9, 1.05);
makeTree(gC, -5.4, 0, 2.9, 0.85);
makeStreetLamp(gC, -2.3, 0.14, -1.95);
makeStreetLamp(gC, 2.4, 0.14, -1.95);
[[-5.2, 0.22, -2.6, 0.32], [-4.8, 0.2, -2.5, 0.24], [5.1, 0.22, -2.5, 0.3]].forEach(([bx, by, bz, br]) => {
addBall(gC, br, bx, by, bz, '#6E8B6B', 'foliage', 10);
});
// Sepeda sederhana bersandar di dinding kanan
const bikeC = new THREE.Group();
bikeC.position.set(2.85, 0.14, -2.02);
bikeC.rotation.x = -0.18;
bikeC.rotation.y = 0.15;
gC.add(bikeC);
refs.bikeC = bikeC;
const wheelGeo = new THREE.TorusGeometry(0.28, 0.035, 8, 18);
const wheelMat = makeMat('toy', '#2F343A');
const wFront = new THREE.Mesh(wheelGeo, wheelMat);
wFront.position.set(0.42, 0.28, 0);
const wBack = new THREE.Mesh(wheelGeo, wheelMat);
wBack.position.set(-0.42, 0.28, 0);
bikeC.add(wFront, wBack);
const frameBar1 = addCyl(bikeC, 0.024, 0.024, 0.56, 0, 0.44, 0, '#C85A3B', 'metal', 8);
frameBar1.rotation.z = Math.PI * 0.45;
const frameBar2 = addCyl(bikeC, 0.024, 0.024, 0.48, -0.18, 0.42, 0, '#C85A3B', 'metal', 8);
frameBar2.rotation.z = -0.35;
const forkBar = addCyl(bikeC, 0.024, 0.024, 0.52, 0.34, 0.45, 0, '#C85A3B', 'metal', 8);
forkBar.rotation.z = 0.28;
addBox(bikeC, 0.18, 0.05, 0.12, -0.24, 0.66, 0, '#4A3628', 'leather', 0.02);
addBox(bikeC, 0.06, 0.04, 0.28, 0.28, 0.72, 0, '#3B4048', 'metal', 0.01);
// Burung kecil di atas atap toko kiri
const birdC = new THREE.Group();
birdC.position.set(-3.6, 3.66, -2.3);
gC.add(birdC);
addBall(birdC, 0.09, 0, 0.08, 0, '#E9B44C', 'toy', 10);
addBall(birdC, 0.065, 0.06, 0.14, 0.02, '#F4F1EA', 'toy', 8);
refs.birdC = birdC;
}
// ==================== SET D: TERAS SENJA ====================
{
// Lantai teras batu #C9A87C + 2 undakan batu lebar di belakang + dinding rendah batu
addBox(gD, 14, 0.22, 10, 0, -0.11, 0, '#C9A87C', 'wall', 0.03);
addBox(gD, 14, 0.22, 2.8, 0, 0.11, -3.4, '#BC9A6E', 'wall', 0.03);
addBox(gD, 14, 0.24, 1.6, 0, 0.34, -4.1, '#AE8B5F', 'wall', 0.03);
// Dinding rendah batu pembatas teras
addBox(gD, 13.6, 0.55, 0.36, 0, 0.73, -4.65, '#9A7B56', 'wall', 0.04);
for (let px = -6.0; px <= 6.0; px += 3.0) {
addBox(gD, 0.52, 0.72, 0.52, px, 0.82, -4.65, '#8C6E4B', 'wall', 0.04);
}
// Latar bukit 2 bola pipih besar teal gelap z=-5 & matahari bola emas rendah refs.sunD
const hill1 = addBall(gD, 4.4, -3.2, -0.4, -5.6, '#234B4E', 'toy', 18);
hill1.scale.set(1.5, 0.62, 0.55);
const hill2 = addBall(gD, 4.0, 2.8, -0.5, -5.9, '#1C3F43', 'toy', 18);
hill2.scale.set(1.6, 0.56, 0.55);
const sunD = new THREE.Mesh(
new THREE.SphereGeometry(1.15, 20, 20),
new THREE.MeshStandardMaterial({ color: '#F5B841', emissive: '#E99B2C', emissiveIntensity: 0.75, roughness: 0.4 })
);
sunD.position.set(3.8, 2.6, -5.5);
gD.add(sunD);
refs.sunD = sunD;
// Pohon besar kiri (-3.4, 0, -1.6) tajuk sage-emas
const bigTreeD = new THREE.Group();
bigTreeD.position.set(-3.4, 0, -1.6);
gD.add(bigTreeD);
addCyl(bigTreeD, 0.22, 0.32, 2.6, 0, 1.3, 0, '#7B523B', 'wood', 12);
addBall(bigTreeD, 1.35, 0, 3.1, 0, '#8FA88B', 'foliage', 14);
addBall(bigTreeD, 1.05, -0.85, 2.8, 0.35, '#C4A85B', 'foliage', 12);
addBall(bigTreeD, 1.0, 0.85, 2.85, -0.25, '#9FB27A', 'foliage', 12);
// Lampu gantung hangat 3 bola emisif refs.lanternsD
refs.lanternsD = [];
const lanternCoords = [
[-2.5, 3.3, -1.2],
[-1.4, 3.1, -0.5],
[0.2, 3.35, -1.5]
];
lanternCoords.forEach(([lx, ly, lz]) => {
const lGrp = new THREE.Group();
lGrp.position.set(lx, ly, lz);
gD.add(lGrp);
addCyl(lGrp, 0.015, 0.015, 0.65, 0, 0.32, 0, '#4A3828', 'metal', 6);
const bulb = new THREE.Mesh(
new THREE.SphereGeometry(0.16, 14, 14),
new THREE.MeshStandardMaterial({ color: '#FFE39F', emissive: '#F5A623', emissiveIntensity: 0.9, roughness: 0.3 })
);
lGrp.add(bulb);
refs.lanternsD.push(lGrp);
});
// Meja barter kecil (1.9, 0, -0.9) dengan roti + telur + kelapa berlabel
const tableD = new THREE.Group();
tableD.position.set(1.9, 0, -0.9);
gD.add(tableD);
addBox(tableD, 1.65, 0.11, 0.95, 0, 0.84, 0, '#9C6B4E', 'wood', 0.03);
[[-0.68, -0.36], [0.68, -0.36], [-0.68, 0.36], [0.68, 0.36]].forEach(([lx, lz]) => {
addBox(tableD, 0.1, 0.84, 0.1, lx, 0.42, lz, '#7B523B', 'wood', 0.02);
});
// Telur & kelapa berlabel di meja D
const dEggGrp = new THREE.Group();
dEggGrp.position.set(0.08, 0.9, -0.05);
tableD.add(dEggGrp);
addCyl(dEggGrp, 0.2, 0.14, 0.12, 0, 0.06, 0, '#B5895A', 'wood', 10);
addBall(dEggGrp, 0.065, -0.05, 0.13, 0, '#F4F1EA', 'toy', 8);
addBall(dEggGrp, 0.065, 0.05, 0.13, 0.02, '#F4F1EA', 'toy', 8);
const dpEgg = makeLabelPlate('TELUR', { w: 0.44, h: 0.19, bg: '#F4F1EA', ink: '#3B2F2F' });
dpEgg.position.set(0, 0.1, 0.28);
dpEgg.rotation.x = -0.35;
dEggGrp.add(dpEgg);
const dCocoGrp = new THREE.Group();
dCocoGrp.position.set(0.55, 0.9, 0.05);
tableD.add(dCocoGrp);
addBall(dCocoGrp, 0.11, 0, 0.1, 0, '#6E4730', 'wood', 10);
const dpCoco = makeLabelPlate('KELAPA', { w: 0.48, h: 0.19, bg: '#F4F1EA', ink: '#3B2F2F' });
dpCoco.position.set(0, 0.1, 0.26);
dpCoco.rotation.x = -0.35;
dCocoGrp.add(dpCoco);
const dpBread = makeLabelPlate('ROTI', { w: 0.42, h: 0.19, bg: '#F4F1EA', ink: '#3B2F2F' });
dpBread.position.set(-0.35, 0.98, 0.34);
dpBread.rotation.x = -0.35;
tableD.add(dpBread);
// Roti hero penutup refs.heroLoafD (anak langsung gD di (1.55, 0.95, -0.55))
const heroLoafD = makeBreadLoaf(gD, 1.55, 0.95, -0.55, 0.85, 0.2);
refs.heroLoafD = heroLoafD;
// Kalender godaan refs.calendarD di (2.3, 0, 0.9) rotY -0.3
const calendarD = new THREE.Group();
calendarD.position.set(2.3, 0, 0.9);
calendarD.rotation.y = -0.3;
gD.add(calendarD);
refs.calendarD = calendarD;
addCyl(calendarD, 0.05, 0.07, 1.35, 0, 0.675, -0.05, '#7B523B', 'wood', 10);
addBox(calendarD, 0.56, 0.08, 0.56, 0, 0.04, 0, '#8A5D42', 'wood', 0.03);
addBox(calendarD, 0.9, 1.15, 0.08, 0, 1.58, 0, '#F4F1EA', 'paper', 0.03);
addBox(calendarD, 0.9, 0.22, 0.09, 0, 2.04, 0.005, '#C85A3B', 'toy', 0.02);
const calPlate = makeLabelPlate('30 HARI', { w: 0.78, h: 0.26, bg: '#C85A3B', ink: '#F4F1EA' });
calPlate.position.set(0, 2.04, 0.06);
calendarD.add(calPlate);
// Grid titik kecil 6x5 = 30 hari
for (let row = 0; row < 5; row++) {
for (let col = 0; col < 6; col++) {
addBall(
calendarD,
0.024,
-0.31 + col * 0.124,
1.78 - row * 0.145,
0.05,
row < 2 ? '#17663C' : '#9E9589',
'matte',
6
);
}
}
// Cincin barang mengorbit refs.orbitD di (0, 1.15, 0.6) radius 0.95
const orbitD = new THREE.Group();
orbitD.position.set(0, 1.15, 0.6);
gD.add(orbitD);
refs.orbitD = orbitD;
refs.orbitItemsD = [];
const oBread = makeBreadLoaf(orbitD, 0, 0, 0, 0.58, 0);
const oEgg = addBall(orbitD, 0.11, 0, 0, 0, '#F4F1EA', 'toy', 10);
oEgg.scale.set(0.85, 1.2, 0.85);
const oFish = new THREE.Group();
const oFishBody = addBall(oFish, 0.11, 0, 0, 0, '#7D9BB8', 'toy', 10);
oFishBody.scale.set(1.45, 0.48, 0.72);
addBox(oFish, 0.08, 0.03, 0.11, 0.14, 0, 0, '#5E7C99', 'toy', 0.01);
orbitD.add(oFish);
const oLog = addCyl(orbitD, 0.075, 0.075, 0.3, 0, 0, 0, '#8C5B3E', 'wood', 10);
oLog.rotation.x = Math.PI * 0.5;
const oCoco = addBall(orbitD, 0.115, 0, 0, 0, '#6E4730', 'wood', 10);
const orbitList = [oBread, oEgg, oFish, oLog, oCoco];
orbitList.forEach((item, idx) => {
const ang = (idx / orbitList.length) * Math.PI * 2;
item.position.set(Math.cos(ang) * 0.95, 0, Math.sin(ang) * 0.95);
refs.orbitItemsD.push(item);
});
// 2 NPC hangat di latar (-2.2, 0, -2.0) & (3.0, 0, -2.3)
const npcD1 = makeHero({ shirt: '#8FA88B', blinkSeed: 63 });
npcD1.group.position.set(-2.2, 0, -2.0);
npcD1.group.rotation.y = 0.45;
npcD1.group.add(contactShadow(0.75));
gD.add(npcD1.group);
const npcD2 = makeHero({ shirt: '#4A6583', blinkSeed: 79 });
npcD2.group.position.set(3.0, 0, -2.3);
npcD2.group.rotation.y = -0.55;
npcD2.group.add(contactShadow(0.75));
gD.add(npcD2.group);
refs.npcD = [npcD1, npcD2];
// Hujan uang berhenti di D: hanya 8 lembar melayang pelan refs.moneyRainD
refs.moneyRainD = [];
const rainGeoD = new THREE.PlaneGeometry(0.24, 0.12);
const rainMatD = makeMat('toy', '#7FB069');
for (let i = 0; i < 8; i++) {
const sheet = new THREE.Mesh(rainGeoD, rainMatD);
sheet.position.set((rng() - 0.5) * 7.5, 1.4 + rng() * 2.8, (rng() - 0.5) * 5.0);
sheet.rotation.set(rng() * 1.2, rng() * Math.PI, rng() * 1.2);
sheet.userData = {
baseY: sheet.position.y,
phase: rng() * Math.PI * 2,
speed: 0.4 + rng() * 0.35
};
gD.add(sheet);
refs.moneyRainD.push(sheet);
}
}
for (const _k of ['birdA','birdC']) if (refs[_k] && refs[_k].group) refs[_k] = refs[_k].group;
if (refs.printerB && refs.printerB.group) refs.printerB = refs.printerB.group;
refs.moneyRainA = (refs.moneyRainA || []).map(e => e.mesh || e);
const moneyRainInitA = (refs.moneyRainA || []).map((m, i) => ({
x: m.position.x,
y: m.position.y,
z: m.position.z,
rx: m.rotation.x,
ry: m.rotation.y,
rz: m.rotation.z,
phase: (i * 0.37) % 6
}));
const cartInitA = refs.cartA
? { x: refs.cartA.position.x, y: refs.cartA.position.y, z: refs.cartA.position.z, ry: refs.cartA.rotation.y }
: { x: -1.1, y: 0, z: 1.85, ry: 0.35 };
const shuttersInitY = (refs.shuttersC || []).map(s => s.position.y);
const barterPosInitC = {};
if (refs.barterGoodsC) {
for (const k of ['egg', 'fish', 'log', 'coconut', 'loaf']) {
if (refs.barterGoodsC[k]) {
barterPosInitC[k] = {
x: refs.barterGoodsC[k].position.x,
y: refs.barterGoodsC[k].position.y,
z: refs.barterGoodsC[k].position.z
};
}
}
}
const printerInitY = refs.printerB ? refs.printerB.position.y : 0;
const heroLoafDInit = {
pos: [1.55, 0.95, -0.55],
rot: [0, 0, 0]
};
const ACTIONS = [
[-1.55, () => {
hero.teleport(-1.6, 0, 2.3, 0.35);
hero.setExpression('happy', { duration: 0.45 });
hero.setPose({
upper: { x: 0.10, z: 0 },
shoulderL: { x: -0.85, z: 0.08 },
shoulderR: { x: -0.85, z: -0.08 },
elbowL: { x: -0.25 },
elbowR: { x: -0.25 }
});
}],
[4.60, () => {
hero.walkTo({ x: 0.35, z: -0.05 }, { speed: 1.35 });
}],
[5.00, () => {
hero.setExpression('surprised', { duration: 4.5 });
}],
[9.70, () => {
hero.faceTo({ x: 1.7, z: -3 });
hero.setPose({
upper: { x: 0, z: 0 },
shoulderL: { x: 0, z: 0.7 },
shoulderR: { x: 0, z: -0.7 },
elbowL: { x: -0.4 },
elbowR: { x: -0.4 }
});
}],
[10.25, () => {
hero.setExpression('worried', { duration: 5.5 });
hero.hop(0.18);
hero.setPose({
shoulderR: { x: -2.2, z: -0.15 },
shoulderL: { x: 0, z: 0.15 },
elbowR: { x: -0.2 },
elbowL: { x: 0 }
});
}],
[13.40, () => {
hero.walkTo({ x: -0.7, z: 1.25 }, { speed: 1.5 });
hero.setPose({
upper: { x: 0, z: 0 },
head: { x: 0, z: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
elbowL: { x: 0 },
elbowR: { x: 0 }
});
}],
[15.85, () => {
hero.teleport(118.8, 0, 1.9, Math.PI);
hero.setExpression('surprised', { duration: 5.0 });
hero.setPose({
head: { x: -0.32, z: 0 },
upper: { x: -0.03, z: 0 }
});
}],
[18.50, () => {
hero.walkTo({ x: 120.7, z: 0.7 }, { speed: 0.8 });
}],
[21.00, () => {
hero.setPose({
shoulderR: { x: -2.5, z: -0.1 },
elbowR: { x: -0.15 }
});
}],
[23.75, () => {
hero.setExpression('surprised', { duration: 4.5 });
hero.setPose({
shoulderL: { x: -2.4, z: 0.4 },
shoulderR: { x: -2.4, z: -0.4 },
head: { x: -0.3, z: 0 },
elbowL: { x: -0.2 },
elbowR: { x: -0.2 }
});
}],
[27.50, () => {
hero.setPose({
upper: { x: 0, z: 0 },
head: { x: 0, z: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
elbowL: { x: 0 },
elbowR: { x: 0 }
});
hero.faceTo({ x: 120, z: 6 });
}],
[28.95, () => {
hero.teleport(241.9, 0, 2.0, -0.4);
hero.setExpression('worried', { duration: 5.8 });
}],
[30.20, () => {
hero.walkTo({ x: 239.7, z: 1.7 }, { speed: 1.0 });
}],
[34.90, () => {
hero.setExpression('happy', { duration: 10.0 });
hero.setPose({
shoulderR: { x: -1.1, z: -0.1 },
elbowR: { x: -0.3 },
shoulderL: { x: 0, z: 0 },
elbowL: { x: 0 }
});
}],
[37.50, () => {
hero.setPose({
shoulderL: { x: -1.1, z: 0.1 },
elbowL: { x: -0.3 },
shoulderR: { x: 0, z: 0 },
elbowR: { x: 0 }
});
}],
[40.20, () => {
hero.walkTo({ x: 240.7, z: 0.9 }, { speed: 1.1 });
hero.setPose({
shoulderL: { x: -0.3, z: 0.85 },
shoulderR: { x: -0.3, z: -0.85 },
elbowL: { x: -0.25 },
elbowR: { x: -0.25 }
});
}],
[44.95, () => {
hero.teleport(359.2, 0, 1.5, 0.5);
hero.setExpression('happy', { duration: 12.0 });
hero.setPose({
upper: { x: 0, z: 0 },
head: { x: 0, z: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
elbowL: { x: 0 },
elbowR: { x: 0 }
});
}],
[46.20, () => {
hero.walkTo({ x: 361.05, z: 0.05 }, { speed: 1.2 });
}],
[48.10, () => {
if (refs.heroLoafD) {
hero.pickUp(refs.heroLoafD, 1);
}
}],
[48.90, () => {
hero.walkTo({ x: 360, z: 0.75 }, { speed: 0.9 });
}],
[50.60, () => {
hero.faceTo({ x: 360, z: 8 });
}],
[51.15, () => {
hero.setPose({
shoulderR: { x: -2.6, z: -0.5 },
elbowR: { x: -0.4 },
head: { x: -0.08, z: 0 }
});
}],
[53.60, () => {
hero.hop(0.14);
}],
[55.40, () => {
hero.setPose({
shoulderR: { x: -1.6, z: -0.3 },
elbowR: { x: -0.2 },
head: { x: 0, z: 0 }
});
}],
[56.60, () => {
hero.setPose({
upper: { x: 0, z: 0 },
head: { x: 0, z: 0 },
shoulderL: { x: 0, z: 0 },
shoulderR: { x: 0, z: 0 },
elbowL: { x: 0 },
elbowR: { x: 0 }
});
}]
];
const SIM_STEP = 1 / 30;
let simT = -1.6;
let firedIdx = 0;
function resetSim() {
if (hero && hero.group && hero.group.parent) {
hero.group.parent.remove(hero.group);
}
if (refs.heroLoafD) {
if (refs.heroLoafD.parent !== gD) {
gD.add(refs.heroLoafD);
}
refs.heroLoafD.position.set(heroLoafDInit.pos[0], heroLoafDInit.pos[1], heroLoafDInit.pos[2]);
refs.heroLoafD.rotation.set(heroLoafDInit.rot[0], heroLoafDInit.rot[1], heroLoafDInit.rot[2]);
}
spawnHero();
simT = -1.6;
firedIdx = 0;
}
function advanceSim(targetT) {
if (targetT < simT - 1e-6) {
resetSim();
}
while (simT < targetT - 1e-6) {
const nextT = Math.min(targetT, simT + SIM_STEP);
while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= nextT + 1e-6) {
ACTIONS[firedIdx][1]();
firedIdx++;
}
hero.update(nextT);
simT = nextT;
}
if (firedIdx === 0 && ACTIONS.length > 0 && ACTIONS[0][0] <= simT + 1e-6) {
ACTIONS[0][1]();
firedIdx = 1;
}
if (typeof window !== 'undefined') {
window.__heroPhysics = hero.physicsState();
}
}
const CARD_IDS = [
'card-series',
'card-hook',
'card-gerobak',
'card-harga',
'card-zimbabwe',
'card-triliun',
'card-tutup',
'card-barter',
'card-kaya',
'card-tanya',
'card-tease'
];
const cardEls = {};
if (typeof document !== 'undefined') {
for (const id of CARD_IDS) {
cardEls[id] = document.getElementById(id);
}
}
function setCard(id, t0, t1, t) {
const el = cardEls[id];
if (!el) return;
if (id === 'card-series' && t >= 51.12) {
el.style.opacity = '0';
el.style.pointerEvents = 'none';
return;
}
if (t < t0 || t > t1) {
el.style.opacity = '0';
el.style.transform = 'scale(0.92)';
return;
}
const fadeIn = clamp((t - t0) / 0.18, 0, 1);
const fadeOut = clamp((t1 - t) / 0.15, 0, 1);
const alpha = Math.min(fadeIn, fadeOut);
const scale = lerp(0.92, 1.0, easeIO(fadeIn));
el.style.opacity = alpha.toFixed(3);
el.style.transform = `scale(${scale.toFixed(4)})`;
}
const CAM_SEGS = [
{ t0: 0.00, t1: 2.40, p0: [-3.4, 1.9, 6.4], p1: [-2.7, 1.7, 5.6], g0: [-0.7, 1.0, 0.4], g1: [-0.5, 1.0, 0.2], f0: 42, f1: 42 },
{ t0: 2.40, t1: 4.98, p0: [-2.7, 1.7, 5.6], p1: [-1.2, 1.6, 5.2], g0: [-0.5, 1.0, 0.2], g1: [0.2, 1.0, -0.4], f0: 42, f1: 42 },
{ t0: 4.98, t1: 7.40, p0: [-1.2, 1.6, 5.2], p1: [0.6, 1.55, 4.6], g0: [0.2, 1.0, -0.4], g1: [1.0, 1.05, -1.0], f0: 42, f1: 42 },
{ t0: 7.40, t1: 10.23, p0: [0.6, 1.55, 4.6], p1: [2.6, 1.7, 3.6], g0: [1.0, 1.05, -1.0], g1: [1.55, 1.1, -1.5], f0: 42, f1: 42 },
{ t0: 10.23, t1: 12.60, p0: [2.6, 1.7, 3.6], p1: [0.4, 2.0, 5.4], g0: [1.55, 1.1, -1.5], g1: [0.4, 1.15, -0.6], f0: 42, f1: 44 },
{ t0: 12.60, t1: 15.63, p0: [0.4, 2.0, 5.4], p1: [-1.6, 2.4, 4.8], g0: [0.4, 1.15, -0.6], g1: [0.9, 1.3, -1.2], f0: 44, f1: 42 },
{ t0: 15.63, t1: 16.60, p0: [-1.6, 2.4, 4.8], p1: [117.2, 3.2, 6.8], g0: [0.9, 1.3, -1.2], g1: [120, 1.7, -1.6], f0: 42, f1: 46 },
{ t0: 16.60, t1: 19.20, p0: [117.2, 3.2, 6.8], p1: [118.6, 2.2, 5.6], g0: [120, 1.7, -1.6], g1: [120.2, 1.5, -1.8], f0: 46, f1: 42 },
{ t0: 19.20, t1: 21.80, p0: [118.6, 2.2, 5.6], p1: [121.8, 1.9, 4.8], g0: [120.2, 1.5, -1.8], g1: [120.5, 1.4, -2.0], f0: 42, f1: 42 },
{ t0: 21.80, t1: 23.73, p0: [121.8, 1.9, 4.8], p1: [120.2, 1.8, 5.4], g0: [120.5, 1.4, -2.0], g1: [120.3, 1.6, -1.4], f0: 42, f1: 42 },
{ t0: 23.73, t1: 26.20, p0: [120.2, 1.8, 5.4], p1: [118.4, 2.3, 5.0], g0: [120.3, 1.6, -1.4], g1: [120, 2.0, -1.8], f0: 42, f1: 44 },
{ t0: 26.20, t1: 28.82, p0: [118.4, 2.3, 5.0], p1: [120.6, 1.7, 4.4], g0: [120, 2.0, -1.8], g1: [120.2, 1.2, -0.6], f0: 44, f1: 42 },
{ t0: 28.82, t1: 29.26, p0: [120.6, 1.7, 4.4], p1: [182.0, 2.6, 7.2], g0: [120.2, 1.2, -0.6], g1: [180.0, 1.4, -1.0], f0: 42, f1: 58 },
{ t0: 29.26, t1: 29.70, p0: [182.0, 2.6, 7.2], p1: [243.4, 2.1, 6.2], g0: [180.0, 1.4, -1.0], g1: [240, 1.3, -1.4], f0: 58, f1: 42 },
{ t0: 29.70, t1: 32.20, p0: [243.4, 2.1, 6.2], p1: [242.2, 1.8, 5.4], g0: [240, 1.3, -1.4], g1: [240.2, 1.15, -1.2], f0: 42, f1: 42 },
{ t0: 32.20, t1: 34.90, p0: [242.2, 1.8, 5.4], p1: [240.4, 1.65, 5.0], g0: [240.2, 1.15, -1.2], g1: [239.6, 1.05, 0.2], f0: 42, f1: 42 },
{ t0: 34.90, t1: 37.40, p0: [240.4, 1.65, 5.0], p1: [238.2, 1.7, 4.6], g0: [239.6, 1.05, 0.2], g1: [238.7, 1.05, 0.5], f0: 42, f1: 42 },
{ t0: 37.40, t1: 40.18, p0: [238.2, 1.7, 4.6], p1: [239.8, 1.8, 5.2], g0: [238.7, 1.05, 0.5], g1: [240.2, 1.1, 0.4], f0: 42, f1: 42 },
{ t0: 40.18, t1: 42.80, p0: [239.8, 1.8, 5.2], p1: [241.8, 2.0, 5.6], g0: [240.2, 1.1, 0.4], g1: [240.5, 1.15, -0.4], f0: 42, f1: 43 },
{ t0: 42.80, t1: 45.44, p0: [241.8, 2.0, 5.6], p1: [240.6, 1.9, 5.0], g0: [240.5, 1.15, -0.4], g1: [240.6, 1.1, 0.2], f0: 43, f1: 42 },
{ t0: 45.44, t1: 46.30, p0: [240.6, 1.9, 5.0], p1: [357.6, 2.2, 6.0], g0: [240.6, 1.1, 0.2], g1: [360, 1.25, 0.2], f0: 42, f1: 45 },
{ t0: 46.30, t1: 48.60, p0: [357.6, 2.2, 6.0], p1: [358.8, 1.8, 5.2], g0: [360, 1.25, 0.2], g1: [360.6, 1.1, -0.2], f0: 45, f1: 42 },
{ t0: 48.60, t1: 51.12, p0: [358.8, 1.8, 5.2], p1: [360.2, 1.75, 4.9], g0: [360.6, 1.1, -0.2], g1: [360, 1.1, 0.4], f0: 42, f1: 42 },
{ t0: 51.12, t1: 54.00, p0: [360.2, 1.75, 4.9], p1: [361.9, 1.9, 5.3], g0: [360, 1.1, 0.4], g1: [360.7, 1.2, 0.3], f0: 42, f1: 42 },
{ t0: 54.00, t1: 57.07, p0: [361.9, 1.9, 5.3], p1: [360.4, 1.85, 5.0], g0: [360.7, 1.2, 0.3], g1: [360, 1.15, 0.45], f0: 42, f1: 42 }
];
if (refs.shopkeeperC) {
refs.shopkeeperC.group.position.set(1.35, 0, -1.55);
refs.shopkeeperC.group.rotation.y = 0.25;
}
if (refs.sunD) {
refs.sunD.scale.setScalar(0.45);
refs.sunD.position.set(4.6, 3.4, -6.0);
}
if (Array.isArray(refs.orbitItemsD)) {
for (let i = 0; i < refs.orbitItemsD.length; i++) {
if (refs.orbitItemsD[i]) {
refs.orbitItemsD[i].scale.multiplyScalar(0.55);
}
}
}
if (refs.calendarD) {
refs.calendarD.position.set(1.02, 0, -0.35);
refs.calendarD.rotation.y = -0.35;
refs.calendarD.scale.setScalar(1.15);
}
if (Array.isArray(CAM_SEGS)) {
for (let i = 0; i < CAM_SEGS.length; i++) {
const seg = CAM_SEGS[i];
if (!seg) continue;
if (Math.abs(seg.t0 - 34.90) < 1e-3) {
seg.p0 = [239.6, 1.9, 6.4];
seg.p1 = [237.6, 1.95, 5.9];
seg.g0 = [239.7, 1.05, 0.3];
seg.g1 = [239.4, 1.05, 0.5];
} else if (Math.abs(seg.t0 - 37.40) < 1e-3) {
seg.p0 = [237.6, 1.95, 5.9];
seg.p1 = [239.4, 1.9, 6.0];
} else if (Math.abs(seg.t0 - 54.00) < 1e-3) {
seg.p1 = [360.3, 1.7, 4.4];
seg.g1 = [360, 1.05, 0.5];
}
}
}

function updateCamera(t) {
let seg = CAM_SEGS[CAM_SEGS.length - 1];
for (let i = 0; i < CAM_SEGS.length; i++) {
if (t >= CAM_SEGS[i].t0 && t <= CAM_SEGS[i].t1) { seg = CAM_SEGS[i]; break; }
}
const isFirst = seg === CAM_SEGS[0];
const p0 = isFirst ? [-3.9, 2.3, 7.6] : seg.p0;
const p1 = isFirst ? [-3.2, 2.0, 6.8] : seg.p1;
const g0 = isFirst ? [-0.9, 0.95, 0.6] : seg.g0;
const g1 = isFirst ? [-0.7, 0.95, 0.4] : seg.g1;
const u = easeIO(clamp((t - seg.t0) / Math.max(1e-6, seg.t1 - seg.t0), 0, 1));
const px = lerp(p0[0], p1[0], u), py = lerp(p0[1], p1[1], u), pz = lerp(p0[2], p1[2], u);
const gx = lerp(g0[0], g1[0], u), gy = lerp(g0[1], g1[1], u), gz = lerp(g0[2], g1[2], u);
const fov = lerp(seg.f0, seg.f1, u);
window.__focusX = gx; window.__focusZ = gz;
const app = window.__app;
if (!app || !app.camera) return;
app.camera.position.set(px, py, pz);
if (app.controls && app.controls.target) app.controls.target.set(gx, gy, gz);
app.camera.lookAt(gx, gy, gz);
if (Math.abs(app.camera.fov - fov) > 1e-4) { app.camera.fov = fov; app.camera.updateProjectionMatrix(); }
}
function animateProps(t) {
// 1. moneyRainA
if (refs.moneyRainA) {
const rainVisible = t <= 16.5;
const fadeMul = t > 16.07 ? clamp(1 - (t - 16.07) / 0.43, 0, 1) : 1;
for (let i = 0; i < refs.moneyRainA.length; i++) {
const m = refs.moneyRainA[i];
const init = moneyRainInitA[i];
if (!m || !init) continue;
m.visible = rainVisible && fadeMul > 0.01;
if (!m.visible) continue;
const cycle = (t * 0.55 + init.phase) % 6;
m.position.y = 6 - cycle;
m.position.x = init.x + Math.sin(t * 2.0 + i) * 0.15;
m.position.z = init.z + Math.cos(t * 1.7 + i * 0.8) * 0.12;
m.rotation.x = init.rx + t * 0.9 + i * 0.3;
m.rotation.y = init.ry + t * 1.1;
m.rotation.z = init.rz + Math.sin(t * 1.5 + i) * 0.4;
m.scale.setScalar(fadeMul);
}
}
// 2. pricePlatesA
if (refs.pricePlatesA && refs.pricePlatesA.length >= 4) {
let activeIdx = 0;
let boundaryT = 0;
if (t >= 13.8) {
activeIdx = 3;
boundaryT = 13.8;
} else if (t >= 12.0) {
activeIdx = 2;
boundaryT = 12.0;
} else if (t >= 10.23) {
activeIdx = 1;
boundaryT = 10.23;
}
const pop = 1 + 0.25 * Math.exp(-Math.max(0, t - boundaryT) * 6);
for (let i = 0; i < refs.pricePlatesA.length; i++) {
const p = refs.pricePlatesA[i];
if (!p) continue;
p.visible = i === activeIdx;
if (p.visible) {
p.scale.setScalar(pop);
}
}
}
// 3. cartA deterministic push
if (refs.cartA) {
const kCart = ss(4.6, 9.7, t);
refs.cartA.position.set(
lerp(cartInitA.x, 0.9, kCart),
cartInitA.y,
lerp(cartInitA.z, 0.75, kCart)
);
refs.cartA.rotation.y = lerp(cartInitA.ry, 0.65, kCart);
if (refs.cartA.userData && Array.isArray(refs.cartA.userData.wheels)) {
const spin = kCart * 8.5;
for (const w of refs.cartA.userData.wheels) {
if (w) w.rotation.x = spin;
}
}
}
// 4. sellerA & biddersA
if (refs.sellerA && refs.sellerA.parts) {
const shrug = Math.sin(t * 2.2) * 0.14;
if (refs.sellerA.parts.shoulderL) refs.sellerA.parts.shoulderL.rotation.z = 0.45 + shrug;
if (refs.sellerA.parts.shoulderR) refs.sellerA.parts.shoulderR.rotation.z = -0.45 - shrug;
if (refs.sellerA.parts.head) refs.sellerA.parts.head.rotation.z = Math.sin(t * 1.4) * 0.08;
}
if (refs.biddersA) {
const auctionActive = t >= 10.23 && t <= 15.63;
for (let i = 0; i < refs.biddersA.length; i++) {
const b = refs.biddersA[i];
if (!b || !b.group) continue;
if (auctionActive) {
const wave = Math.sin(t * 6.5 + i * 1.9);
b.group.position.y = Math.abs(wave) * 0.08;
if (b.parts && b.parts.shoulderR) {
b.parts.shoulderR.rotation.x = -2.2 + wave * 0.35;
b.parts.shoulderR.rotation.z = -0.15;
}
} else {
b.group.position.y = 0;
if (b.parts && b.parts.shoulderR) {
b.parts.shoulderR.rotation.x = 0;
b.parts.shoulderR.rotation.z = 0;
}
}
}
}
// 5. Set B: bigBill, boardPlates, printerB, cashierB
if (refs.bigBill) {
refs.bigBill.position.y = 2.6 + Math.sin(t * 0.9) * 0.12;
refs.bigBill.rotation.z = Math.sin(t * 0.7) * 0.06;
const billScale = lerp(0.85, 1.15, ss(23.73, 25.0, t));
refs.bigBill.scale.setScalar(billScale);
}
if (refs.boardPlates && refs.boardPlates.length > 0) {
const step = Math.floor(Math.max(0, t - 16.0) * 1.6) % refs.boardPlates.length;
for (let i = 0; i < refs.boardPlates.length; i++) {
const bp = refs.boardPlates[i];
if (!bp) continue;
const pulse = i === step ? 1.08 + 0.04 * Math.sin(t * 8) : 1.0;
bp.scale.setScalar(pulse);
}
}
if (refs.printerB) {
const printing = t >= 23.73 && t <= 28.82;
refs.printerB.position.y = printerInitY + (printing ? Math.sin(t * 48) * 0.01 : 0);
}
if (refs.cashierB && refs.cashierB.parts) {
if (refs.cashierB.parts.head) {
refs.cashierB.parts.head.rotation.y = Math.sin(t * 1.2) * 0.18;
}
if (refs.cashierB.parts.shoulderR) {
refs.cashierB.parts.shoulderR.rotation.x = -0.4 + Math.sin(t * 2.5) * 0.12;
}
}
// 6. Set C: shuttersC, barterGoodsC, barterNpcC, shopkeeperC
if (refs.shuttersC) {
const dropK = ss(29.26, 30.3, t);
for (let i = 0; i < refs.shuttersC.length; i++) {
const sh = refs.shuttersC[i];
if (!sh) continue;
const baseY = shuttersInitY[i] !== undefined ? shuttersInitY[i] : 0;
sh.position.y = baseY + lerp(0.9, 0, dropK);
}
}
if (refs.barterGoodsC) {
const g = refs.barterGoodsC;
if (g.egg && g.fish && barterPosInitC.egg && barterPosInitC.fish) {
const k1 = easeIO(clamp((t - 35.4) / 1.2, 0, 1));
const arc1 = Math.sin(Math.PI * k1) * 0.35;
g.egg.position.set(
lerp(barterPosInitC.egg.x, barterPosInitC.fish.x, k1),
lerp(barterPosInitC.egg.y, barterPosInitC.fish.y, k1) + arc1,
lerp(barterPosInitC.egg.z, barterPosInitC.fish.z, k1)
);
g.fish.position.set(
lerp(barterPosInitC.fish.x, barterPosInitC.egg.x, k1),
lerp(barterPosInitC.fish.y, barterPosInitC.egg.y, k1) + arc1 * 0.85,
lerp(barterPosInitC.fish.z, barterPosInitC.egg.z, k1)
);
}
if (g.log && g.coconut && barterPosInitC.log && barterPosInitC.coconut) {
const k2 = easeIO(clamp((t - 37.2) / 1.2, 0, 1));
const arc2 = Math.sin(Math.PI * k2) * 0.35;
g.log.position.set(
lerp(barterPosInitC.log.x, barterPosInitC.coconut.x, k2),
lerp(barterPosInitC.log.y, barterPosInitC.coconut.y, k2) + arc2,
lerp(barterPosInitC.log.z, barterPosInitC.coconut.z, k2)
);
g.coconut.position.set(
lerp(barterPosInitC.coconut.x, barterPosInitC.log.x, k2),
lerp(barterPosInitC.coconut.y, barterPosInitC.log.y, k2) + arc2 * 0.85,
lerp(barterPosInitC.coconut.z, barterPosInitC.log.z, k2)
);
}
}
if (refs.barterNpcC) {
for (let i = 0; i < refs.barterNpcC.length; i++) {
const npc = refs.barterNpcC[i];
if (!npc || !npc.parts) continue;
const swing = Math.sin(t * 2.8 + i * Math.PI) * 0.25;
if (npc.parts.shoulderR) npc.parts.shoulderR.rotation.x = -0.95 + swing;
if (npc.parts.shoulderL) npc.parts.shoulderL.rotation.x = -0.55 - swing * 0.6;
}
}
if (refs.shopkeeperC && refs.shopkeeperC.parts) {
if (refs.shopkeeperC.parts.head) {
refs.shopkeeperC.parts.head.rotation.x = 0.28 + Math.sin(t * 1.1) * 0.04;
}
if (refs.shopkeeperC.parts.upper) {
refs.shopkeeperC.parts.upper.rotation.x = 0.12;
}
}
// 7. Set D: orbitD, orbitItemsD, lanternsD, calendarD, moneyRainD, npcD, birds
if (refs.orbitD) {
refs.orbitD.rotation.y = t * 0.5;
}
if (refs.orbitItemsD) {
for (let i = 0; i < refs.orbitItemsD.length; i++) {
const item = refs.orbitItemsD[i];
if (!item) continue;
item.position.y = Math.sin(t * 2.1 + i * 1.25) * 0.14;
item.rotation.y = t * 0.9 + i;
}
}
if (refs.lanternsD) {
for (let i = 0; i < refs.lanternsD.length; i++) {
const l = refs.lanternsD[i];
if (!l) continue;
const pulse = 1.0 + Math.sin(t * 3.0 + i * 1.1) * 0.06;
l.scale.setScalar(pulse);
}
}
if (refs.calendarD) {
refs.calendarD.rotation.z = Math.sin(t * 1.3) * 0.03;
const calPop = lerp(0.85, 1.05, ss(51.12, 51.6, t));
refs.calendarD.scale.setScalar(calPop);
}
if (refs.moneyRainD) {
for (let i = 0; i < refs.moneyRainD.length; i++) {
const m = refs.moneyRainD[i];
if (!m) continue;
m.position.y += Math.sin(t * 1.4 + i) * 0.002;
m.rotation.z = Math.sin(t * 1.1 + i * 0.7) * 0.25;
m.rotation.y = t * 0.4 + i;
}
}
if (refs.npcD) {
for (let i = 0; i < refs.npcD.length; i++) {
const npc = refs.npcD[i];
if (!npc || !npc.parts) continue;
if (npc.parts.head) npc.parts.head.rotation.y = Math.sin(t * 1.3 + i) * 0.15;
if (npc.parts.shoulderL) npc.parts.shoulderL.rotation.z = 0.1 + Math.sin(t * 1.8 + i) * 0.06;
}
}
if (refs.birdA) {
refs.birdA.position.x = -6 + ((t * 0.7) % 12);
refs.birdA.position.y = 3.4 + Math.sin(t * 2.6) * 0.18;
}
if (refs.birdC) {
refs.birdC.position.x = -6 + (((t + 3.2) * 0.7) % 12);
refs.birdC.position.y = 3.6 + Math.sin(t * 2.4 + 1.1) * 0.18;
}
}
function updateAllNpcs(t) {
const allNpcs = [
refs.sellerA,
...(refs.biddersA || []),
refs.cashierB,
...(refs.barterNpcC || []),
refs.shopkeeperC,
...(refs.npcD || [])
];
for (let i = 0; i < allNpcs.length; i++) {
const npc = allNpcs[i];
if (npc && typeof npc.update === 'function') {
npc.update(t);
}
}
}
function updateCards(t) {
setCard('card-series', 0.00, 51.12, t);
setCard('card-hook', 0.00, 4.98, t);
setCard('card-gerobak', 4.98, 10.23, t);
setCard('card-harga', 10.23, 16.07, t);
setCard('card-zimbabwe', 16.07, 23.73, t);
setCard('card-triliun', 23.73, 29.26, t);
setCard('card-tutup', 29.26, 34.90, t);
setCard('card-barter', 34.90, 40.18, t);
setCard('card-kaya', 40.18, 45.44, t);
setCard('card-tanya', 45.44, 51.12, t);
setCard('card-tease', 51.12, 57.07, t);
}
function applyFrame(rawT) {
const t = clamp(rawT, 0, TOTAL);
advanceSim(t);
animateProps(t);
updateAllNpcs(t);
updateCards(t);
updateCamera(t);
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let firstNowMs = null;
function update(now) {
const ms = typeof now === 'number' ? now : (typeof performance !== 'undefined' ? performance.now() : Date.now());
if (firstNowMs === null) {
firstNowMs = ms;
}
const elapsed = Math.max(0, (ms - firstNowMs) * 0.001);
applyFrame(elapsed % TOTAL);
}
if (typeof window !== 'undefined') {
window.__physicsReport = {
moneyRainTerminal: 0.55,
orbitOmega: 0.5,
priceSteps: [10000, 1000000, 100000000, 550000000],
heroLoafMassKg: 1,
shutterDropSeconds: 1.04
};
}
return { group, recordFrame, update };
}


