import * as THREE from 'three';
import {
PALETTE,
makeMat,
roundedBox,
contactShadow,
makeLabelPlate,
makeHero
} from './kit.js';
export function buildScene() {
const TOTAL = 56.45;
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
const group = new THREE.Group();
const root = group;
const gA = new THREE.Group();
gA.position.set(0, 0, 0);
root.add(gA);
const gB = new THREE.Group();
gB.position.set(120, 0, 0);
root.add(gB);
const gC = new THREE.Group();
gC.position.set(240, 0, 0);
root.add(gC);
const gD = new THREE.Group();
gD.position.set(360, 0, 0);
root.add(gD);
const C = {
mint: 0x7FC8B5,
mintDark: 0x1F7A6D,
sage: 0x8FA88B,
sageDark: 0x3E5C50,
cream: 0xF4F1EA,
gold: 0xE9B44C,
chili: 0xC0392B,
bacteria: 0x7FB069,
wall: PALETTE.wall,
sky: PALETTE.sky,
floorWood: PALETTE.floorWood,
denim: PALETTE.denim,
heroShirt: PALETTE.heroShirt,
skin: PALETTE.skin,
hair: PALETTE.hair,
ink: PALETTE.ink
};
const refs = {};
function clamp(v, a, b) {
return v < a ? a : v > b ? b : v;
}
function lerp(a, b, t) {
return a + (b - a) * t;
}
function ss(a, b, t) {
const x = clamp((t - a) / (b - a), 0, 1);
return x * x * (3 - 2 * x);
}
function easeIO(t) {
const x = clamp(t, 0, 1);
return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}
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
const rng = mulberry32(20261213);
const mat = makeMat;
function addBox(parent, w, h, d, x, y, z, color, kind = 'wood', r = 0.04, opts = {}) {
const rr = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
const mesh = new THREE.Mesh(roundedBox(w, h, d, rr, 3), mat(kind, color, opts));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
function addBall(parent, radius, x, y, z, color, kind = 'toy', seg = 24, opts = {}) {
const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, seg), mat(kind, color, opts));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
function addCyl(parent, rt, rb, h, x, y, z, color, kind = 'metal', seg = 24, opts = {}) {
const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(kind, color, opts));
mesh.position.set(x, y, z);
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
let hero = null;
function spawnHero() {
if (hero && hero.group && hero.group.parent) {
hero.group.parent.remove(hero.group);
}
hero = makeHero({ shirt: PALETTE.heroShirt, blinkSeed: 13 });
const sh = contactShadow(0.72, 0.34);
sh.position.y = 0.008;
hero.group.add(sh);
group.add(hero.group);
refs.hero = hero;
return hero;
}
spawnHero();
// =========================================================================
// SET A: DAPUR PAGI (x = 0)
// =========================================================================
{
// 1. Lantai kayu 14x10 + garis papan
addBox(gA, 14, 0.2, 10, 0, -0.1, 0.8, C.floorWood, 'floor', 0.02);
for (let i = -6; i <= 6; i++) {
const seam = addBox(gA, 0.022, 0.012, 9.8, i * 0.95, 0.004, 0.8, 0x7A4F36, 'wood', 0.005);
seam.castShadow = false;
}
for (let j = -3; j <= 4; j++) {
const cross = addBox(gA, 13.8, 0.008, 0.018, 0, 0.003, j * 1.2 + 0.3, 0x85583D, 'wood', 0.004);
cross.castShadow = false;
}
// 2. Dinding belakang krem z=-3.2 tinggi 5 + dinding samping halus + baseboard
addBox(gA, 14, 5.0, 0.24, 0, 2.5, -3.2, C.cream, 'wall', 0.03);
addBox(gA, 0.24, 5.0, 10.0, -6.9, 2.5, 1.6, 0xEDE7DA, 'wall', 0.03);
addBox(gA, 14, 0.16, 0.08, 0, 0.08, -3.06, 0xDFD6C5, 'wood', 0.02);
// 3. Jendela kanan + backdrop langit pagi + matahari
const winGroup = new THREE.Group();
winGroup.position.set(3.55, 2.45, -3.05);
gA.add(winGroup);
addBox(winGroup, 2.2, 1.75, 0.05, 0, 0, -0.04, 0xCBE2F0, 'wall', 0.02, { emissive: 0xB8D8EC, emissiveIntensity: 0.35 });
const winSun = addBall(winGroup, 0.28, 0.45, 0.32, -0.01, 0xFFD166, 'toy', 24, { emissive: 0xFFC44D, emissiveIntensity: 0.65 });
winSun.castShadow = false;
addBall(winGroup, 0.22, -0.42, 0.22, -0.01, 0xFFFFFF, 'wall', 20);
addBall(winGroup, 0.17, -0.22, 0.2, -0.01, 0xFFFFFF, 'wall', 20);
// Bingkai jendela
addBox(winGroup, 2.38, 0.12, 0.14, 0, 0.9, 0.04, 0xF7F4EE, 'wood', 0.02);
addBox(winGroup, 2.46, 0.14, 0.2, 0, -0.9, 0.07, 0xF7F4EE, 'wood', 0.025);
addBox(winGroup, 0.12, 1.82, 0.14, -1.13, 0, 0.04, 0xF7F4EE, 'wood', 0.02);
addBox(winGroup, 0.12, 1.82, 0.14, 1.13, 0, 0.04, 0xF7F4EE, 'wood', 0.02);
addBox(winGroup, 0.07, 1.75, 0.1, 0, 0, 0.04, 0xF7F4EE, 'wood', 0.015);
addBox(winGroup, 2.2, 0.07, 0.1, 0, 0.05, 0.04, 0xF7F4EE, 'wood', 0.015);
// Kaca transparan tipis
const winGlass = new THREE.Mesh(roundedBox(2.14, 1.68, 0.02, 0.005, 2), mat('glass', 0xE6F4FA, { opacity: 0.22, transparent: true }));
winGlass.position.set(0, 0, 0.02);
winGroup.add(winGlass);
// 4. Kabinet sage kiri (bawah + atas) & kanan (bawah + atas)
// Kiri bawah
addBox(gA, 2.6, 0.92, 0.82, -2.25, 0.46, -2.55, C.sage, 'wood', 0.04);
addBox(gA, 2.72, 0.09, 0.9, -2.25, 0.96, -2.53, C.cream, 'wall', 0.03);
for (let k = 0; k < 3; k++) {
const dx = -3.05 + k * 0.8;
addBox(gA, 0.72, 0.72, 0.04, dx, 0.48, -2.13, 0x7E997A, 'wood', 0.02);
addCyl(gA, 0.02, 0.02, 0.14, dx + 0.24, 0.56, -2.09, C.gold, 'metal', 20);
}
// Kiri atas
addBox(gA, 2.4, 0.95, 0.46, -2.3, 2.55, -2.85, C.sage, 'wood', 0.04);
for (let k = 0; k < 3; k++) {
const dx = -3.02 + k * 0.72;
addBox(gA, 0.66, 0.82, 0.04, dx, 2.55, -2.61, 0x7E997A, 'wood', 0.02);
addCyl(gA, 0.018, 0.018, 0.12, dx + 0.22, 2.32, -2.57, C.gold, 'metal', 20);
}
// Kanan bawah
addBox(gA, 2.7, 0.92, 0.82, 3.45, 0.46, -2.55, C.sage, 'wood', 0.04);
addBox(gA, 2.82, 0.09, 0.9, 3.45, 0.96, -2.53, C.cream, 'wall', 0.03);
for (let k = 0; k < 3; k++) {
const dx = 2.62 + k * 0.82;
addBox(gA, 0.74, 0.72, 0.04, dx, 0.48, -2.13, 0x7E997A, 'wood', 0.02);
addCyl(gA, 0.02, 0.02, 0.14, dx - 0.24, 0.56, -2.09, C.gold, 'metal', 20);
}
// Kanan atas (kecil sebelah kanan jendela)
addBox(gA, 1.15, 0.95, 0.46, 5.45, 2.55, -2.85, C.sage, 'wood', 0.04);
addBox(gA, 0.98, 0.82, 0.04, 5.45, 2.55, -2.61, 0x7E997A, 'wood', 0.02);
addCyl(gA, 0.018, 0.018, 0.12, 5.15, 2.32, -2.57, C.gold, 'metal', 20);
// 5. KULKAS MINT RAKSASA tengah (0.55, 0, -1.9) badan 1.7x3.1x0.95
const fridgeA = new THREE.Group();
fridgeA.position.set(0.55, 0, -1.9);
gA.add(fridgeA);
refs.fridgeA = fridgeA;
const fW = 1.7, fH = 3.1, fD = 0.95;
// Kaki kulkas
addCyl(fridgeA, 0.07, 0.08, 0.1, -0.68, 0.05, 0.34, 0x4A5359, 'metal', 20);
addCyl(fridgeA, 0.07, 0.08, 0.1, 0.68, 0.05, 0.34, 0x4A5359, 'metal', 20);
addCyl(fridgeA, 0.07, 0.08, 0.1, -0.68, 0.05, -0.34, 0x4A5359, 'metal', 20);
addCyl(fridgeA, 0.07, 0.08, 0.1, 0.68, 0.05, -0.34, 0x4A5359, 'metal', 20);
// Shell luar (belakang, kiri, kanan, atas, bawah) membentuk rongga interior
addBox(fridgeA, fW, fH, 0.14, 0, fH * 0.5 + 0.06, -fD * 0.5 + 0.07, C.mint, 'toy', 0.06);
addBox(fridgeA, 0.14, fH, fD, -fW * 0.5 + 0.07, fH * 0.5 + 0.06, 0, C.mint, 'toy', 0.06);
addBox(fridgeA, 0.14, fH, fD, fW * 0.5 - 0.07, fH * 0.5 + 0.06, 0, C.mint, 'toy', 0.06);
addBox(fridgeA, fW, 0.16, fD, 0, fH + 0.0, 0, C.mint, 'toy', 0.07);
addBox(fridgeA, fW, 0.16, fD, 0, 0.14, 0, C.mint, 'toy', 0.06);
// Interior hangat krem-oranye terang
addBox(fridgeA, fW - 0.24, fH - 0.24, 0.06, 0, fH * 0.5 + 0.06, -fD * 0.5 + 0.16, 0xFFF0D4, 'wall', 0.02, {
emissive: 0xFFB366,
emissiveIntensity: 0.42
});
addBox(fridgeA, 0.04, fH - 0.28, fD - 0.22, -fW * 0.5 + 0.15, fH * 0.5 + 0.06, 0.03, 0xFFE6C2, 'wall', 0.01, {
emissive: 0xFFA95C,
emissiveIntensity: 0.28
});
addBox(fridgeA, 0.04, fH - 0.28, fD - 0.22, fW * 0.5 - 0.15, fH * 0.5 + 0.06, 0.03, 0xFFE6C2, 'wall', 0.01, {
emissive: 0xFFA95C,
emissiveIntensity: 0.28
});
// Lampu interior atas hangat
const lampBulb = addBox(fridgeA, 0.65, 0.06, 0.18, 0, fH - 0.12, -0.05, 0xFFF4D1, 'toy', 0.02, {
emissive: 0xFFB84D,
emissiveIntensity: 0.9
});
lampBulb.castShadow = false;
// 3 Rak dalam kulkas
const shelfYs = [0.95, 1.72, 2.42];
shelfYs.forEach((sy) => {
addBox(fridgeA, fW - 0.3, 0.05, fD - 0.24, 0, sy, 0.02, 0xE8F6F2, 'glass', 0.015, { opacity: 0.72, transparent: true });
addBox(fridgeA, fW - 0.28, 0.04, 0.04, 0, sy, fD * 0.5 - 0.11, C.cream, 'toy', 0.01);
});
// Rak atas (y = 2.42): Es krim lembek miring + botol susu
const iceCreamGroup = new THREE.Group();
iceCreamGroup.position.set(-0.36, 2.45, 0.08);
iceCreamGroup.rotation.z = -0.22;
fridgeA.add(iceCreamGroup);
refs.iceCreamA = iceCreamGroup;
addCyl(iceCreamGroup, 0.15, 0.11, 0.24, 0, 0.12, 0, 0xF5B7B1, 'toy', 24);
addBox(iceCreamGroup, 0.32, 0.04, 0.32, 0, 0.25, 0, 0xE88D87, 'toy', 0.02);
// Scoop lembek meleleh
const scoop1 = addBall(iceCreamGroup, 0.13, 0.03, 0.33, 0.02, 0xFADBD8, 'toy', 24);
scoop1.scale.set(1.25, 0.72, 1.15);
const scoop2 = addBall(iceCreamGroup, 0.09, 0.11, 0.28, 0.08, 0xFFF2CC, 'toy', 22);
scoop2.scale.set(1.3, 0.65, 1.1);
// Lelehan menetes di sisi wadah
addCyl(iceCreamGroup, 0.022, 0.014, 0.16, 0.14, 0.18, 0.04, 0xFADBD8, 'toy', 20);
// Botol susu + plat SUSU di rak atas kanan
for (let m = 0; m < 2; m++) {
const mx = 0.24 + m * 0.26;
addCyl(fridgeA, 0.095, 0.095, 0.34, mx, 2.62, -0.02, 0xFCFBF7, 'glass', 24);
addCyl(fridgeA, 0.045, 0.09, 0.1, mx, 2.84, -0.02, 0xFCFBF7, 'glass', 24);
addCyl(fridgeA, 0.052, 0.052, 0.05, mx, 2.91, -0.02, 0x5B9BD5, 'toy', 20);
addBox(fridgeA, 0.17, 0.11, 0.02, mx, 2.63, 0.085, 0x5B9BD5, 'toy', 0.008);
}
const susuPlate = makeLabelPlate('SUSU', { w: 0.42, h: 0.17, bg: '#F4F1EA', ink: '#181A20' });
susuPlate.position.set(0.37, 2.52, 0.34);
fridgeA.add(susuPlate);
// Rak tengah (y = 1.72): Ayam + plat AYAM + telur
const chickenTray = new THREE.Group();
chickenTray.position.set(-0.24, 1.75, 0.06);
fridgeA.add(chickenTray);
addCyl(chickenTray, 0.28, 0.23, 0.04, 0, 0.02, 0, C.cream, 'toy', 28);
// Bentuk ayam utuh/paha clay
const chBody = addBall(chickenTray, 0.17, 0, 0.14, 0, 0xE6A77A, 'toy', 24);
chBody.scale.set(1.25, 0.85, 0.95);
const chLegL = addBall(chickenTray, 0.085, -0.14, 0.11, 0.11, 0xD98F5B, 'toy', 20);
chLegL.scale.set(1.3, 0.85, 0.85);
const chLegR = addBall(chickenTray, 0.085, 0.14, 0.11, 0.11, 0xD98F5B, 'toy', 20);
chLegR.scale.set(1.3, 0.85, 0.85);
addCyl(chickenTray, 0.022, 0.022, 0.09, -0.22, 0.11, 0.15, 0xF4F1EA, 'toy', 20).rotation.z = 1.2;
addCyl(chickenTray, 0.022, 0.022, 0.09, 0.22, 0.11, 0.15, 0xF4F1EA, 'toy', 20).rotation.z = -1.2;
const ayamPlate = makeLabelPlate('AYAM', { w: 0.44, h: 0.17, bg: '#F4F1EA', ink: '#181A20' });
ayamPlate.position.set(-0.24, 1.84, 0.36);
fridgeA.add(ayamPlate);
// Wadah telur kanan rak tengah
addBox(fridgeA, 0.42, 0.07, 0.28, 0.38, 1.78, 0.04, 0xD7C4A3, 'wood', 0.02);
for (let e = 0; e < 6; e++) {
const ex = 0.26 + (e % 3) * 0.12;
const ez = -0.02 + Math.floor(e / 3) * 0.12;
const egg = addBall(fridgeA, 0.048, ex, 1.85, ez, 0xF2D7B6, 'toy', 20);
egg.scale.set(0.88, 1.22, 0.88);
}
// Rak bawah (y = 0.95): Cabai merah + sayur hijau + kotak makan
addBox(fridgeA, 0.48, 0.12, 0.36, -0.34, 1.04, 0.05, 0xE6F2EC, 'toy', 0.03);
for (let ch = 0; ch < 6; ch++) {
const cx = -0.48 + (ch % 3) * 0.14;
const cz = -0.02 + Math.floor(ch / 3) * 0.12;
const chili = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 10, 20), mat('toy', C.chili));
chili.position.set(cx, 1.13, cz);
chili.rotation.set(0.3, ch * 0.7, 1.15);
chili.castShadow = true;
fridgeA.add(chili);
}
addBox(fridgeA, 0.46, 0.18, 0.34, 0.34, 1.07, 0.04, 0x7FC8B5, 'toy', 0.03);
addBox(fridgeA, 0.48, 0.04, 0.36, 0.34, 1.17, 0.04, C.cream, 'toy', 0.015);
// Laci bawah kulkas (sayuran)
addBox(fridgeA, fW - 0.34, 0.48, fD - 0.28, 0, 0.48, 0.04, 0xD4EFE6, 'glass', 0.04, { opacity: 0.65, transparent: true });
addBall(fridgeA, 0.14, -0.32, 0.46, 0.05, 0x6AA84F, 'toy', 20);
addBall(fridgeA, 0.13, -0.1, 0.48, 0.08, 0x8FBC5B, 'toy', 20);
addBall(fridgeA, 0.11, 0.24, 0.46, 0.06, 0xE67E22, 'toy', 20);
// Pintu kulkas terbuka miring ke kanan: pivot di sisi kanan depan kulkas
const fridgeDoorA = new THREE.Group();
fridgeDoorA.position.set(fW * 0.5 - 0.04, 0.06, fD * 0.5 - 0.02);
fridgeDoorA.rotation.y = 1.12;
fridgeA.add(fridgeDoorA);
refs.fridgeDoorA = fridgeDoorA;
// Daun pintu (mengextends ke -X dari engsel kanan agar saat rotY=0 menutup kulkas)
addBox(fridgeDoorA, fW, fH, 0.12, -fW * 0.5 + 0.04, fH * 0.5, 0.06, C.mint, 'toy', 0.06);
// Panel dalam pintu krem
addBox(fridgeDoorA, fW - 0.18, fH - 0.2, 0.04, -fW * 0.5 + 0.04, fH * 0.5, -0.01, C.cream, 'wall', 0.03);
// Rak kecil di dalam pintu
addBox(fridgeDoorA, fW - 0.32, 0.12, 0.18, -fW * 0.5 + 0.04, 1.15, -0.1, 0xE2F3EE, 'toy', 0.02);
addBox(fridgeDoorA, fW - 0.32, 0.12, 0.18, -fW * 0.5 + 0.04, 2.05, -0.1, 0xE2F3EE, 'toy', 0.02);
// Gagang pintu luar kiri
addBox(fridgeDoorA, 0.07, 0.62, 0.08, -fW + 0.2, 1.75, 0.16, 0xE6E9EC, 'metal', 0.025);
addBox(fridgeDoorA, 0.06, 0.06, 0.1, -fW + 0.2, 2.0, 0.12, 0xCFD5DA, 'metal', 0.015);
addBox(fridgeDoorA, 0.06, 0.06, 0.1, -fW + 0.2, 1.5, 0.12, 0xCFD5DA, 'metal', 0.015);
// Garis aksen mint gelap & logo bulat
addBox(fridgeDoorA, fW - 0.16, 0.04, 0.02, -fW * 0.5 + 0.04, 2.22, 0.12, C.mintDark, 'toy', 0.01);
addBox(fridgeDoorA, 0.32, 0.09, 0.03, -fW * 0.5 + 0.04, 2.68, 0.13, C.mintDark, 'metal', 0.02);
// 6. Genangan es mencair refs.puddleA + 8 kubus es miring refs.iceCubesA + 10 tetes refs.dripsA
const puddleA = new THREE.Mesh(
new THREE.CylinderGeometry(0.95, 1.05, 0.018, 32),
mat('glass', 0x9BD8F4, { opacity: 0.78, transparent: true })
);
puddleA.position.set(0.55, 0.012, -0.78);
puddleA.scale.set(1.15, 1, 0.85);
puddleA.receiveShadow = true;
gA.add(puddleA);
refs.puddleA = puddleA;
const iceCubesA = [];
for (let ic = 0; ic < 8; ic++) {
const ang = (ic / 8) * Math.PI * 2 + rng() * 0.5;
const rad = 0.22 + rng() * 0.55;
const sz = 0.08 + rng() * 0.05;
const cube = addBox(
gA,
sz,
sz * 0.85,
sz,
0.55 + Math.cos(ang) * rad,
sz * 0.42 + 0.01,
-0.78 + Math.sin(ang) * rad * 0.75,
0xD8F3FF,
'glass',
0.02,
{ opacity: 0.84, transparent: true }
);
cube.rotation.set((rng() - 0.5) * 0.6, rng() * Math.PI, (rng() - 0.5) * 0.6);
cube.userData = {
baseScale: 1,
baseY: cube.position.y,
phase: rng() * Math.PI * 2
};
iceCubesA.push(cube);
}
refs.iceCubesA = iceCubesA;
const dripsA = [];
for (let d = 0; d < 10; d++) {
const dx = 0.02 + rng() * 1.06;
const dz = -1.42 + rng() * 0.25;
const drip = addBall(gA, 0.026, dx, 0.3 + rng() * 2.1, dz, 0xA8E0FA, 'glass', 20, {
opacity: 0.85,
transparent: true
});
drip.scale.set(0.82, 1.35, 0.82);
drip.userData = {
startX: dx,
startZ: dz,
topY: 0.95 + Math.floor(d % 3) * 0.72,
phase: d * 0.37,
speed: 0.75 + rng() * 0.5
};
dripsA.push(drip);
}
refs.dripsA = dripsA;
// 7. Meja kayu depan kiri (-1.6, 0, 1.2) + gelas es teh cokelat tanpa es + sendok + piring ayam
const tableA = new THREE.Group();
tableA.position.set(-1.6, 0, 1.2);
gA.add(tableA);
addBox(tableA, 1.55, 0.08, 0.95, 0, 0.78, 0, 0xB88256, 'wood', 0.03);
addBox(tableA, 1.38, 0.08, 0.78, 0, 0.71, 0, 0x9C6B4E, 'wood', 0.02);
const legOff = [[-0.65, -0.36], [0.65, -0.36], [-0.65, 0.36], [0.65, 0.36]];
legOff.forEach(([lx, lz]) => {
addCyl(tableA, 0.036, 0.028, 0.74, lx, 0.37, lz, 0x8F5E3F, 'wood', 20);
});
// Gelas es teh cokelat tanpa es + sendok
const teaGroup = new THREE.Group();
teaGroup.position.set(0.32, 0.82, 0.08);
tableA.add(teaGroup);
addCyl(teaGroup, 0.078, 0.062, 0.24, 0, 0.12, 0, 0xEBF7FA, 'glass', 24, { opacity: 0.45, transparent: true });
addCyl(teaGroup, 0.068, 0.056, 0.18, 0, 0.1, 0, 0x7B3F1D, 'glass', 24, { opacity: 0.88, transparent: true });
// Sendok miring di dalam gelas
const spoon = new THREE.Group();
spoon.position.set(0.02, 0.16, 0);
spoon.rotation.z = -0.24;
teaGroup.add(spoon);
addCyl(spoon, 0.008, 0.007, 0.26, 0, 0.02, 0, 0xD5DCE0, 'metal', 20);
const spHead = addBall(spoon, 0.022, 0, -0.11, 0, 0xD5DCE0, 'metal', 20);
spHead.scale.set(0.7, 1.2, 0.4);
// Piring ayam di atas meja
const tablePlate = new THREE.Group();
tablePlate.position.set(-0.24, 0.82, -0.02);
tableA.add(tablePlate);
addCyl(tablePlate, 0.22, 0.17, 0.035, 0, 0.018, 0, C.cream, 'toy', 28);
const tChicken = addBall(tablePlate, 0.11, -0.02, 0.08, 0, 0xD9925A, 'toy', 22);
tChicken.scale.set(1.3, 0.75, 0.9);
addCyl(tablePlate, 0.018, 0.018, 0.08, 0.12, 0.08, 0.02, C.cream, 'toy', 20).rotation.z = 1.4;
addBall(tablePlate, 0.035, -0.1, 0.06, 0.08, 0x7FB069, 'toy', 20);
// 8. Dressing Dapur (minimal 14 elemen total di Set A)
// (D1) Jam dinding di kiri atas
const clockA = new THREE.Group();
clockA.position.set(-0.72, 2.72, -3.05);
gA.add(clockA);
addCyl(clockA, 0.34, 0.34, 0.07, 0, 0, 0, C.mintDark, 'toy', 28).rotation.x = Math.PI * 0.5;
addCyl(clockA, 0.29, 0.29, 0.08, 0, 0, 0.01, C.cream, 'wall', 28).rotation.x = Math.PI * 0.5;
addBox(clockA, 0.03, 0.16, 0.02, 0, 0.07, 0.055, C.ink, 'metal', 0.005);
addBox(clockA, 0.14, 0.025, 0.02, 0.06, 0, 0.055, C.chili, 'metal', 0.005);
// (D2) Rak piring di counter kanan
const rackA = new THREE.Group();
rackA.position.set(2.9, 1.01, -2.52);
gA.add(rackA);
addBox(rackA, 0.78, 0.04, 0.44, 0, 0.02, 0, 0xE2E7E5, 'metal', 0.01);
for (let p = 0; p < 5; p++) {
const pl = addCyl(rackA, 0.15, 0.15, 0.025, -0.26 + p * 0.13, 0.17, 0, C.cream, 'toy', 24);
pl.rotation.z = Math.PI * 0.5;
}
// (D3) Pot tanaman di atas kabinet kanan / sudut jendela
const potA = new THREE.Group();
potA.position.set(4.15, 1.01, -2.5);
gA.add(potA);
addCyl(potA, 0.16, 0.12, 0.26, 0, 0.13, 0, 0xC86D51, 'toy', 24);
addBall(potA, 0.14, 0, 0.32, 0, 0x5C8D5A, 'toy', 20);
addBall(potA, 0.11, -0.1, 0.38, 0.06, 0x73A96B, 'toy', 20);
addBall(potA, 0.11, 0.1, 0.36, -0.05, 0x679B62, 'toy', 20);
// (D4) Keranjang sayur di counter kiri
const basketA = new THREE.Group();
basketA.position.set(-2.95, 1.01, -2.48);
gA.add(basketA);
addCyl(basketA, 0.26, 0.2, 0.2, 0, 0.1, 0, 0xC99A63, 'wood', 24);
addBall(basketA, 0.09, -0.08, 0.21, 0.04, 0x6AA84F, 'toy', 20);
addBall(basketA, 0.075, 0.08, 0.22, -0.03, C.chili, 'toy', 20);
addBall(basketA, 0.07, 0.02, 0.23, 0.09, 0xE67E22, 'toy', 20);
addBall(basketA, 0.08, -0.02, 0.24, -0.07, 0x8FBC5B, 'toy', 20);
// (D5) Lampu gantung tengah atas
const lampA = new THREE.Group();
lampA.position.set(-0.6, 4.15, 0.1);
gA.add(lampA);
addCyl(lampA, 0.015, 0.015, 0.9, 0, 0.45, 0, 0x33383D, 'metal', 20);
addCyl(lampA, 0.14, 0.36, 0.26, 0, -0.05, 0, C.gold, 'metal', 28);
addBall(lampA, 0.09, 0, -0.16, 0, 0xFFF4CE, 'toy', 20, { emissive: 0xFFD97D, emissiveIntensity: 0.9 });
// (D6) Teko / ketel di counter kiri
const kettleA = new THREE.Group();
kettleA.position.set(-1.75, 1.01, -2.52);
gA.add(kettleA);
addCyl(kettleA, 0.11, 0.15, 0.22, 0, 0.11, 0, C.mintDark, 'metal', 24);
addBall(kettleA, 0.04, 0, 0.24, 0, C.gold, 'metal', 20);
addBox(kettleA, 0.04, 0.16, 0.04, 0.15, 0.14, 0, 0x2F353B, 'toy', 0.01);
// (D7) Talenan kayu + pisau di counter kiri
addBox(gA, 0.42, 0.035, 0.28, -2.35, 1.02, -2.42, 0xD2A472, 'wood', 0.012);
addBox(gA, 0.24, 0.015, 0.05, -2.32, 1.05, -2.4, 0xCFD6DC, 'metal', 0.005);
addBox(gA, 0.11, 0.028, 0.032, -2.48, 1.05, -2.4, 0x4A3428, 'wood', 0.008);
// (D8) Stoples bumbu (3 buah) di rak dinding kecil
addBox(gA, 1.1, 0.05, 0.22, -2.3, 1.65, -2.98, 0xB88256, 'wood', 0.015);
const spiceColors = [C.gold, C.chili, C.sage];
for (let sp = 0; sp < 3; sp++) {
addCyl(gA, 0.055, 0.055, 0.15, -2.6 + sp * 0.28, 1.75, -2.96, spiceColors[sp], 'glass', 20);
addCyl(gA, 0.058, 0.058, 0.035, -2.6 + sp * 0.28, 1.84, -2.96, 0x9C6B4E, 'wood', 20);
}
// (D9) Keset dapur di depan kabinet kiri
addBox(gA, 1.45, 0.025, 0.72, -2.2, 0.015, -1.65, C.mint, 'cloth', 0.012);
addBox(gA, 1.25, 0.028, 0.54, -2.2, 0.016, -1.65, C.cream, 'cloth', 0.01);
// (D10) Bangku kayu dekat meja
const stoolA = new THREE.Group();
stoolA.position.set(-2.55, 0, 1.25);
gA.add(stoolA);
addCyl(stoolA, 0.24, 0.24, 0.06, 0, 0.48, 0, 0xB88256, 'wood', 24);
for (let s = 0; s < 4; s++) {
const a = (s / 4) * Math.PI * 2 + 0.4;
addCyl(stoolA, 0.024, 0.02, 0.48, Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14, 0x8F5E3F, 'wood', 20);
}
// (D11) Lap dapur tergantung di sisi kabinet
addBox(gA, 0.04, 0.36, 0.22, -0.94, 0.62, -2.22, 0xE67E5A, 'cloth', 0.015);
// (D12) Pot tanaman lantai di sudut kanan depan
const floorPotA = new THREE.Group();
floorPotA.position.set(3.2, 0, 0.6);
gA.add(floorPotA);
addCyl(floorPotA, 0.28, 0.2, 0.44, 0, 0.22, 0, 0xD9825B, 'toy', 24);
addBall(floorPotA, 0.24, 0, 0.56, 0, 0x528250, 'toy', 22);
addBall(floorPotA, 0.18, 0.16, 0.66, 0.08, 0x6AA364, 'toy', 22);
addBall(floorPotA, 0.17, -0.15, 0.64, -0.07, 0x5E9659, 'toy', 22);
// 9. NPC ibu/teman shirt sage di kiri belakang meja pose kaget
const npcA = makeHero({ shirt: C.sage, blinkSeed: 29 });
npcA.group.position.set(-2.05, 0, 0.15);
npcA.group.rotation.y = 0.62;
npcA.setExpression('surprised');
if (npcA.parts) {
if (npcA.parts.upper) npcA.parts.upper.rotation.set(-0.08, 0.12, 0);
if (npcA.parts.head) npcA.parts.head.rotation.set(-0.05, 0.18, 0.06);
if (npcA.parts.shoulderL) npcA.parts.shoulderL.rotation.set(-1.35, 0, -0.35);
if (npcA.parts.shoulderR) npcA.parts.shoulderR.rotation.set(-1.42, 0, 0.35);
if (npcA.parts.elbowL) npcA.parts.elbowL.rotation.set(-1.25, 0, 0);
if (npcA.parts.elbowR) npcA.parts.elbowR.rotation.set(-1.25, 0, 0);
}
const npcShadowA = contactShadow(0.7, 0.32);
npcShadowA.position.y = 0.008;
npcA.group.add(npcShadowA);
gA.add(npcA.group);
refs.npcA = npcA;
}
// =========================================================================
// SET B: ZONA BAHAYA (x = 120)
// =========================================================================
{
// 1. Lantai krem 14x10 + dinding belakang sage gelap kontras #3E5C50 z=-3.4
addBox(gB, 14, 0.2, 10, 0, -0.1, 0.8, C.cream, 'floor', 0.02);
addBox(gB, 14, 5.4, 0.24, 0, 2.7, -3.4, C.sageDark, 'wall', 0.03);
addBox(gB, 14, 0.16, 0.08, 0, 0.08, -3.26, 0x2F473E, 'wood', 0.02);
// Panel garis dekoratif di dinding agar tidak datar
addBox(gB, 13.2, 0.08, 0.04, 0, 3.95, -3.26, 0x527567, 'wall', 0.015);
addBox(gB, 13.2, 0.08, 0.04, 0, 1.35, -3.26, 0x527567, 'wall', 0.015);
// 2. Karpet mint di tengah bawah meja ayam
addBox(gB, 4.8, 0.03, 3.1, 0.35, 0.016, -0.55, C.mint, 'cloth', 0.015);
addBox(gB, 4.4, 0.034, 2.7, 0.35, 0.017, -0.55, 0x9AD7C7, 'cloth', 0.012);
// 3. Termometer raksasa kiri (-2.2, 0, -1.6)
const thermoGroup = new THREE.Group();
thermoGroup.position.set(-2.2, 0, -1.6);
gB.add(thermoGroup);
refs.thermoGroupB = thermoGroup;
// Papan belakang termometer
addBox(thermoGroup, 0.72, 3.65, 0.16, 0, 1.92, -0.12, C.cream, 'wood', 0.06);
// Garis skala di papan
for (let tk = 0; tk <= 8; tk++) {
const ty = 0.75 + tk * 0.32;
const isMajor = tk % 2 === 0;
addBox(thermoGroup, isMajor ? 0.16 : 0.1, 0.025, 0.02, 0.22, ty, -0.03, C.ink, 'metal', 0.005);
}
// Bola reservoir bawah (merah)
addBall(thermoGroup, 0.28, 0, 0.42, 0.05, C.chili, 'toy', 28, {
emissive: 0xA02018,
emissiveIntensity: 0.25
});
// Tabung kaca luar
addCyl(thermoGroup, 0.145, 0.145, 2.95, 0, 2.02, 0.05, 0xE6F7FF, 'glass', 28, {
opacity: 0.4,
transparent: true
});
addBall(thermoGroup, 0.145, 0, 3.5, 0.05, 0xE6F7FF, 'glass', 24, {
opacity: 0.4,
transparent: true
});
// Kolom merah refs.thermoColB dengan anchor bawah (geometry translate agar tumbuh ke atas)
const thermoGeo = new THREE.CylinderGeometry(0.088, 0.088, 2.75, 24);
thermoGeo.translate(0, 2.75 * 0.5, 0);
const thermoColB = new THREE.Mesh(
thermoGeo,
mat('toy', C.chili, { emissive: 0xC0392B, emissiveIntensity: 0.35 })
);
thermoColB.position.set(0, 0.56, 0.05);
thermoColB.scale.y = 0.15;
thermoColB.castShadow = true;
thermoGroup.add(thermoColB);
refs.thermoColB = thermoColB;
// Plat 4° bawah & 60° atas
const plate4 = makeLabelPlate('4°', { w: 0.52, h: 0.28, bg: '#7FC8B5', ink: '#181A20' });
plate4.position.set(-0.62, 0.85, 0.08);
thermoGroup.add(plate4);
const plate60 = makeLabelPlate('60°', { w: 0.62, h: 0.28, bg: '#C0392B', ink: '#F4F1EA' });
plate60.position.set(-0.62, 3.25, 0.08);
thermoGroup.add(plate60);
// 4. Meja rendah + Piring ayam BESAR tengah (0.4, 0.55, -0.8) + plat AYAM
const lowTableB = new THREE.Group();
lowTableB.position.set(0.4, 0, -0.8);
gB.add(lowTableB);
addBox(lowTableB, 2.15, 0.1, 1.45, 0, 0.5, 0, 0xC49164, 'wood', 0.04);
const lowLegs = [[-0.88, -0.54], [0.88, -0.54], [-0.88, 0.54], [0.88, 0.54]];
lowLegs.forEach(([lx, lz]) => {
addCyl(lowTableB, 0.05, 0.04, 0.48, lx, 0.24, lz, 0x9C6B4E, 'wood', 20);
});
const bigChickenB = new THREE.Group();
bigChickenB.position.set(0.4, 0.55, -0.8);
gB.add(bigChickenB);
refs.bigChickenB = bigChickenB;
// Piring keramik besar
addCyl(bigChickenB, 0.68, 0.52, 0.08, 0, 0.04, 0, C.cream, 'toy', 32);
addCyl(bigChickenB, 0.56, 0.48, 0.02, 0, 0.085, 0, 0xE8E2D5, 'toy', 32);
// Ayam besar
const bBody = addBall(bigChickenB, 0.34, 0, 0.28, -0.02, 0xE39B66, 'toy', 28);
bBody.scale.set(1.32, 0.85, 0.96);
const bLegL = addBall(bigChickenB, 0.16, -0.26, 0.22, 0.2, 0xD1824B, 'toy', 24);
bLegL.scale.set(1.32, 0.84, 0.84);
const bLegR = addBall(bigChickenB, 0.16, 0.26, 0.22, 0.2, 0xD1824B, 'toy', 24);
bLegR.scale.set(1.32, 0.84, 0.84);
const boneL = addCyl(bigChickenB, 0.036, 0.036, 0.18, -0.42, 0.22, 0.28, C.cream, 'toy', 20);
boneL.rotation.z = 1.2;
const boneR = addCyl(bigChickenB, 0.036, 0.036, 0.18, 0.42, 0.22, 0.28, C.cream, 'toy', 20);
boneR.rotation.z = -1.2;
addBall(bigChickenB, 0.055, -0.5, 0.24, 0.28, C.cream, 'toy', 20);
addBall(bigChickenB, 0.055, 0.5, 0.24, 0.28, C.cream, 'toy', 20);
const plateAyamB = makeLabelPlate('AYAM', { w: 0.72, h: 0.26, bg: '#F4F1EA', ink: '#181A20' });
plateAyamB.position.set(0.4, 0.34, -0.05);
gB.add(plateAyamB);
// 5. Bakteri refs.bacteriaB: array 24 blob hijau berduri (bola + 6 duri kapsul)
const bacteriaB = [];
const spikeDirs = [
[1, 0, 0],
[-1, 0, 0],
[0, 1, 0],
[0, -1, 0],
[0, 0, 1],
[0, 0, -1]
];
const bCoreGeo = new THREE.SphereGeometry(0.11, 22, 22);
const bSpikeGeo = new THREE.CapsuleGeometry(0.024, 0.08, 10, 20);
const bEyeGeo = new THREE.SphereGeometry(0.022, 20, 20);
const bMatMain = mat('toy', C.bacteria, { emissive: 0x4E7A3B, emissiveIntensity: 0.18 });
const bMatSpike = mat('toy', 0x5E9448);
const bMatEye = mat('eye', C.ink);
for (let i = 0; i < 24; i++) {
const bGrp = new THREE.Group();
const core = new THREE.Mesh(bCoreGeo, bMatMain);
core.castShadow = true;
core.receiveShadow = true;
bGrp.add(core);
spikeDirs.forEach(([dx, dy, dz]) => {
const sp = new THREE.Mesh(bSpikeGeo, bMatSpike);
sp.position.set(dx * 0.11, dy * 0.11, dz * 0.11);
if (dx !== 0) sp.rotation.z = Math.PI * 0.5;
if (dz !== 0) sp.rotation.x = Math.PI * 0.5;
sp.castShadow = true;
bGrp.add(sp);
});
const eyeL = new THREE.Mesh(bEyeGeo, bMatEye);
eyeL.position.set(-0.036, 0.025, 0.095);
bGrp.add(eyeL);
const eyeR = new THREE.Mesh(bEyeGeo, bMatEye);
eyeR.position.set(0.036, 0.025, 0.095);
bGrp.add(eyeR);
const angle = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.35;
const radius = 0.42 + rng() * 0.72;
const bx = 0.4 + Math.cos(angle) * radius;
const bz = -0.8 + Math.sin(angle) * radius * 0.78;
const by = 0.68 + rng() * 0.62;
bGrp.position.set(bx, by, bz);
bGrp.scale.setScalar(0.001);
bGrp.userData = {
baseX: bx,
baseY: by,
baseZ: bz,
phase: rng() * Math.PI * 2,
targetScale: 0.65 + rng() * 0.55,
order: i
};
gB.add(bGrp);
bacteriaB.push(bGrp);
}
refs.bacteriaB = bacteriaB;
// 6. Jam raksasa kanan (2.4, 1.9, -2.2) + jarum refs.clockHandsB + plat 2 JAM
const clockB = new THREE.Group();
clockB.position.set(2.4, 1.9, -2.2);
gB.add(clockB);
addCyl(clockB, 0.92, 0.92, 0.18, 0, 0, 0, C.mintDark, 'toy', 32).rotation.x = Math.PI * 0.5;
addCyl(clockB, 0.8, 0.8, 0.2, 0, 0, 0.02, C.cream, 'wall', 32).rotation.x = Math.PI * 0.5;
for (let h = 0; h < 12; h++) {
const a = (h / 12) * Math.PI * 2;
const tick = addBox(
clockB,
h % 3 === 0 ? 0.055 : 0.03,
h % 3 === 0 ? 0.14 : 0.08,
0.02,
Math.sin(a) * 0.66,
Math.cos(a) * 0.66,
0.13,
C.ink,
'metal',
0.006
);
tick.rotation.z = -a;
}
const clockHandsB = new THREE.Group();
clockHandsB.position.set(0, 0, 0.15);
clockB.add(clockHandsB);
refs.clockHandsB = clockHandsB;
const hourPivot = new THREE.Group();
const hourBar = addBox(hourPivot, 0.065, 0.42, 0.025, 0, 0.18, 0, C.ink, 'metal', 0.01);
hourBar.castShadow = false;
clockHandsB.add(hourPivot);
const minPivot = new THREE.Group();
const minBar = addBox(minPivot, 0.045, 0.62, 0.025, 0, 0.27, 0.02, C.chili, 'metal', 0.01);
minBar.castShadow = false;
clockHandsB.add(minPivot);
addBall(clockHandsB, 0.06, 0, 0, 0.04, C.gold, 'metal', 20);
clockHandsB.userData = { hourPivot, minPivot };
const plate2Jam = makeLabelPlate('2 JAM', { w: 0.82, h: 0.28, bg: '#E9B44C', ink: '#181A20' });
plate2Jam.position.set(2.4, 0.82, -2.05);
gB.add(plate2Jam);
// 7. Matahari kecil kuning kanan atas + plat 32°
const sunB = new THREE.Group();
sunB.position.set(2.55, 3.65, -2.15);
gB.add(sunB);
refs.sunB = sunB;
addBall(sunB, 0.34, 0, 0, 0, 0xFFD166, 'toy', 28, { emissive: 0xFFB703, emissiveIntensity: 0.6 });
for (let r = 0; r < 8; r++) {
const a = (r / 8) * Math.PI * 2;
const ray = addBox(sunB, 0.07, 0.2, 0.05, Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0, C.gold, 'toy', 0.018);
ray.rotation.z = a - Math.PI * 0.5;
}
const plate32 = makeLabelPlate('32°', { w: 0.62, h: 0.28, bg: '#C0392B', ink: '#F4F1EA' });
plate32.position.set(1.62, 3.65, -2.05);
gB.add(plate32);
// 8. Rak botol susu di belakang kiri-tengah
const milkRackB = new THREE.Group();
milkRackB.position.set(-0.75, 0, -2.55);
gB.add(milkRackB);
addBox(milkRackB, 1.35, 1.1, 0.48, 0, 0.55, 0, C.sage, 'wood', 0.04);
addBox(milkRackB, 1.42, 0.07, 0.54, 0, 1.12, 0, C.cream, 'wall', 0.02);
for (let mb = 0; mb < 4; mb++) {
const bx = -0.45 + mb * 0.3;
addCyl(milkRackB, 0.085, 0.085, 0.32, bx, 1.32, 0, 0xFCFBF7, 'glass', 24);
addCyl(milkRackB, 0.042, 0.08, 0.09, bx, 1.52, 0, 0xFCFBF7, 'glass', 24);
addCyl(milkRackB, 0.048, 0.048, 0.045, bx, 1.58, 0, 0x5B9BD5, 'toy', 20);
}
}
// __PART2__
// SET C: WARUNG + KOTAK ES DULU (28.39s - 39.31s)
// =========================================================================
{
const C_FLOOR = 0xE7DFD1;
const C_STONE_ALT = 0xDCD2C0;
const C_HOUSE = 0xF4F1EA;
const C_ROOF = 0x6E4730;
const C_WOOD = 0x8C583A;
const C_WOOD_DARK = 0x5C3A24;
const C_MINT = 0x7FC8B5;
const C_MINT_DARK = 0x1F7A6D;
const C_SAGE = 0x8FA88B;
const C_GOLD = 0xE9B44C;
const C_CHILI = 0xC0392B;
const C_CREAM = 0xF4F1EA;
// Lantai batu krem 14x10 + ubin batu acak
addBox(gC, 14.0, 0.24, 10.0, 0, -0.12, 0.4, C_FLOOR, 'wood', 0.05);
for (let i = 0; i < 26; i++) {
const sx = -6.0 + rng() * 12.0;
const sz = -3.6 + rng() * 8.0;
const sw = 0.55 + rng() * 0.65;
const sd = 0.45 + rng() * 0.55;
addBox(gC, sw, 0.04, sd, sx, 0.01, sz, i % 2 === 0 ? C_STONE_ALT : 0xEFE9DD, 'wood', 0.015);
}
// Latar 3 rumah krem atap cokelat z=-4.6
const houseSpecs = [
{ x: -4.4, w: 3.6, h: 2.8, d: 2.4 },
{ x: 0.0, w: 4.0, h: 3.1, d: 2.5 },
{ x: 4.5, w: 3.5, h: 2.7, d: 2.3 }
];
houseSpecs.forEach((hs, idx) => {
const hg = new THREE.Group();
hg.position.set(hs.x, 0, -4.6);
gC.add(hg);
addBox(hg, hs.w, hs.h, hs.d, 0, hs.h * 0.5, 0, C_HOUSE, 'wood', 0.08);
// Atap limas / miring bertingkat
addBox(hg, hs.w + 0.45, 0.28, hs.d + 0.45, 0, hs.h + 0.12, 0, C_ROOF, 'wood', 0.06);
addBox(hg, hs.w * 0.78, 0.34, hs.d * 0.76, 0, hs.h + 0.38, 0, C_ROOF, 'wood', 0.07);
// Pintu & jendela kayu
addBox(hg, 0.72, 1.45, 0.1, -hs.w * 0.22, 0.73, hs.d * 0.5 + 0.03, C_WOOD_DARK, 'wood', 0.02);
addBox(hg, 0.68, 0.68, 0.1, hs.w * 0.22, 1.45, hs.d * 0.5 + 0.03, C_MINT_DARK, 'wood', 0.02);
addBox(hg, 0.78, 0.1, 0.16, hs.w * 0.22, 1.08, hs.d * 0.5 + 0.05, C_WOOD, 'wood', 0.02);
if (idx === 1) {
addBox(hg, 0.42, 0.65, 0.42, hs.w * 0.3, hs.h + 0.62, -0.3, 0xA86B4B, 'wood', 0.04);
}
});
// Pohon sage latar & samping
const treePositions = [
[-6.1, -3.5, 1.15],
[-2.3, -3.9, 0.95],
[2.3, -3.8, 1.0],
[6.0, -3.4, 1.2]
];
treePositions.forEach(([tx, tz, sc]) => {
const tg = new THREE.Group();
tg.position.set(tx, 0, tz);
tg.scale.setScalar(sc);
gC.add(tg);
addCyl(tg, 0.16, 0.22, 1.6, 0, 0.8, 0, C_WOOD_DARK, 'wood');
addBall(tg, 0.85, 0, 2.05, 0, C_SAGE, 'wood');
addBall(tg, 0.65, -0.45, 1.85, 0.25, 0x7A9676, 'wood');
addBall(tg, 0.62, 0.48, 1.9, -0.2, 0x9BB597, 'wood');
});
// Lapak warung kiri-tengah (-0.8, 0, -1.8)
const warung = new THREE.Group();
warung.position.set(-0.8, 0, -1.8);
gC.add(warung);
// Konter kayu 2.6 x 1.0 x 0.9
addBox(warung, 2.6, 1.0, 0.9, 0, 0.5, 0, C_WOOD, 'wood', 0.05);
addBox(warung, 2.72, 0.1, 1.02, 0, 1.02, 0, 0xA36B49, 'wood', 0.03);
// Lis depan konter
addBox(warung, 2.4, 0.12, 0.06, 0, 0.55, 0.46, C_MINT_DARK, 'wood', 0.02);
// Plat WARUNG menempel depan konter
const plateWarung = makeLabelPlate('WARUNG', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 1.05,
h: 0.32
});
plateWarung.position.set(0, 0.78, 0.48);
warung.add(plateWarung);
// 4 tiang penyangga tenda
const postOffsets = [
[-1.22, 1.15, -0.38],
[1.22, 1.15, -0.38],
[-1.22, 1.02, 0.38],
[1.22, 1.02, 0.38]
];
postOffsets.forEach(([px, ph, pz]) => {
addCyl(warung, 0.048, 0.055, ph, px, 1.0 + ph * 0.5, pz, C_WOOD_DARK, 'wood');
});
// Tenda miring garis mint-putih 7 strip
const awning = new THREE.Group();
awning.position.set(0, 2.15, 0.04);
awning.rotation.x = 0.24;
warung.add(awning);
const stripCount = 7;
const stripW = 2.86 / stripCount;
for (let s = 0; s < stripCount; s++) {
const sx = -1.43 + stripW * (s + 0.5);
const col = s % 2 === 0 ? C_MINT : C_CREAM;
addBox(awning, stripW + 0.005, 0.09, 1.48, sx, 0, 0.08, col, 'wood', 0.025);
// Rumbai depan tenda
addBox(awning, stripW * 0.9, 0.16, 0.06, sx, -0.09, 0.8, col, 'wood', 0.02);
}
// Rak sayur hijau / oranye di sisi kiri meja warung
addBox(warung, 0.68, 0.14, 0.56, -0.86, 1.14, 0.05, C_WOOD_DARK, 'wood', 0.02);
for (let v = 0; v < 7; v++) {
const vx = -1.06 + (v % 4) * 0.13;
const vz = -0.08 + Math.floor(v / 4) * 0.22;
addBall(warung, 0.085, vx, 1.25, vz, v % 2 === 0 ? 0x4E8D57 : 0xE67E22, 'wood');
}
// Nampan telur di tengah-kiri
addBox(warung, 0.48, 0.07, 0.42, -0.22, 1.11, 0.1, 0xD2B48C, 'wood', 0.02);
for (let e = 0; e < 6; e++) {
const ex = -0.34 + (e % 3) * 0.12;
const ez = 0.02 + Math.floor(e / 3) * 0.15;
const egg = addBall(warung, 0.055, ex, 1.18, ez, 0xF7EFE2, 'wood');
egg.scale.set(0.85, 1.2, 0.85);
}
// Nampan ayam segar + plat AYAM
addBox(warung, 0.54, 0.07, 0.44, 0.36, 1.11, 0.08, 0xDCE3E6, 'metal', 0.02);
addBall(warung, 0.13, 0.34, 1.21, 0.08, 0xF3C6A5, 'wood');
addBall(warung, 0.08, 0.46, 1.19, 0.14, 0xE8B490, 'wood');
const plateAyam = makeLabelPlate('AYAM', {
bg: '#C0392B',
ink: '#F4F1EA',
w: 0.46,
h: 0.18
});
plateAyam.position.set(0.36, 1.16, 0.33);
plateAyam.rotation.x = -0.25;
warung.add(plateAyam);
// Botol susu + plat SUSU
for (let b = 0; b < 3; b++) {
const bx = 0.82 + b * 0.14;
addCyl(warung, 0.048, 0.052, 0.24, bx, 1.19, -0.06, 0xFAFAF7, 'glass');
addCyl(warung, 0.032, 0.032, 0.04, bx, 1.32, -0.06, C_MINT_DARK, 'wood');
}
const plateSusu = makeLabelPlate('SUSU', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 0.44,
h: 0.18
});
plateSusu.position.set(0.96, 1.16, 0.26);
plateSusu.rotation.x = -0.25;
warung.add(plateSusu);
// Timbangan klasik di ujung kanan meja warung
addCyl(warung, 0.11, 0.14, 0.18, 1.12, 1.16, 0.22, C_GOLD, 'metal');
addCyl(warung, 0.15, 0.11, 0.05, 1.12, 1.28, 0.22, 0xDCE3E6, 'metal');
// NPC penjual shirt denim belakang konter pose ramah
const vendorC = makeHero({
shirt: 0x3D648A,
pants: 0x3A3532,
skin: 0xE3B48F,
hair: 0x261E1B
});
vendorC.group.position.set(-0.65, 0, -2.55);
vendorC.group.rotation.y = 0.15;
gC.add(vendorC.group); vendorC.setExpression("happy");
(()=>{const _cs=contactShadow(0.55,0.3);_cs.position.set(-0.65,0.01,-2.55);gC.add(_cs);})();
refs.vendorC = vendorC;
if(vendorC.parts&&vendorC.parts.shoulderR)vendorC.parts.shoulderR.rotation.set(-0.65,0,-0.2);
// Keranjang belanja refs.basketC di (0.9, 0, 1.3) dengan origin di dasar
const basketC = new THREE.Group();
basketC.position.set(0.9, 0, 1.3);
gC.add(basketC);
refs.basketC = basketC;
(()=>{const _cs=contactShadow(0.46,0.3);_cs.position.set(0.9,0.01,1.3);gC.add(_cs);})();
// Badan keranjang anyaman cokelat (origin di y=0)
addBox(basketC, 0.56, 0.32, 0.42, 0, 0.16, 0, 0x9C663B, 'wood', 0.05);
addBox(basketC, 0.6, 0.06, 0.46, 0, 0.32, 0, 0x7A4B27, 'wood', 0.025);
// Pegangan keranjang
addBox(basketC, 0.04, 0.24, 0.04, -0.24, 0.42, 0, 0x7A4B27, 'wood', 0.015);
addBox(basketC, 0.04, 0.24, 0.04, 0.24, 0.42, 0, 0x7A4B27, 'wood', 0.015);
addBox(basketC, 0.52, 0.04, 0.05, 0, 0.53, 0, 0x683E1E, 'wood', 0.02);
// Sayur & bahan di dalam keranjang
addBall(basketC, 0.095, -0.12, 0.33, 0.04, 0x4E8D57, 'wood');
addBall(basketC, 0.085, 0.04, 0.34, -0.05, 0xE67E22, 'wood');
addBall(basketC, 0.08, 0.15, 0.33, 0.06, C_CHILI, 'wood');
addCyl(basketC, 0.042, 0.045, 0.18, -0.02, 0.36, 0.08, 0xFAFAF7, 'glass');
// Kotak es kuno kanan (2.6, 0, -0.6)
const iceboxGroup = new THREE.Group();
iceboxGroup.position.set(2.6, 0, -0.6);
iceboxGroup.rotation.y = -0.35;
gC.add(iceboxGroup);
(()=>{const _cs=contactShadow(0.95,0.3);_cs.position.set(2.6,0.01,-0.6);gC.add(_cs);})();
// Lemari kayu cokelat 1.3 x 1.7 x 0.9 (dinding kiri, kanan, belakang, atas, bawah, sekat)
addBox(iceboxGroup, 1.3, 0.14, 0.9, 0, 0.07, 0, C_WOOD_DARK, 'wood', 0.03);
addBox(iceboxGroup, 1.32, 0.14, 0.92, 0, 1.63, 0, C_WOOD, 'wood', 0.04);
addBox(iceboxGroup, 1.3, 1.56, 0.1, 0, 0.85, -0.4, C_WOOD, 'wood', 0.03);
addBox(iceboxGroup, 0.1, 1.56, 0.9, -0.6, 0.85, 0, C_WOOD, 'wood', 0.03);
addBox(iceboxGroup, 0.1, 1.56, 0.9, 0.6, 0.85, 0, C_WOOD, 'wood', 0.03);
// Lapisan dalam logam seng dingin
addBox(iceboxGroup, 1.08, 1.4, 0.04, 0, 0.85, -0.34, 0xB8C7CE, 'metal', 0.01);
// Sekat rak tengah berlubang
addBox(iceboxGroup, 1.08, 0.07, 0.74, 0, 0.88, 0.02, 0x9AAAB2, 'metal', 0.02);
// Pintu kotak es terbuka (pivot engsel di sisi kanan x=0.6, z=0.45)
const iceboxDoorC = new THREE.Group();
iceboxDoorC.position.set(0.6, 0.85, 0.45);
iceboxDoorC.rotation.y = 1.85;
iceboxGroup.add(iceboxDoorC);
refs.iceboxDoorC = iceboxDoorC;
addBox(iceboxDoorC, 1.18, 1.48, 0.09, -0.59, 0, 0, C_WOOD, 'wood', 0.03);
addBox(iceboxDoorC, 0.98, 1.28, 0.03, -0.59, 0, -0.05, 0xC4D3DA, 'metal', 0.015);
addBox(iceboxDoorC, 0.07, 0.24, 0.08, -1.06, 0, 0.07, C_GOLD, 'metal', 0.02);
// Balok es besar biru muda di rak atas refs.iceBlockC + plat ES
const iceBlockC = new THREE.Group();
iceBlockC.position.set(0, 1.18, 0.04);
iceboxGroup.add(iceBlockC);
refs.iceBlockC = iceBlockC;
addBox(iceBlockC, 0.72, 0.44, 0.52, 0, 0, 0, 0xAEE6F7, 'glass', 0.07);
addBox(iceBlockC, 0.52, 0.3, 0.36, -0.04, 0.02, 0.04, 0xDCF6FF, 'glass', 0.05);
const plateEs = makeLabelPlate('ES', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 0.36,
h: 0.18
});
plateEs.position.set(0, 0.02, 0.29);
iceBlockC.add(plateEs);
// Makanan di rak bawah kotak es
addBox(iceboxGroup, 0.42, 0.12, 0.34, -0.26, 0.22, 0.05, 0xDCE3E6, 'metal', 0.02);
addBall(iceboxGroup, 0.11, -0.26, 0.33, 0.05, 0xF3C6A5, 'wood');
addCyl(iceboxGroup, 0.055, 0.06, 0.28, 0.24, 0.3, 0.08, 0xFAFAF7, 'glass');
addCyl(iceboxGroup, 0.055, 0.06, 0.28, 0.38, 0.3, -0.02, 0xFAFAF7, 'glass');
// Panci tetes logam di lantai depan kotak es refs.dripPanC + tetes refs.dripsC
const dripPanC = new THREE.Group();
dripPanC.position.set(2.38, 0.04, 0.18);
gC.add(dripPanC);
refs.dripPanC = dripPanC;
addCyl(dripPanC, 0.26, 0.22, 0.08, 0, 0, 0, 0xAEB9BF, 'metal');
addCyl(dripPanC, 0.23, 0.23, 0.02, 0, 0.035, 0, 0x8ED8F0, 'glass');
const dripsC = [];
for (let d = 0; d < 4; d++) {
const drop = addBall(gC, 0.026, 2.34 + (d % 2) * 0.09, 0.25 + d * 0.22, 0.16 + (d % 3) * 0.03, 0x9BE3FA, 'glass');
drop.scale.set(0.75, 1.35, 0.75);
drop.userData.baseY = 0.15 + d * 0.22;
drop.userData.phase = d * 0.25;
dripsC.push(drop);
}
refs.dripsC = dripsC;
// Dressing Set C (minimal 12 item tambahan)
// 1. Sepeda sederhana kiri (-3.4, 0, -1.1)
const bikeC = new THREE.Group();
bikeC.position.set(-3.4, 0, -1.1);
bikeC.rotation.y = 0.42;
gC.add(bikeC);
(()=>{const _cs=contactShadow(0.85,0.3);_cs.position.set(-3.4,0.01,-1.1);gC.add(_cs);})();
addCyl(bikeC, 0.34, 0.34, 0.06, -0.52, 0.34, 0, 0x2C2C2C, 'wood').rotation.x = Math.PI * 0.5;
addCyl(bikeC, 0.34, 0.34, 0.06, 0.52, 0.34, 0, 0x2C2C2C, 'wood').rotation.x = Math.PI * 0.5;
addBox(bikeC, 0.85, 0.05, 0.05, 0, 0.52, 0, C_MINT_DARK, 'metal', 0.02);
addBox(bikeC, 0.05, 0.46, 0.05, 0.36, 0.62, 0, C_MINT_DARK, 'metal', 0.02);
addBox(bikeC, 0.05, 0.38, 0.05, -0.22, 0.62, 0, C_MINT_DARK, 'metal', 0.02);
addBox(bikeC, 0.06, 0.05, 0.44, 0.36, 0.86, 0, 0xDCE3E6, 'metal', 0.02);
addBox(bikeC, 0.22, 0.06, 0.16, -0.24, 0.82, 0, C_WOOD_DARK, 'wood', 0.02);
// 2 & 3. Dua pot bunga terakota dengan bunga cabai & emas
const potCoords = [
[-2.35, 0, -1.45, C_CHILI],
[1.55, 0, -1.75, C_GOLD]
];
potCoords.forEach(([px, py, pz, fCol]) => {
addCyl(gC, 0.22, 0.16, 0.32, px, py + 0.16, pz, 0xB85D3B, 'wood');
addBall(gC, 0.22, px, py + 0.42, pz, C_SAGE, 'wood');
addBall(gC, 0.07, px - 0.08, py + 0.55, pz + 0.06, fCol, 'wood');
addBall(gC, 0.065, px + 0.09, py + 0.52, pz - 0.05, fCol, 'wood');
});
// 4. Tali & bendera segitiga kecil refs.flagsC berkibar di Bagian 3
const flagsC = [];
const flagLine = new THREE.Group();
flagLine.position.set(-2.2, 2.35, -1.55);
gC.add(flagLine);
addBox(flagLine, 3.2, 0.02, 0.02, 0, 0.12, 0, C_WOOD_DARK, 'wood', 0.005);
const flagPalette = [C_MINT, C_GOLD, C_CHILI, C_CREAM, C_MINT_DARK];
for (let f = 0; f < 9; f++) {
const fx = -1.4 + f * 0.35;
const fg = new THREE.Group();
fg.position.set(fx, 0.11, 0);
flagLine.add(fg);
addBox(fg, 0.22, 0.24, 0.02, 0, -0.12, 0, flagPalette[f % flagPalette.length], 'wood', 0.01);
fg.userData.phase = f * 0.55;
flagsC.push(fg);
}
refs.flagsC = flagsC;
// 5. Karung beras di samping warung (-2.15, 0, -1.95)
addBox(gC, 0.48, 0.56, 0.38, -2.15, 0.28, -1.95, 0xDFD3BE, 'wood', 0.12);
addBox(gC, 0.44, 0.48, 0.34, -2.22, 0.24, -1.52, 0xD4C5AC, 'wood', 0.11);
// 6. Tumpukan peti kayu buah (1.25, 0, -2.15)
addBox(gC, 0.58, 0.36, 0.46, 1.25, 0.18, -2.15, C_WOOD, 'wood', 0.03);
addBox(gC, 0.52, 0.32, 0.42, 1.25, 0.52, -2.15, 0xA36B49, 'wood', 0.03);
addBall(gC, 0.08, 1.15, 0.72, -2.12, 0xE67E22, 'wood');
addBall(gC, 0.08, 1.32, 0.72, -2.18, 0xE67E22, 'wood');
// 7. Bangku kayu kecil depan warung (-1.45, 0, -0.65)
addBox(gC, 0.75, 0.07, 0.32, -1.45, 0.36, -0.65, C_WOOD, 'wood', 0.02);
addBox(gC, 0.08, 0.34, 0.28, -1.72, 0.17, -0.65, C_WOOD_DARK, 'wood', 0.02);
addBox(gC, 0.08, 0.34, 0.28, -1.18, 0.17, -0.65, C_WOOD_DARK, 'wood', 0.02);
// 8. Teko & cangkir teh di bangku kayu
addCyl(gC, 0.09, 0.11, 0.2, -1.55, 0.49, -0.65, C_MINT_DARK, 'metal');
addCyl(gC, 0.045, 0.04, 0.09, -1.32, 0.44, -0.63, C_CREAM, 'wood');
// 9. Gentong air tanah liat + gayung di sudut kanan belakang (3.6, 0, -2.2)
addBall(gC, 0.34, 3.6, 0.32, -2.2, 0x9E5436, 'wood');
addCyl(gC, 0.24, 0.22, 0.12, 3.6, 0.62, -2.2, 0x8A462B, 'wood');
// 10. Lentera gantung warung (tidak emissive siang hari)
addCyl(gC, 0.08, 0.1, 0.22, -2.0, 1.98, -1.38, C_GOLD, 'metal');
// 11. Rumpun rumput sage pinggir batu
addBall(gC, 0.24, -4.3, 0.12, 1.4, C_SAGE, 'wood');
addBall(gC, 0.2, -4.05, 0.1, 1.6, 0x7A9676, 'wood');
addBall(gC, 0.25, 4.1, 0.12, 1.2, C_SAGE, 'wood');
// 12. Papan menu kecil kayu di dekat tiang kanan warung
addBox(gC, 0.42, 0.56, 0.05, 0.68, 0.46, -1.25, C_WOOD_DARK, 'wood', 0.02);
addBox(gC, 0.34, 0.44, 0.06, 0.68, 0.48, -1.24, 0x3A4742, 'wood', 0.015);
}
// =========================================================================
// SET D: DAPUR MALAM SYUKUR WARM TERANG (39.31s - 56.45s)
// =========================================================================
{
const D_CREAM = 0xF4F1EA;
const D_WALL = 0xEFE6D5;
const D_WOOD = 0x9C6944;
const D_WOOD_FLOOR = 0xB8875E;
const D_SAGE = 0x8FA88B;
const D_MINT = 0x7FC8B5;
const D_MINT_DARK = 0x1F7A6D;
const D_GOLD = 0xE9B44C;
const D_CHILI = 0xC0392B;
// Lantai kayu hangat + papan lantai
addBox(gD, 12.0, 0.24, 9.0, 0, -0.12, 0.3, D_WOOD_FLOOR, 'wood', 0.04);
for (let p = -5; p <= 5; p++) {
addBox(gD, 11.6, 0.02, 0.72, 0, 0.005, p * 0.78, p % 2 === 0 ? 0xC29269 : 0xAE7D54, 'wood', 0.01);
}
// Dinding krem hangat z=-3.2 + dinding samping kiri
addBox(gD, 12.0, 4.4, 0.24, 0, 2.2, -3.2, D_WALL, 'wood', 0.04);
addBox(gD, 0.24, 4.4, 8.6, -4.4, 2.2, 0.9, 0xEAE0CE, 'wood', 0.04);
// Lis plafon & lis lantai hangat
addBox(gD, 11.8, 0.16, 0.1, 0, 0.08, -3.06, D_WOOD, 'wood', 0.02);
addBox(gD, 11.8, 0.16, 0.12, 0, 4.25, -3.06, D_WOOD, 'wood', 0.02);
// Jendela kanan langit malam biru + bintang + bulan (x=2.35, y=2.15, z=-3.08)
const winGroup = new THREE.Group();
winGroup.position.set(2.35, 2.15, -3.08);
gD.add(winGroup);
// Bingkai jendela kayu
addBox(winGroup, 1.85, 1.65, 0.14, 0, 0, 0, D_WOOD, 'wood', 0.03);
// Langit malam biru
addBox(winGroup, 1.62, 1.42, 0.05, 0, 0, 0.02, 0x1B2B4B, 'wood', 0.01);
// Palang jendela
addBox(winGroup, 0.07, 1.46, 0.09, 0, 0, 0.05, D_WOOD, 'wood', 0.015);
addBox(winGroup, 1.66, 0.07, 0.09, 0, 0, 0.05, D_WOOD, 'wood', 0.015);
// Bulan sabit/purnama emissive lembut & bintang-bintang jendela
const moonMesh = addBall(winGroup, 0.16, 0.42, 0.36, 0.05, 0xFFF3C4, 'wood');
moonMesh.material = makeMat(0xFFF3C4, 'wood', {
emissive: 0xFFE38E,
emissiveIntensity: 0.75
});
const starsD = [];
const starOffsets = [
[-0.52, 0.44], [-0.22, 0.52], [-0.45, 0.18], [-0.15, -0.25],
[0.18, 0.48], [0.54, 0.14], [0.24, -0.32], [0.52, -0.42],
[-0.55, -0.45], [-0.18, 0.22]
];
starOffsets.forEach(([sx, sy], idx) => {
const st = addBall(winGroup, 0.026 + (idx % 2) * 0.01, sx, sy, 0.055, 0xFFF9DE, 'wood');
st.material = makeMat(0xFFF9DE, 'wood', {
emissive: 0xFFF2B2,
emissiveIntensity: 0.9
});
st.userData.phase = idx * 0.7;
starsD.push(st);
});
refs.starsD = starsD;
// Kabinet dapur sage di sisi kiri-belakang (-1.45, 0, -2.55)
const cabGroup = new THREE.Group();
cabGroup.position.set(-1.45, 0, -2.55);
gD.add(cabGroup);
addBox(cabGroup, 2.3, 0.92, 0.78, 0, 0.46, 0, D_SAGE, 'wood', 0.05);
addBox(cabGroup, 2.38, 0.09, 0.84, 0, 0.94, 0.02, D_CREAM, 'wood', 0.03);
// Panel pintu kabinet bawah
addBox(cabGroup, 0.68, 0.72, 0.04, -0.72, 0.46, 0.39, 0x7D9879, 'wood', 0.02);
addBox(cabGroup, 0.68, 0.72, 0.04, 0.0, 0.46, 0.39, 0x7D9879, 'wood', 0.02);
addBox(cabGroup, 0.68, 0.72, 0.04, 0.72, 0.46, 0.39, 0x7D9879, 'wood', 0.02);
// Kabinet gantung sage atas
addBox(cabGroup, 2.1, 0.72, 0.46, 0, 2.55, -0.14, D_SAGE, 'wood', 0.05);
addBox(cabGroup, 0.94, 0.58, 0.04, -0.5, 2.55, 0.1, 0x7D9879, 'wood', 0.02);
addBox(cabGroup, 0.94, 0.58, 0.04, 0.5, 2.55, 0.1, 0x7D9879, 'wood', 0.02);
// Kulkas mint sama seperti Set A di (0.55, 0, -1.9) pintu refs.fridgeDoorD awal tertutup
const fridgeD = new THREE.Group();
fridgeD.position.set(0.55, 0, -1.9);
gD.add(fridgeD);
(()=>{const _cs=contactShadow(0.88,0.3);_cs.position.set(0.55,0.01,-1.9);gD.add(_cs);})();
// Bodi luar kulkas mint (lebar 1.06, tinggi 2.18, dalam 0.94)
addBox(fridgeD, 1.06, 0.14, 0.94, 0, 0.07, 0, D_MINT_DARK, 'wood', 0.04);
addBox(fridgeD, 1.06, 0.16, 0.94, 0, 2.1, 0, D_MINT, 'wood', 0.06);
addBox(fridgeD, 1.06, 1.9, 0.12, 0, 1.1, -0.41, D_MINT, 'wood', 0.05);
addBox(fridgeD, 0.11, 1.9, 0.94, -0.475, 1.1, 0, D_MINT, 'wood', 0.05);
addBox(fridgeD, 0.11, 1.9, 0.94, 0.475, 1.1, 0, D_MINT, 'wood', 0.05);
// Sekat freezer atas
addBox(fridgeD, 0.86, 0.08, 0.82, 0, 1.56, 0.02, D_CREAM, 'wood', 0.02);
// Panel cahaya mint terang emissive di dalam kulkas refs.fridgeGlowD (tanpa lampu tambahan)
const fridgeGlowD = addBox(fridgeD, 0.82, 1.82, 0.04, 0, 1.1, -0.33, 0xD8FFF5, 'wood', 0.02);
fridgeGlowD.material = makeMat(0xD8FFF5, 'wood', {
emissive: 0x7FC8B5,
emissiveIntensity: 1.15
});
refs.fridgeGlowD = fridgeGlowD;
// Rak dalam kulkas + isi berlabel (susu, ayam, telur)
addBox(fridgeD, 0.84, 0.04, 0.72, 0, 1.14, 0.02, 0xE6F7F2, 'glass', 0.01);
addBox(fridgeD, 0.84, 0.04, 0.72, 0, 0.68, 0.02, 0xE6F7F2, 'glass', 0.01);
// Freezer es batu
addBox(fridgeD, 0.26, 0.18, 0.26, -0.2, 1.72, 0.06, 0xBCEEFF, 'glass', 0.04);
addBox(fridgeD, 0.26, 0.18, 0.26, 0.18, 1.72, 0.06, 0xBCEEFF, 'glass', 0.04);
// Rak tengah: botol susu + plat SUSU
addCyl(fridgeD, 0.052, 0.055, 0.28, -0.24, 1.3, 0.06, 0xFFFFFF, 'glass');
addCyl(fridgeD, 0.052, 0.055, 0.28, -0.09, 1.3, 0.06, 0xFFFFFF, 'glass');
const plateSusuD = makeLabelPlate('SUSU', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 0.38,
h: 0.15
});
plateSusuD.position.set(-0.16, 1.24, 0.32);
fridgeD.add(plateSusuD);
// Rak tengah kanan: wadah telur + plat TELUR
addBox(fridgeD, 0.34, 0.07, 0.28, 0.21, 1.2, 0.08, 0xF4E7D3, 'wood', 0.02);
addBall(fridgeD, 0.045, 0.14, 1.26, 0.08, 0xFFFBF2, 'wood');
addBall(fridgeD, 0.045, 0.26, 1.26, 0.08, 0xFFFBF2, 'wood');
const plateTelurD = makeLabelPlate('TELUR', {
bg: '#E9B44C',
ink: '#2B241D',
w: 0.38,
h: 0.15
});
plateTelurD.position.set(0.21, 1.24, 0.32);
fridgeD.add(plateTelurD);
// Rak bawah: nampan ayam + plat AYAM & sayur segar
addBox(fridgeD, 0.42, 0.07, 0.32, -0.14, 0.74, 0.08, 0xE2ECE9, 'metal', 0.02);
addBall(fridgeD, 0.11, -0.14, 0.83, 0.08, 0xF3C6A5, 'wood');
const plateAyamD = makeLabelPlate('AYAM', {
bg: '#C0392B',
ink: '#F4F1EA',
w: 0.38,
h: 0.15
});
plateAyamD.position.set(-0.14, 0.78, 0.33);
fridgeD.add(plateAyamD);
addBall(fridgeD, 0.09, 0.24, 0.79, 0.08, 0x4E8D57, 'wood');
// Pintu kulkas refs.fridgeDoorD awal tertutup (engsel kanan x=0.53, z=0.47)
const fridgeDoorD = new THREE.Group();
fridgeDoorD.position.set(0.53, 1.1, 0.47);
fridgeDoorD.rotation.y = 0;
fridgeD.add(fridgeDoorD);
refs.fridgeDoorD = fridgeDoorD;
addBox(fridgeDoorD, 1.06, 2.02, 0.1, -0.53, 0, 0.04, D_MINT, 'wood', 0.05);
// Garis pemisah pintu freezer & gagang logam
addBox(fridgeDoorD, 0.98, 0.03, 0.03, -0.53, 0.46, 0.09, D_MINT_DARK, 'wood', 0.01);
addBox(fridgeDoorD, 0.05, 0.34, 0.07, -0.94, 0.72, 0.11, 0xE5ECEA, 'metal', 0.02);
addBox(fridgeDoorD, 0.05, 0.52, 0.07, -0.94, 0.04, 0.11, 0xE5ECEA, 'metal', 0.02);
// Meja kayu kiri (-1.35, 0, 0.45) + gelas minuman dingin refs.coldGlassD
const tableD = new THREE.Group();
tableD.position.set(-1.35, 0, 0.45);
gD.add(tableD);
(()=>{const _cs=contactShadow(0.92,0.3);_cs.position.set(-1.35,0.01,0.45);gD.add(_cs);})();
addBox(tableD, 1.45, 0.09, 0.95, 0, 0.78, 0, D_WOOD, 'wood', 0.03);
const legOffsetsD = [
[-0.62, -0.38], [0.62, -0.38],
[-0.62, 0.38], [0.62, 0.38]
];
legOffsetsD.forEach(([lx, lz]) => {
addBox(tableD, 0.09, 0.76, 0.09, lx, 0.38, lz, 0x7A5032, 'wood', 0.02);
});
// Gelas minuman dingin refs.coldGlassD (grup origin di dasar y=0, diletakkan di atas meja y=0.825)
const coldGlassD = new THREE.Group();
coldGlassD.position.set(-1.12, 0.825, 0.52);
gD.add(coldGlassD);
refs.coldGlassD = coldGlassD;
// Silinder kaca luar + isi mint + kubus es + sedotan + plat DINGIN kecil
addCyl(coldGlassD, 0.075, 0.062, 0.24, 0, 0.12, 0, 0xE6F9FF, 'glass');
addCyl(coldGlassD, 0.065, 0.054, 0.17, 0, 0.095, 0, D_MINT, 'glass');
addBox(coldGlassD, 0.045, 0.045, 0.045, -0.02, 0.18, 0.01, 0xDCF7FF, 'glass', 0.01);
addBox(coldGlassD, 0.042, 0.042, 0.042, 0.025, 0.19, -0.015, 0xDCF7FF, 'glass', 0.01);
const straw = addCyl(coldGlassD, 0.009, 0.009, 0.28, 0.025, 0.18, 0.01, D_CHILI, 'wood');
straw.rotation.z = -0.22;
const plateDingin = makeLabelPlate('DINGIN', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 0.34,
h: 0.13
});
plateDingin.position.set(0, 0.11, 0.082);
coldGlassD.add(plateDingin);
// Piring buah & teko hangat di meja kiri
addCyl(tableD, 0.2, 0.15, 0.04, -0.32, 0.845, -0.1, D_CREAM, 'wood');
addBall(tableD, 0.065, -0.36, 0.89, -0.1, D_CHILI, 'wood');
addBall(tableD, 0.065, -0.26, 0.89, -0.08, D_GOLD, 'wood');
// Lampu gantung hangat emissive di atas tengah dapur
const pendantD = new THREE.Group();
pendantD.position.set(-0.35, 3.65, -0.4);
gD.add(pendantD);
addCyl(pendantD, 0.018, 0.018, 0.75, 0, 0.38, 0, 0x3A322C, 'metal');
addCyl(pendantD, 0.16, 0.36, 0.24, 0, 0, 0, D_GOLD, 'metal');
const bulbD = addBall(pendantD, 0.11, 0, -0.11, 0, 0xFFF2C2, 'wood');
bulbD.material = makeMat(0xFFF2C2, 'wood', {
emissive: 0xFFD26A,
emissiveIntensity: 1.25
});
// Jam dinding bulat di dinding krem (-0.35, 2.75, -3.05)
const clockD = new THREE.Group();
clockD.position.set(-0.35, 2.75, -3.05);
gD.add(clockD);
addCyl(clockD, 0.32, 0.32, 0.07, 0, 0, 0, D_WOOD, 'wood').rotation.x = Math.PI * 0.5;
addCyl(clockD, 0.26, 0.26, 0.08, 0, 0, 0.01, D_CREAM, 'wood').rotation.x = Math.PI * 0.5;
addBox(clockD, 0.025, 0.15, 0.02, 0, 0.06, 0.055, 0x2C2520, 'wood', 0.005);
addBox(clockD, 0.12, 0.025, 0.02, 0.05, 0, 0.055, D_CHILI, 'wood', 0.005);
// Pot tanaman sudut kiri-belakang (-3.45, 0, -2.35)
addCyl(gD, 0.26, 0.2, 0.42, -3.45, 0.21, -2.35, 0xB85D3B, 'wood');
addBall(gD, 0.32, -3.45, 0.58, -2.35, D_SAGE, 'wood');
addBall(gD, 0.24, -3.3, 0.74, -2.28, 0x7A9676, 'wood');
addBall(gD, 0.22, -3.58, 0.72, -2.42, 0x9BB597, 'wood');
// Karpet hangat di tengah lantai dapur (-0.2, 0.015, 0.55)
addBox(gD, 2.8, 0.03, 1.95, -0.2, 0.015, 0.55, 0xDFC7A7, 'wood', 0.02);
addBox(gD, 2.5, 0.035, 1.65, -0.2, 0.018, 0.55, 0xC99E72, 'wood', 0.02);
// Kasur mini godaan kanan-depan (1.9, 0, 1.6) dalam frame refs.bedD
const bedD = new THREE.Group();
bedD.position.set(1.18, 0, 0.85); bedD.scale.setScalar(0.85);
bedD.rotation.y = -0.28;
gD.add(bedD);
refs.bedD = bedD;
(()=>{const _cs=contactShadow(0.95,0.3);_cs.position.set(1.9,0.01,1.6);gD.add(_cs);})();
// Rangka kayu tipis + kasur krem 1.5 x 0.35 x 0.9
addBox(bedD, 1.56, 0.1, 0.96, 0, 0.05, 0, D_WOOD, 'wood', 0.03);
addBox(bedD, 1.5, 0.35, 0.9, 0, 0.24, 0, D_CREAM, 'wood', 0.08);
// Bantal putih di sisi kepala
addBox(bedD, 0.34, 0.14, 0.54, 0.46, 0.45, 0, 0xFFFFFF, 'wood', 0.06);
// Selimut sage di bagian kaki-tengah
addBox(bedD, 0.86, 0.38, 0.93, -0.28, 0.245, 0, D_SAGE, 'wood', 0.07);
addBox(bedD, 0.16, 0.39, 0.94, 0.12, 0.25, 0, 0xA4BDA0, 'wood', 0.05);
// Plat KASUR
const plateKasur = makeLabelPlate('KASUR', {
bg: '#1F7A6D',
ink: '#F4F1EA',
w: 0.68,
h: 0.22
});
plateKasur.position.set(-0.22, 0.24, 0.48);
bedD.add(plateKasur);
// NPC teman shirt emas berdiri kiri tersenyum (-2.15, 0, -0.35)
const friendD = makeHero({
shirt: D_GOLD,
pants: 0x3D5A6C,
skin: 0xE6B892,
hair: 0x2B211C
});
friendD.group.position.set(-2.15, 0, -0.35);
friendD.group.rotation.y = 0.55;
gD.add(friendD.group); friendD.setExpression("happy");
(()=>{const _cs=contactShadow(0.55,0.3);_cs.position.set(-2.15,0.01,-0.35);gD.add(_cs);})();
refs.friendD = friendD;
if(friendD.parts&&friendD.parts.shoulderL)friendD.parts.shoulderL.rotation.set(-0.55,0,0.18);
}
// __PART3__
const CARDS = [
['card-series', 0, 50.54, true],
['card-hook', 0, 5.70, false],
['card-susu', 5.70, 10.95, false],
['card-ayam', 10.95, 16.58, false],
['card-bakteri', 16.58, 22.57, false],
['card-batas', 22.57, 28.39, false],
['card-warung', 28.39, 33.81, false],
['card-kotakes', 33.81, 39.31, false],
['card-syukur', 39.31, 45.98, false],
['card-tanya', 45.98, 50.54, false],
['card-tease', 50.54, 56.45, false]
];
const HERO_EVENTS = [
// Koreografi gerak v5.1 (2026-12-12): antisipasi -> kaget asimetris ->
// gestur menjelaskan -> rileks. Tidak ada pose simetris ditahan lama.
{ t: -1.60, fn: () => { hero.teleport(-0.30, 0, 1.50, 0.30); hero.setExpression('surprised'); hero.setPose({upper:{x:0.10},chest:{x:0.06},neck:{x:0.10},head:{x:0.05},shoulderL:{x:0.25,z:-0.12},shoulderR:{x:0.25,z:0.12},elbowL:{x:-0.20},elbowR:{x:-0.20},hipL:{x:-0.18},hipR:{x:-0.18},kneeL:{x:0.28},kneeR:{x:0.28}}); } },
{ t: -1.15, fn: () => { hero.setPose({upper:{x:-0.06},chest:{x:-0.10},neck:{x:-0.18},head:{x:-0.12},shoulderL:{x:-1.95,z:-0.42,y:0.35},elbowL:{x:-0.62,y:-0.30},wristL:{x:-0.38,z:-0.18},hipL:{x:0.06},hipR:{x:-0.10},kneeL:{x:0.10},kneeR:{x:0.22}}); } },
{ t: -1.02, fn: () => { hero.setPose({shoulderR:{x:-1.68,z:0.55,y:-0.30},elbowR:{x:-0.85,y:0.35},wristR:{x:-0.50,z:0.22}}); } },
{ t: 0.35,  fn: () => { hero.walkTo({x:-0.35,z:0.95},{speed:1.05}); } },
{ t: 1.60,  fn: () => { hero.setPose({upper:{x:0.02},chest:{x:-0.04},neck:{x:-0.06},head:{x:-0.04,y:0.15},shoulderL:{x:-0.85,z:-0.35,y:0.25},shoulderR:{x:-1.25,z:0.30,y:-0.20},elbowL:{x:-0.70},elbowR:{x:-0.45},wristL:{x:-0.30},wristR:{x:-0.35}}); } },
{ t: 3.10,  fn: () => { hero.setPose({head:{y:-0.18},shoulderL:{x:-1.15,z:-0.28},shoulderR:{x:-0.70,z:0.38},elbowL:{x:-0.50},elbowR:{x:-0.80}}); } },
{ t: 4.40,  fn: () => { hero.setPose({upper:{x:0.06},chest:{x:0.03},head:{x:0.08,y:0},shoulderL:{x:-0.45,z:-0.20},shoulderR:{x:-0.55,z:0.22},elbowL:{x:-0.55},elbowR:{x:-0.40}}); } },
{ t: 5.70,  fn: () => { hero.setExpression('worried'); hero.setPose({upper:{x:0.04,z:0.03},chest:{x:0.05},neck:{x:0.08},head:{x:0.10},shoulderL:{x:-0.18,z:-0.14},shoulderR:{x:-0.28,z:0.16},elbowL:{x:-0.35},elbowR:{x:-0.50},hipL:{x:0},hipR:{x:0},kneeL:{x:0.06},kneeR:{x:0.06}}); } },
{ t: 6.20,  fn: () => { hero.walkTo({x:0.85,z:1.15},{speed:1.05}); } },
{ t: 8.60,  fn: () => { hero.setPose({shoulderR:{x:-0.85,z:0.25},elbowR:{x:-0.65},head:{y:0.20}}); } },
{ t: 10.00, fn: () => { hero.setPose({shoulderR:{x:-0.25,z:0.15},elbowR:{x:-0.40},head:{y:0}}); } },
{ t: 11.10, fn: () => { hero.walkTo({x:1.25,z:0.85},{speed:1.0}); hero.setPose({upper:{x:0.14},chest:{x:0.10},neck:{x:0.18},head:{x:0.28},shoulderL:{x:-0.55,z:-0.18},shoulderR:{x:-0.75,z:0.20},elbowL:{x:-0.45},elbowR:{x:-0.35},wristL:{x:-0.30},wristR:{x:-0.30}}); } },
{ t: 13.40, fn: () => { hero.setPose({upper:{x:0.08},head:{x:0.15,y:-0.15},shoulderL:{x:-0.95,z:-0.30},shoulderR:{x:-0.40,z:0.25},elbowL:{x:-0.40},elbowR:{x:-0.70}}); } },
{ t: 15.20, fn: () => { hero.setPose({upper:{x:0.04},chest:{x:0.02},head:{x:0.06,y:0},shoulderL:{x:-0.30,z:-0.15},shoulderR:{x:-0.35,z:0.16},elbowL:{x:-0.40},elbowR:{x:-0.45}}); } },
{ t: 16.60, fn: () => { hero.setExpression('surprised'); } },
{ t: 16.80, fn: () => { hero.teleport(118.6, 0, 1.9, 0.55); hero.setPose({upper:{x:0.08},chest:{x:0.04},head:{x:0.05},shoulderL:{x:0.20,z:-0.12},shoulderR:{x:0.20,z:0.12},elbowL:{x:-0.25},elbowR:{x:-0.25},hipL:{x:-0.15},hipR:{x:-0.15},kneeL:{x:0.24},kneeR:{x:0.24}}); } },
{ t: 17.15, fn: () => { hero.walkTo({x:119.35,z:1.05},{speed:1.1}); hero.setPose({upper:{x:-0.05},chest:{x:-0.09},neck:{x:-0.15},head:{x:-0.10},shoulderL:{x:-1.80,z:-0.48,y:0.32},elbowL:{x:-0.55,y:-0.28},wristL:{x:-0.35,z:-0.15},hipL:{x:0.05},hipR:{x:-0.08},kneeL:{x:0.08},kneeR:{x:0.18}}); } },
{ t: 17.28, fn: () => { hero.setPose({shoulderR:{x:-1.55,z:0.60,y:-0.28},elbowR:{x:-0.78,y:0.32},wristR:{x:-0.45,z:0.20}}); } },
{ t: 18.90, fn: () => { hero.setPose({upper:{x:0.02},chest:{x:-0.03},head:{x:-0.02,y:0.18},shoulderL:{x:-0.80,z:-0.38},shoulderR:{x:-1.20,z:0.32},elbowL:{x:-0.75},elbowR:{x:-0.50}}); } },
{ t: 20.40, fn: () => { hero.setPose({head:{y:-0.16},shoulderL:{x:-1.30,z:-0.30},shoulderR:{x:-0.65,z:0.40},elbowL:{x:-0.45},elbowR:{x:-0.85}}); } },
{ t: 21.80, fn: () => { hero.setPose({upper:{x:0.05},chest:{x:0.02},head:{x:0.06,y:0},shoulderL:{x:-0.40,z:-0.18},shoulderR:{x:-0.50,z:0.20},elbowL:{x:-0.50},elbowR:{x:-0.42}}); } },
{ t: 22.60, fn: () => { hero.walkTo({x:120.75,z:1.15},{speed:1.05}); hero.setPose({upper:{x:0.10},chest:{x:0.06},neck:{x:0.12},head:{x:0.14},shoulderL:{x:-0.65,z:-0.20},shoulderR:{x:-0.45,z:0.22},elbowL:{x:-0.70},elbowR:{x:-0.55}}); } },
{ t: 25.00, fn: () => { hero.setPose({head:{y:0.22},shoulderL:{x:-0.35,z:-0.15},shoulderR:{x:-0.95,z:0.28},elbowL:{x:-0.45},elbowR:{x:-0.50}}); } },
{ t: 26.80, fn: () => { hero.setPose({upper:{x:0.04},head:{x:0.05,y:0},shoulderL:{x:-0.25,z:-0.14},shoulderR:{x:-0.30,z:0.15},elbowL:{x:-0.38},elbowR:{x:-0.42}}); } },
{ t: 28.40, fn: () => { hero.setExpression('worried'); } },
{ t: 28.60, fn: () => { hero.teleport(240.2, 0, 1.8, -0.35); hero.setPose({upper:{x:0.03},chest:{x:0.02},head:{x:0.04},shoulderL:{x:-0.15,z:-0.13},shoulderR:{x:-0.20,z:0.14},elbowL:{x:-0.32},elbowR:{x:-0.38}}); hero.walkTo({x:239.45,z:0.95},{speed:1.1}); } },
{ t: 30.20, fn: () => { if (refs.basketC) hero.pickUp(refs.basketC, 3); } },
{ t: 33.00, fn: () => { hero.putDown(); } },
{ t: 33.55, fn: () => { hero.walkTo({x:240.55,z:1.15},{speed:1.05}); hero.setPose({upper:{x:0.06},head:{x:0.08},shoulderL:{x:-0.20,z:-0.14},shoulderR:{x:-0.25,z:0.15},elbowL:{x:-0.35},elbowR:{x:-0.40}}); } },
{ t: 34.60, fn: () => { hero.setPose({upper:{x:0.16},chest:{x:0.10},neck:{x:0.15},head:{x:0.22,y:-0.12},shoulderL:{x:-0.35,z:-0.16},shoulderR:{x:-0.90,z:0.24},elbowL:{x:-0.40},elbowR:{x:-0.55},wristR:{x:-0.35}}); } },
{ t: 36.60, fn: () => { hero.setPose({upper:{x:0.08},head:{x:0.10,y:0.15},shoulderL:{x:-0.75,z:-0.28},shoulderR:{x:-0.35,z:0.18},elbowL:{x:-0.50},elbowR:{x:-0.60}}); } },
{ t: 38.20, fn: () => { hero.setPose({upper:{x:0.04},chest:{x:0.02},head:{x:0.05,y:0},shoulderL:{x:-0.22,z:-0.14},shoulderR:{x:-0.28,z:0.15},elbowL:{x:-0.36},elbowR:{x:-0.40}}); } },
{ t: 39.30, fn: () => { hero.setExpression('happy'); } },
{ t: 39.50, fn: () => { hero.teleport(359.2, 0, 1.7, 0.38); hero.setPose({upper:{x:0.02,z:-0.02},chest:{x:0.01},head:{x:0.03},shoulderL:{x:-0.15,z:-0.13},shoulderR:{x:-0.20,z:0.14},elbowL:{x:-0.34},elbowR:{x:-0.40}}); } },
{ t: 40.30, fn: () => { hero.walkTo({x:359.55,z:0.95},{speed:1.0}); } },
{ t: 41.00, fn: () => { if (refs.coldGlassD) hero.pickUp(refs.coldGlassD, 0.3, {hand:'R'}); hero.setPose({shoulderL:{x:-0.35,z:-0.20},elbowL:{x:-0.55},head:{y:0.12}}); } },
{ t: 43.20, fn: () => { hero.setPose({head:{x:0.18,y:0.20},shoulderL:{x:-0.65,z:-0.28},elbowL:{x:-0.45}}); } },
{ t: 44.60, fn: () => { hero.setPose({head:{x:0.02,y:0},shoulderL:{x:-0.28,z:-0.15},elbowL:{x:-0.42}}); } },
{ t: 45.20, fn: () => { hero.hop(0.14); } },
{ t: 46.50, fn: () => { hero.walkTo({x:359.4,z:1.35},{speed:0.95}); hero.setPose({shoulderL:{x:-0.55,z:-0.24},elbowL:{x:-0.60},head:{y:-0.14}}); } },
{ t: 48.60, fn: () => { hero.setPose({shoulderL:{x:-0.30,z:-0.15},elbowL:{x:-0.40},head:{y:0.10}}); } },
{ t: 51.00, fn: () => { hero.walkTo({x:359.35,z:1.45},{speed:0.9}); hero.setPose({upper:{x:0.02,z:0.02},chest:{x:0.01},head:{x:0.02,y:0},shoulderL:{x:-0.22,z:-0.14},elbowL:{x:-0.38}}); } },
{ t: 53.40, fn: () => { hero.setPose({shoulderL:{x:-0.60,z:-0.26},elbowL:{x:-0.55},head:{y:-0.12}}); } },
{ t: 55.00, fn: () => { hero.setPose({shoulderL:{x:-0.28,z:-0.15},elbowL:{x:-0.42},head:{y:0}}); } }
];
const CAM_KEYS = [
{ t: 0.00, p: [-0.15, 1.60, 6.10], g: [0.30, 1.30, -0.70], fov: 42 },
{ t: 2.20, p: [-0.75, 1.54, 5.85], g: [0.15, 1.32, -0.55], fov: 42 },
{ t: 4.50, p: [0.35, 1.50, 5.60],  g: [0.05, 1.30, -0.50], fov: 42 },
{ t: 5.70, p: [0.6, 1.57, 5.90],  g: [0.45, 1.18, -0.20], fov: 42 },
{ t: 8.20, p: [1.35, 1.34, 4.85],  g: [0.85, 1.02, 0.15],  fov: 42 },
{ t: 10.95,p: [1.55, 1.40, 5.10],  g: [1.05, 1.00, 0.20],  fov: 42 },
{ t: 13.60,p: [1.85, 1.26, 4.45],  g: [1.25, 0.92, 0.35],  fov: 42 },
{ t: 16.20,p: [1.2, 1.77, 6.10],  g: [0.40, 1.35, -0.30], fov: 42 },
{ t: 16.60,p: [60.0, 4.20, 9.50],  g: [60.0, 2.10, 0.00],  fov: 46 },
{ t: 17.00,p: [118.4, 1.67, 6.20], g: [119.8, 1.15, 0.00], fov: 42 },
{ t: 19.20,p: [118.7, 1.34, 4.75], g: [119.65, 1.02, 0.35],fov: 42 },
{ t: 20.50,p: [118.55, 1.30, 4.45],g: [119.55, 1.00, 0.45],fov: 42 },
{ t: 22.57,p: [119.4, 1.54, 5.70], g: [120.3, 1.25, -0.20],fov: 42 },
{ t: 25.30,p: [121.3, 1.64, 5.20], g: [120.8, 1.38, -0.45],fov: 42 },
{ t: 28.00,p: [121.6, 1.60, 5.80], g: [120.6, 1.25, -0.20],fov: 42 },
{ t: 28.40,p: [180.0, 1.75, 5.40], g: [180.0, 1.25, 0.00], fov: 58 },
{ t: 28.80,p: [238.9, 1.62, 6.35], g: [240.1, 1.25, -0.30],fov: 42 },
{ t: 31.30,p: [238.4, 1.46, 5.35], g: [239.6, 1.12, 0.25], fov: 42 },
{ t: 33.81,p: [239.6, 1.56, 5.85], g: [240.5, 1.18, -0.10],fov: 42 },
{ t: 36.50,p: [241.3, 1.36, 4.70], g: [240.6, 0.98, 0.25], fov: 42 },
{ t: 38.90,p: [241.1, 1.67, 6.15], g: [240.3, 1.20, -0.20],fov: 42 },
{ t: 39.30,p: [300.0, 2.35, 6.80], g: [300.0, 1.40, 0.00], fov: 54 },
{ t: 39.70,p: [358.8, 1.64, 6.45], g: [359.8, 1.25, -0.35],fov: 42 },
{ t: 42.60,p: [358.4, 1.48, 5.25], g: [359.4, 1.18, 0.15], fov: 42 },
{ t: 45.98,p: [359.1, 1.60, 5.95], g: [359.8, 1.25, -0.15],fov: 42 },
{ t: 48.30,p: [360.2, 1.52, 5.60], g: [359.6, 1.22, 0.10], fov: 42 },
{ t: 50.54,p: [359.2, 1.58, 6.15], g: [360.1, 1.16, 0.15], fov: 42 },
{ t: 53.50,p: [358.9, 1.56, 6.35], g: [360.2, 1.12, 0.20], fov: 42 },
{ t: 56.45,p: [358.85, 1.54, 6.45], g: [360.25,1.10, 0.25], fov: 42 }
];
function evalCamera(t) {
let i = 0;
while (i < CAM_KEYS.length - 2 && t >= CAM_KEYS[i + 1].t) i++;
const a = CAM_KEYS[i];
const b = CAM_KEYS[i + 1];
const span = Math.max(1e-4, b.t - a.t);
const u = easeIO(clamp((t - a.t) / span, 0, 1));
const shakeX = (Math.sin(t * 7.3) * 0.6 + Math.cos(t * 13.1) * 0.4) * 0.01;
const shakeY = (Math.cos(t * 6.1) * 0.6 + Math.sin(t * 11.7) * 0.4) * 0.01;
const shakeZ = Math.sin(t * 8.9) * 0.008;
return {
px: lerp(a.p[0], b.p[0], u) + shakeX,
py: lerp(a.p[1], b.p[1], u) + shakeY,
pz: lerp(a.p[2], b.p[2], u) + shakeZ,
gx: lerp(a.g[0], b.g[0], u),
gy: lerp(a.g[1], b.g[1], u),
gz: lerp(a.g[2], b.g[2], u),
fov: lerp(a.fov, b.fov, u)
};
}
function updateCards(t) {
if (typeof document === 'undefined') return;
for (let i = 0; i < CARDS.length; i++) {
const [id, t0, t1, isSeries] = CARDS[i];
const el = document.getElementById(id);
if (!el) continue;
if (t < t0 || t >= t1) {
el.style.opacity = '0';
el.style.pointerEvents = 'none';
if (!isSeries) el.style.transform = 'scale(0.92)';
continue;
}
el.style.pointerEvents = 'auto';
if (isSeries) {
el.style.opacity = '1';
el.style.transform = 'scale(1)';
} else {
const fin = clamp((t - t0) / 0.18, 0, 1);
const fout = clamp((t1 - t) / 0.15, 0, 1);
const alpha = Math.min(fin, fout);
const sc = lerp(0.92, 1.0, easeIO(fin));
el.style.opacity = alpha.toFixed(3);
el.style.transform = `scale(${sc.toFixed(4)})`;
}
}
}
let _simT=-1.6,_evIdx=0,_lastT=NaN;
function replayHero(t){
const dt=1/30;
if(Number.isNaN(_lastT)||t<_lastT-0.001||t-_lastT>2){spawnHero();_simT=-1.6;_evIdx=0;}
while(_simT<=t+1e-6){
while(_evIdx<HERO_EVENTS.length&&HERO_EVENTS[_evIdx].t<=_simT+1e-6){HERO_EVENTS[_evIdx].fn();_evIdx++;}
hero.update(_simT);_simT+=dt;
}
_lastT=t;
const _fw=[[1.8,5.6],[7.4,10.8],[12.4,16.2],[18.6,22.4],[23.8,28.2],[34.4,38.8],[40.9,45.9],[47.5,56.45]];
if(_fw.some(w=>t>=w[0]&&t<=w[1])){const _p=hero.physicsState().pos;hero.faceTo({x:_p[0]+0.35,z:_p[1]+6});}
}
function updateRefs(t) {
// Set A: kulkas terbuka, genangan membesar, es menyusut, tetesan jatuh
if (refs.fridgeDoorA) {
const openA = 0.75 + 0.25 * ss(0.0, 1.2, t);
refs.fridgeDoorA.rotation.y = -openA * 1.48;
}
if (refs.puddleA) {
const pScale = lerp(0.22, 1.45, ss(0.0, 10.0, t));
refs.puddleA.scale.set(pScale, 1, pScale);
}
if (refs.iceCubesA) {
const cubes = Array.isArray(refs.iceCubesA) ? refs.iceCubesA : refs.iceCubesA.children;
const melt = ss(0.5, 15.5, t);
for (let i = 0; i < cubes.length; i++) {
const c = cubes[i];
if (!c) continue;
const sc = lerp(1.0, 0.28, clamp(melt * (0.85 + (i % 3) * 0.12), 0, 1));
c.scale.set(sc, sc * 0.78, sc);
c.rotation.z = Math.sin(t * 1.4 + i) * 0.18 * melt;
c.rotation.x = Math.cos(t * 1.1 + i * 1.7) * 0.14 * melt;
}
}
if (refs.dripsA) {
const drips = Array.isArray(refs.dripsA) ? refs.dripsA : refs.dripsA.children;
for (let i = 0; i < drips.length; i++) {
const d = drips[i];
if (!d) continue;
if (d.userData.baseY === undefined) d.userData.baseY = d.position.y;
const cycle = ((t * 1.35 + i * 0.31) % 1 + 1) % 1;
const dropDist = 0.85 * cycle * cycle;
d.position.y = d.userData.baseY - dropDist;
const s = Math.sin(cycle * Math.PI);
d.scale.set(0.75 + 0.35 * s, 0.8 + 0.65 * cycle, 0.75 + 0.35 * s);
}
}
// Set B: termometer naik 4->32C, bakteri membelah 2->4->8->16->24, jarum jam berputar cepat
if (refs.thermoColB) {
const rise = ss(16.6, 22.5, t);
refs.thermoColB.scale.y = lerp(0.18, 1.0, rise);
}
if (refs.bacteriaB) {
const list = Array.isArray(refs.bacteriaB) ? refs.bacteriaB : refs.bacteriaB.children;
const stages = [
{ t: 16.6, count: 2 },
{ t: 17.5, count: 4 },
{ t: 18.6, count: 8 },
{ t: 19.8, count: 16 },
{ t: 21.0, count: 24 }
];
let targetCount = 2;
for (let s = 0; s < stages.length; s++) {
if (t >= stages[s].t) targetCount = stages[s].count;
}
for (let i = 0; i < list.length; i++) {
const b = list[i];
if (!b) continue;
if (i >= targetCount) {
b.visible = false;
continue;
}
b.visible = true;
let spawnT = 16.6;
if (i >= 16) spawnT = 21.0;
else if (i >= 8) spawnT = 19.8;
else if (i >= 4) spawnT = 18.6;
else if (i >= 2) spawnT = 17.5;
const age = Math.max(0, t - spawnT);
const pop = age < 0.35
? 1 - Math.exp(-age * 11) * Math.cos(age * 18)
: 1;
const pulse = 1 + 0.08 * Math.sin(t * 7.5 + i * 0.9);
const sc = Math.max(0.001, pop * pulse);
b.scale.set(sc, sc, sc);
b.rotation.y = t * 1.2 + i * 0.5;
}
}
if (refs.clockHandsB) {
const spin = ss(22.6, 28.0, t);
const angle = spin * Math.PI * 12;
if (refs.clockHandsB.minute && refs.clockHandsB.hour) {
refs.clockHandsB.minute.rotation.z = -angle;
refs.clockHandsB.hour.rotation.z = -angle / 12;
} else if (Array.isArray(refs.clockHandsB)) {
if (refs.clockHandsB[0]) refs.clockHandsB[0].rotation.z = -angle / 12;
if (refs.clockHandsB[1]) refs.clockHandsB[1].rotation.z = -angle;
} else {
refs.clockHandsB.rotation.z = -angle;
}
}
// Set C: bendera warung berkibar, kotak es terbuka & es menyusut pelan, tetesan jatuh
if (refs.flagsC) {
const flags = Array.isArray(refs.flagsC) ? refs.flagsC : refs.flagsC.children;
for (let i = 0; i < flags.length; i++) {
const f = flags[i];
if (!f) continue;
f.rotation.z = Math.sin(t * 5.2 + i * 0.85) * 0.16;
f.rotation.x = Math.cos(t * 4.1 + i * 0.6) * 0.08;
}
}
if (refs.iceboxDoorC) {
const lid = ss(33.9, 34.8, t);
refs.iceboxDoorC.rotation.x = -lid * 1.35;
}
if (refs.iceBlockC) {
const shrink = ss(33.8, 39.3, t);
const sc = lerp(1.0, 0.72, shrink);
refs.iceBlockC.scale.set(sc, lerp(1.0, 0.64, shrink), sc);
}
if (refs.dripPanC) {
const fill = ss(28.5, 39.3, t);
refs.dripPanC.scale.set(1, lerp(0.3, 1.0, fill), 1);
}
if (refs.dripsC) {
const drips = Array.isArray(refs.dripsC) ? refs.dripsC : refs.dripsC.children;
for (let i = 0; i < drips.length; i++) {
const d = drips[i];
if (!d) continue;
if (d.userData.baseY === undefined) d.userData.baseY = d.position.y;
const cycle = ((t * 1.15 + i * 0.43) % 1 + 1) % 1;
d.position.y = d.userData.baseY - 0.55 * cycle * cycle;
const s = Math.sin(cycle * Math.PI);
d.scale.set(0.8 + 0.25 * s, 0.8 + 0.5 * cycle, 0.8 + 0.25 * s);
}
}
// Set D: pintu kulkas malam membuka, cahaya dingin meningkat, bintang berkelip, bantal kasur mini memantul
if (refs.fridgeDoorD) {
const openD = ss(39.6, 40.6, t);
refs.fridgeDoorD.rotation.y = -openD * 1.42;
}
if (refs.fridgeGlowD) {
const glow = ss(39.6, 41.2, t);
const pulse = 0.15 * Math.sin(t * 3.4) * glow;
if (refs.fridgeGlowD.material && 'emissiveIntensity' in refs.fridgeGlowD.material) {
refs.fridgeGlowD.material.emissiveIntensity = lerp(0.15, 1.85, glow) + pulse;
} else if ('intensity' in refs.fridgeGlowD) {
refs.fridgeGlowD.intensity = lerp(0.1, 2.4, glow) + pulse;
}
}
if (refs.starsD) {
const stars = Array.isArray(refs.starsD) ? refs.starsD : refs.starsD.children;
for (let i = 0; i < stars.length; i++) {
const st = stars[i];
if (!st) continue;
const tw = 0.72 + 0.35 * Math.sin(t * 4.2 + i * 1.37);
st.scale.set(tw, tw, tw);
}
}
if (refs.bedD) {
if (refs.bedD.userData.baseY === undefined) refs.bedD.userData.baseY = refs.bedD.position.y;
const active = ss(50.6, 51.3, t);
const bounce = Math.abs(Math.sin(Math.max(0, t - 50.6) * 4.5)) * 0.045 * active;
refs.bedD.position.y = refs.bedD.userData.baseY + bounce;
refs.bedD.scale.y = 1 + bounce * 1.6;
}
}
function applyFrame(rawT) {
const t = clamp(rawT, 0, TOTAL);
replayHero(t);
updateRefs(t);
updateCards(t);
const camState = evalCamera(t);
window.__focusX = camState.gx;
window.__focusZ = camState.gz;
const app = window.__app;
if (app && app.camera && app.controls) {
app.camera.position.set(camState.px, camState.py, camState.pz);
app.controls.target.set(camState.gx, camState.gy, camState.gz);
app.camera.lookAt(app.controls.target);
if (Math.abs(app.camera.fov - camState.fov) > 1e-3) {
app.camera.fov = camState.fov;
app.camera.updateProjectionMatrix();
} else {
app.camera.updateProjectionMatrix();
}
}
}
function recordFrame(tt) {
applyFrame(tt + TOFF);
}
let startTime = null;
function update(now) {
if (startTime === null) startTime = now;
const elapsed = Math.max(0, (now - startTime) * 0.001);
applyFrame(elapsed % TOTAL);
}
window.__physicsReport = {
heroApi: 'walkTo/setPose/pickUp/hop/teleport',
bacteriaMax: 24,
thermo: '4->32C'
};
return {
group: root,
recordFrame,
update
};
}
