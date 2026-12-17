// Seri Waktu #1 "Sehari Cuma 12 Jam" — kit v5.1 clay diorama.
// Langit terbelah matahari/bulan (concept art design/), jam raksasa berputar,
// matahari turun selama hook. Theatre.js kamera+plat, Effekseer payoff.
// Semua gerak deterministik fungsi t; recordFrame(tt)=applyFrame(tt+TOFF).
import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';

export function buildScene() {
  const TOTAL = 60.1;
  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
  const group = new THREE.Group();
  const gA = new THREE.Group(), gB = new THREE.Group(), gC = new THREE.Group(), gD = new THREE.Group();
  gB.position.x = 120; gC.position.x = 240; gD.position.x = 360;
  group.add(gA, gB, gC, gD);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let seed = 20261217;
  const rng = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function box(p, w, h, d, x, y, z, c, kind = 'wood', r = 0.04) {
    const m = new THREE.Mesh(roundedBox(w, h, d, r, 3), makeMat(kind, c));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  function ball(p, r, x, y, z, c, kind = 'toy') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), makeMat(kind, c));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  function cyl(p, rt, rb, h, x, y, z, c, kind = 'wood') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), makeMat(kind, c));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  function plate(p, text, x, y, z, w = 0.95, opts = {}) {
    const m = makeLabelPlate(text, { w, h: w * 0.52, bg: opts.bg || '#E9B44C', ink: opts.ink || '#4A2E12', title: opts.title || null });
    m.position.set(x, y, z); if (opts.ry) m.rotation.y = opts.ry; p.add(m); return m;
  }
  function tree(p, x, z, s = 1, c = '#8FA88B') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
    cyl(g, 0.13, 0.2, 1.25, 0, 0.62, 0, '#7B5438');
    ball(g, 0.75, 0, 1.6, 0, c); ball(g, 0.52, -0.45, 1.35, 0.2, '#7E997A'); ball(g, 0.48, 0.45, 1.42, -0.15, '#9BB597');
    return g;
  }
  function house(p, x, z, s = 1, wall = '#F0E4CC', roof = '#C65A3A') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
    box(g, 2.1, 1.7, 1.8, 0, 0.85, 0, wall, 'wall', 0.06);
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.05, 4), makeMat('toy', roof));
    r.position.y = 2.22; r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.88); r.castShadow = true; g.add(r);
    box(g, 0.52, 1.0, 0.08, -0.35, 0.5, 0.92, '#8A5A33');
    box(g, 0.5, 0.5, 0.08, 0.5, 1.05, 0.92, '#FFE9A8', 'glass');
    box(g, 0.34, 0.75, 0.34, 0.68, 2.35, -0.35, '#B08968');
    return g;
  }
  function ground(p, c = '#A8C686') {
    const gnd = cyl(p, 6.4, 6.9, 0.5, 0, -0.26, -0.6, c, 'floor'); gnd.castShadow = false;
    box(p, 1.35, 0.07, 7.5, 0, 0.02, 0.9, '#E8D8AE', 'floor', 0.03).castShadow = false;
    for (let i = 0; i < 26; i++) ball(p, 0.04 + rng() * 0.035, -4.6 + rng() * 9.2, 0.07, -3.4 + rng() * 6.4, ['#FF8FAB', '#FFD166', '#F4F1EA'][i % 3]);
  }
  function lamp(p, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    cyl(g, 0.05, 0.09, 2.6, 0, 1.3, 0, '#363B42', 'metal');
    const bulb = ball(g, 0.17, 0, 2.72, 0, '#FFF1C1', 'glass');
    bulb.material = new THREE.MeshStandardMaterial({ color: '#FFF1C1', emissive: '#F5C45E', emissiveIntensity: 0.9, roughness: 0.3 });
    box(g, 0.42, 0.07, 0.42, 0, 2.92, 0, '#2B3036', 'metal', 0.02);
    return g;
  }
  function backdrop(p, x, c) {
    const m = box(p, 7.5, 7.5, 0.25, x, 3.1, -5.2, c, 'wall', 0.08);
    m.castShadow = false; return m;
  }
  function cloud(p, x, y, z, c, s = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g);
    ball(g, 0.42, 0, 0, 0, c, 'cloth').scale.set(1.5, 0.62, 0.7);
    ball(g, 0.3, 0.45, 0.08, 0, c, 'cloth').scale.set(1.3, 0.6, 0.7);
    ball(g, 0.28, -0.45, 0.05, 0, c, 'cloth').scale.set(1.3, 0.6, 0.7);
    return g;
  }
  const npcs = [];
  function npc(p, x, z, shirt, ry = 0, s = 0.92) {
    const h = makeHero({ shirt, skin: PALETTE.skin, hair: '#3A2A20', pants: '#5A6B72', blinkSeed: 3 + npcs.length * 7 });
    h.group.position.set(x, 0, z); h.group.rotation.y = ry; h.group.scale.setScalar(s);
    const sh = contactShadow(0.7, 0.3); sh.position.y = 0.005; h.group.add(sh);
    p.add(h.group); npcs.push(h); return h;
  }

  // ================= SET A: Rumah fajar terbelah =================
  ground(gA, '#8FB573');
  backdrop(gA, -3.75, '#F2A65A');            // kiri fajar oranye
  backdrop(gA, 3.75, '#232C5E');             // kanan malam indigo
  const sunA = ball(gA, 0.8, -2.65, 2.9, -4.55, '#FFB347');
  sunA.material = new THREE.MeshStandardMaterial({ color: '#FFB347', emissive: '#F58A2E', emissiveIntensity: 0.75, roughness: 0.5 });
  const moonA = ball(gA, 0.52, 2.95, 4.25, -4.55, '#F4E8C8');
  ball(gA, 0.45, 3.25, 4.42, -4.42, '#232C5E', 'wall').castShadow = false; // sabit
  for (let i = 0; i < 14; i++) ball(gA, 0.045 + rng() * 0.04, 0.6 + rng() * 5.6, 3.2 + rng() * 3.0, -4.9, '#FFF3C4', 'glass').castShadow = false;
  cloud(gA, -3.4, 4.6, -4.4, '#F7C59F', 1.1); cloud(gA, 2.2, 3.6, -4.4, '#4A5AA8', 0.9); cloud(gA, -1.2, 5.3, -4.5, '#F7C59F', 0.8);
  house(gA, -2.9, -2.6, 1.05); house(gA, 4.1, -3.1, 0.8, '#D9D2E8', '#4A5AA8');
  tree(gA, -4.5, -1.2, 1.1); tree(gA, 4.6, -1.3, 0.95, '#5A7A8B');
  lamp(gA, 3.3, 1.7);
  // jam raksasa tengah-belakang
  const clockA = new THREE.Group(); clockA.position.set(0.35, 3.05, -3.4); gA.add(clockA);
  const face = cyl(clockA, 1.55, 1.55, 0.28, 0, 0, 0, '#F4E8C8', 'toy'); face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 12, 48), makeMat('toy', '#C65A3A'));
  rim.castShadow = true; clockA.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    box(clockA, 0.09, 0.26, 0.06, Math.sin(a) * 1.28, Math.cos(a) * 1.28, 0.17, '#8A5A33', 'toy', 0.02).rotation.z = -a;
  }
  const hourHand = new THREE.Group(); hourHand.position.z = 0.2; clockA.add(hourHand);
  box(hourHand, 0.13, 0.85, 0.05, 0, 0.34, 0, '#2B3A8F', 'toy', 0.02);
  const minHand = new THREE.Group(); minHand.position.z = 0.24; clockA.add(minHand);
  box(minHand, 0.09, 1.25, 0.05, 0, 0.5, 0, '#C0392B', 'toy', 0.02);
  ball(clockA, 0.14, 0, 0, 0.26, '#E9B44C', 'metal');
  cyl(gA, 0.09, 0.12, 1.6, 0.35, 0.8, -3.45, '#7B5438');
  plate(gA, '12 JAM', 0.35, 1.18, -3.1, 1.05, { bg: '#2B3A8F', ink: '#F4F1EA' });
  // meja sarapan kanan
  const tableA = new THREE.Group(); tableA.position.set(1.8, 0, -0.55); gA.add(tableA);
  box(tableA, 1.5, 0.09, 1.0, 0, 0.78, 0, '#7FA8C9', 'cloth', 0.03);
  for (const [lx, lz] of [[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]]) cyl(tableA, 0.045, 0.045, 0.78, lx, 0.39, lz, '#7B5438');
  const plateFood = cyl(tableA, 0.34, 0.26, 0.07, -0.25, 0.87, 0, '#F4F1EA', 'toy');
  ball(tableA, 0.2, -0.25, 0.98, 0, '#FFF8EC', 'cloth').scale.set(1, 0.62, 1); // nasi
  ball(tableA, 0.11, 0.28, 0.9, 0.15, '#F5A623').scale.set(1, 0.45, 1);          // telur
  cyl(tableA, 0.11, 0.09, 0.2, 0.45, 0.93, -0.25, '#C65A3A', 'toy');              // mug
  plate(gA, 'SARAPAN', 1.8, 1.45, -0.5, 0.95, { bg: '#F4F1EA', ink: '#2B3A8F' });
  // alarm depan-kiri
  const alarm = new THREE.Group(); alarm.position.set(-1.4, 0, 1.0); gA.add(alarm);
  const alarmBody = cyl(alarm, 0.42, 0.42, 0.18, 0, 0.48, 0, '#C0392B', 'toy'); alarmBody.rotation.x = Math.PI / 2;
  const alarmFace = cyl(alarm, 0.34, 0.34, 0.05, 0, 0.48, 0.1, '#F4E8C8', 'toy'); alarmFace.rotation.x = Math.PI / 2;
  ball(alarm, 0.13, -0.34, 0.92, 0, '#E9B44C', 'metal'); ball(alarm, 0.13, 0.34, 0.92, 0, '#E9B44C', 'metal');
  box(alarm, 0.05, 0.26, 0.04, 0, 0.58, 0.14, '#2B3A8F', 'toy', 0.01);
  cyl(alarm, 0.035, 0.035, 0.22, -0.25, 0.08, 0, '#363B42', 'metal').rotation.z = 0.3;
  cyl(alarm, 0.035, 0.035, 0.22, 0.25, 0.08, 0, '#363B42', 'metal').rotation.z = -0.3;
  npc(gA, -3.4, 0.6, '#C98A5A', 0.7);
  const plat731 = plate(gA, '731x TERBIT', 1.9, 3.55, -3.2, 1.55, { bg: '#2B3A8F', ink: '#F4F1EA' });
  plat731.scale.setScalar(0.001);

  // ================= SET B: Bilah tidur =================
  ground(gB, '#93B877');
  backdrop(gB, -3.75, '#A8D8EA'); backdrop(gB, 3.75, '#232C5E');
  ball(gB, 0.7, -3.2, 4.4, -4.55, '#FFD166').material =
    new THREE.MeshStandardMaterial({ color: '#FFD166', emissive: '#F5A623', emissiveIntensity: 0.7, roughness: 0.5 });
  ball(gB, 0.5, 3.5, 4.5, -4.55, '#F4E8C8');
  ball(gB, 0.43, 3.8, 4.66, -4.42, '#232C5E', 'wall').castShadow = false;
  cloud(gB, -2.0, 5.2, -4.4, '#F4F1EA', 0.9); cloud(gB, 2.0, 3.4, -4.4, '#4A5AA8', 0.8);
  tree(gB, -4.5, -1.4, 1.0); tree(gB, 4.6, -1.2, 0.9, '#5A7A8B');
  lamp(gB, -3.2, 1.7);
  plate(gB, '6 JAM TERANG', -1.85, 3.15, -3.6, 1.35, { bg: '#E9B44C', ink: '#4A2E12' });
  plate(gB, '6 JAM GELAP', 1.85, 3.15, -3.6, 1.35, { bg: '#2B3A8F', ink: '#F4F1EA' });
  // ranjang kiri
  const bed = new THREE.Group(); bed.position.set(-1.95, 0, -1.15); bed.rotation.y = 0.25; gB.add(bed);
  box(bed, 2.3, 0.35, 1.25, 0, 0.35, 0, '#7B5438');
  box(bed, 2.15, 0.28, 1.12, 0, 0.66, 0, '#7FA8C9', 'cloth', 0.07);
  box(bed, 0.55, 0.2, 0.8, -0.75, 0.86, 0, '#F4F1EA', 'cloth', 0.08);
  box(bed, 0.14, 1.05, 1.25, -1.18, 0.75, 0, '#8A5A33');
  plate(gB, 'TIDUR 8 JAM', -1.6, 1.75, -1.05, 1.25, { bg: '#2B3A8F', ink: '#F4F1EA' });
  // bilah 12 jam tengah-belakang: 8 biru + 4 emas
  const barBlocks = [];
  for (let i = 0; i < 12; i++) {
    const b = box(gB, 0.34, 0.62, 0.34, -1.87 + i * 0.34, 2.15, -2.9, i < 8 ? '#4361EE' : '#E9B44C', 'toy', 0.05);
    b.scale.setScalar(0.001); barBlocks.push(b);
  }
  plate(gB, 'SEHARI = 12 KOTAK', 0, 2.85, -2.85, 1.7, { bg: '#F4F1EA', ink: '#2B3A8F' });
  // gedung kantor kanan
  const office = new THREE.Group(); office.position.set(2.15, 0, -1.7); gB.add(office);
  box(office, 1.7, 2.6, 1.4, 0, 1.3, 0, '#B8C4CE', 'wall', 0.05);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    box(office, 0.34, 0.4, 0.06, -0.5 + c * 0.5, 0.65 + r * 0.55, 0.72, (r + c) % 2 ? '#FFE9A8' : '#7FA8C9', 'glass', 0.02);
  plate(gB, 'KERJA 8 JAM', 1.9, 3.0, -1.55, 1.3, { bg: '#C0392B', ink: '#F4F1EA' });
  const platMuat = plate(gB, 'TIDAK MUAT!', 0.45, 1.35, -1.9, 1.35, { bg: '#C0392B', ink: '#F4F1EA' });
  platMuat.scale.setScalar(0.001);
  npc(gB, 3.7, 0.7, '#4A7C9B', -0.8); npc(gB, -3.6, 0.9, '#7E997A', 0.6);

  // ================= SET C: Globe khatulistiwa + timbangan =================
  ground(gC, '#A9B184');
  backdrop(gC, -3.75, '#7FB2D9'); backdrop(gC, 3.75, '#5A8AC9');
  cloud(gC, -3.0, 5.0, -4.4, '#F4F1EA', 1.0); cloud(gC, 3.2, 4.2, -4.4, '#EAF2FA', 0.85);
  tree(gC, -4.5, -1.5, 0.95); tree(gC, 4.6, -2.8, 0.9);
  lamp(gC, 3.8, 1.8);
  const globe = new THREE.Group(); globe.position.set(-0.85, 1.95, -2.3); gC.add(globe);
  ball(globe, 1.3, 0, 0, 0, '#2A7FB8');
  const landSpots = [[-0.7, 0.75, 1.05, 0.55], [0.55, 0.95, 0.95, 0.45], [0.15, -0.55, 1.25, 0.5], [-1.05, -0.25, 0.9, 0.42], [1.0, 0.1, 0.95, 0.4], [-0.25, 1.25, 0.6, 0.38]];
  for (const [lx, ly, lz, lr] of landSpots) ball(globe, lr, lx, ly, lz, '#6FA86B', 'cloth').scale.set(1, 0.75, 0.45);
  const equator = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.07, 10, 64), makeMat('metal', '#E9B44C'));
  equator.rotation.x = Math.PI / 2 - 0.28; equator.castShadow = true; globe.add(equator);
  cyl(gC, 0.08, 0.14, 0.75, -0.85, 0.37, -2.3, '#7B5438');
  plate(gC, 'KHATULISTIWA', -0.85, 0.9, -1.55, 1.35, { bg: '#E9B44C', ink: '#4A2E12' });
  const platSpeed = plate(gC, '3.350 KM/JAM', -0.85, 3.7, -2.5, 1.65, { bg: '#2B3A8F', ink: '#F4F1EA' });
  // garis kecepatan
  const speedLines = [];
  for (let i = 0; i < 6; i++) {
    const s = box(gC, 0.85, 0.07, 0.07, -3.4 + (i % 3) * 0.5, 1.3 + Math.floor(i / 3) * 1.5, -1.15, '#F4F1EA', 'toy', 0.03);
    speedLines.push(s);
  }
  // timbangan kanan
  const scaleG = new THREE.Group(); scaleG.position.set(1.95, 0, -1.35); gC.add(scaleG);
  box(scaleG, 1.35, 0.22, 1.15, 0, 0.11, 0, '#5A6B72', 'metal', 0.06);
  box(scaleG, 1.1, 0.1, 0.9, 0, 0.27, 0, '#8FA3AD', 'metal', 0.04);
  box(scaleG, 0.85, 0.95, 0.18, 0, 0.85, -0.42, '#363B42', 'metal', 0.05);
  const plat70 = plate(gC, '70 KG', 1.95, 1.62, -1.72, 1.1, { bg: '#F4F1EA', ink: '#363B42' });
  const plat693 = plate(gC, '69,3 KG', 1.95, 1.62, -1.72, 1.25, { bg: '#2A9D8F', ink: '#F4F1EA' });
  plat693.scale.setScalar(0.001);
  plate(gC, 'TIMBANGAN', 1.95, 0.62, -0.72, 1.0, { bg: '#F4F1EA', ink: '#2B3A8F' });
  npc(gC, 3.9, 0.5, '#C98A5A', -0.7); npc(gC, -3.7, 0.8, '#8A6BA8', 0.6);

  // ================= SET D: Teras Bulan =================
  ground(gD, '#A8A06E');
  backdrop(gD, -3.75, '#F2A65A'); backdrop(gD, 3.75, '#2B3A8F');
  const moonD = ball(gD, 0.85, 1.85, 3.75, -4.5, '#F4E8C8');
  ball(gD, 0.2, 1.85, 4.22, -3.72, '#E3D3AC', 'cloth').scale.set(1, 1, 0.35);
  ball(gD, 0.15, 2.45, 3.7, -3.7, '#E3D3AC', 'cloth').scale.set(1, 1, 0.35);
  for (let i = 0; i < 12; i++) ball(gD, 0.04 + rng() * 0.035, 0.8 + rng() * 5.2, 3.4 + rng() * 2.8, -4.9, '#FFF3C4', 'glass').castShadow = false;
  cloud(gD, -3.2, 4.7, -4.4, '#F7C59F', 1.0); cloud(gD, 0.6, 5.4, -4.5, '#8A9AD9', 0.8);
  house(gD, -3.4, -3.0, 1.1, '#F0DFC4', '#B85A44'); house(gD, 4.0, -3.3, 0.85, '#D9D2E8', '#4A5AA8');
  tree(gD, -4.5, -1.3, 1.05, '#7E997A'); tree(gD, 4.6, -1.2, 0.9, '#5A7A8B');
  lamp(gD, -2.9, 1.5); lamp(gD, 3.1, 1.7);
  box(gD, 3.6, 0.22, 2.2, 0, 0.11, -0.9, '#C9B896', 'floor', 0.05);
  const plat187 = plate(gD, '18,7 JAM', -1.1, 2.5, -2.4, 1.35, { bg: '#2B3A8F', ink: '#F4F1EA', title: 'SEHARI DULU' });
  const plat382 = plate(gD, '3,82 CM/TAHUN', 0.85, 3.0, -2.9, 1.55, { bg: '#E9B44C', ink: '#4A2E12', title: 'BULAN MENJAUH' });
  cyl(gD, 0.045, 0.06, 1.9, -1.1, 0.95, -2.45, '#7B5438');
  cyl(gD, 0.045, 0.06, 2.4, 0.85, 1.2, -2.95, '#7B5438');
  // mug kopi untuk pickUp + ranjang mini godaan
  const mugD = new THREE.Group(); mugD.position.set(1.3, 0.22, -0.5); mugD.scale.setScalar(0.72); gD.add(mugD);
  cyl(mugD, 0.17, 0.14, 0.3, 0, 0.15, 0, '#C65A3A', 'toy');
  ball(mugD, 0.13, 0, 0.31, 0, '#5A3A2A', 'toy').scale.set(1, 0.3, 1);
  const platTease = plate(gD, 'TIDAK MENGANTUK?', 0, 1.95, -2.2, 1.8, { bg: '#2B3A8F', ink: '#F4F1EA' });
  platTease.scale.setScalar(0.001);
  npc(gD, -2.6, 0.5, '#7E997A', 0.6); npc(gD, 2.8, 0.7, '#C98A5A', -0.6);

  // ================= HERO =================
  const hero = makeHero({ shirt: PALETTE.heroShirt, skin: PALETTE.skin, hair: PALETTE.hair, pants: PALETTE.denim, blinkSeed: 7 });
  const hsh = contactShadow(0.78, 0.35); hsh.position.y = 0.005; hero.group.add(hsh);
  group.add(hero.group);

  const ACTIONS = [
    [-1.55, () => { hero.teleport(-0.1, 0, 1.5, 0.2); hero.setExpression('surprised');
      hero.setPose({ shoulderR: { x: -1.3, z: -0.32 }, elbowR: { x: -0.35 }, shoulderL: { x: -0.45, z: 0.52 }, head: { x: -0.12, z: 0.07 } }); }],
    [1.8, () => hero.setPose({ shoulderL: { x: -1.6, z: 0.34 }, elbowL: { x: -0.22 }, shoulderR: { x: -0.4, z: -0.55 }, head: { z: -0.07 } })],
    [3.6, () => hero.hop(0.14)],
    [5.6, () => { hero.setExpression('worried'); hero.walkTo({ x: 1.35, z: 0.55 }, { speed: 1.5 });
      hero.setPose({ upper: { x: 0.18 }, shoulderR: { x: -0.6 }, shoulderL: { x: 0.3 } }); }],
    [7.4, () => { hero.faceTo({ x: 2.15, z: -0.55 }); hero.setPose({ shoulderR: { x: -1.15, z: -0.25 }, elbowR: { x: -0.5 }, shoulderL: { x: -0.35, z: 0.45 } }); }],
    [9.6, () => { hero.setExpression('surprised'); hero.walkTo({ x: 0.25, z: 1.3 }, { speed: 1.25 }); }],
    [11.2, () => hero.setPose({ shoulderL: { x: -1.95, z: 0.38 }, elbowL: { x: -0.28 }, shoulderR: { x: -0.55, z: -0.6 }, head: { x: -0.14, z: 0.06 } })],
    [13.2, () => hero.hop(0.13)],
    [14.6, () => { hero.teleport(118.3, 0, 1.85, 0.45); hero.setExpression('normal');
      hero.setPose({ shoulderR: { x: -1.05, z: -0.3 }, shoulderL: { x: -0.3, z: 0.42 } }); }],
    [16.8, () => { hero.walkTo({ x: 119.6, z: 1.05 }, { speed: 0.95 }); }],
    [19.2, () => hero.setPose({ shoulderL: { x: -1.5, z: 0.32 }, elbowL: { x: -0.25 }, shoulderR: { x: -0.35, z: -0.5 }, head: { z: -0.07 } })],
    [20.4, () => { hero.setExpression('worried'); hero.walkTo({ x: 120.9, z: 1.3 }, { speed: 1.05 }); }],
    [22.6, () => { hero.faceTo({ x: 120, z: -2.9 }); hero.setPose({ shoulderR: { x: -1.8, z: -0.2 }, elbowR: { x: -0.18 }, shoulderL: { x: -0.6, z: 0.48 }, head: { x: -0.12 } }); }],
    [24.6, () => hero.setPose({ shoulderL: { x: -0.9, z: 0.85 }, shoulderR: { x: -0.75, z: -0.8 }, upper: { x: 0.1, z: -0.04 } })],
    [26.05, () => { hero.teleport(238.2, 0, 1.85, 0.5); hero.setExpression('surprised');
      hero.setPose({ shoulderR: { x: -1.25, z: -0.28 }, shoulderL: { x: -0.35, z: 0.45 } }); }],
    [28.4, () => { hero.walkTo({ x: 239.3, z: 1.0 }, { speed: 0.95 }); }],
    [30.8, () => { hero.faceTo({ x: 238.65, z: -2.3 }); hero.setPose({ shoulderL: { x: -1.7, z: 0.36 }, elbowL: { x: -0.3 }, shoulderR: { x: -0.45, z: -0.55 }, head: { x: -0.1 } }); }],
    [33.7, () => { hero.setExpression('happy'); hero.walkTo({ x: 241.5, z: 0.35 }, { speed: 1.2 }); }],
    [35.6, () => { hero.faceTo({ x: 242.35, z: -1.35 }); hero.setPose({ shoulderR: { x: -1.45, z: -0.22 }, elbowR: { x: -0.2 }, shoulderL: { x: -0.5, z: 0.48 } }); }],
    [37.8, () => hero.hop(0.15)],
    [39.8, () => { hero.teleport(358.9, 0, 1.6, 0.45); hero.setExpression('normal');
      hero.setPose({ shoulderR: { x: -1.05, z: -0.28 }, shoulderL: { x: -0.4, z: 0.44 } }); }],
    [42.2, () => hero.walkTo({ x: 360.4, z: 0.8 }, { speed: 0.9 })],
    [45.0, () => { hero.faceTo({ x: 362.7, z: -4.5 }); hero.setPose({ shoulderL: { x: -1.85, z: 0.36 }, elbowL: { x: -0.3 }, shoulderR: { x: -0.5, z: -0.52 }, head: { x: -0.16 } }); }],
    [48.2, () => { hero.setExpression('happy'); hero.setPose({ shoulderR: { x: -0.85, z: -0.7 }, shoulderL: { x: -0.6, z: 0.9 }, upper: { x: -0.04 } }); }],
    [50.9, () => { hero.walkTo({ x: 361.15, z: 0.15 }, { speed: 1.0 }); }],
    [52.3, () => { hero.pickUp(mugD, 0.3, { hand: 'R' }); }],
    [53.2, () => hero.walkTo({ x: 360, z: 0.95 }, { speed: 0.85 })],
    [54.6, () => { hero.faceTo({ x: 360, z: 9 }); hero.setPose({ shoulderL: { x: -1.6, z: 0.4 }, elbowL: { x: -0.35 }, head: { x: -0.06, z: 0.05 } }); }],
    [57.2, () => hero.hop(0.12)],
    [58.6, () => hero.setPose({ shoulderL: { x: -0.55, z: 0.45 }, head: { z: -0.05 } })],
  ];
  let simT = -1.6, firedIdx = 0;
  function advanceSim(targetT) {
    if (targetT < simT - 1e-6) {
      simT = -1.6; firedIdx = 0;
      mugD.position.set(1.3, 0.22, -0.5); mugD.scale.setScalar(0.72);
      if (mugD.parent !== gD) gD.add(mugD);
    }
    const dt = 1 / 60;
    while (simT < targetT - 1e-9) {
      const next = Math.min(targetT, simT + dt);
      while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= next) { ACTIONS[firedIdx][1](); firedIdx++; }
      hero.update(next);
      simT = next;
    }
    window.__heroPhysics = hero.physicsState();
  }

  // ================= THEATRE.JS =================
  const EASE = [0.42, 0, 0.58, 1], OUT = [0.16, 1, 0.3, 1], IN = [0.7, 0, 0.84, 0];
  const CAMK = [
    [0.0, -2.4, 2.18, 6.75, 0.0, 1.23, -0.6], [2.6, -1.4, 1.98, 6.05, 0.2, 1.18, -0.7],
    [5.6, 1.6, 2.03, 5.75, 0.7, 1.03, -0.7], [9.5, 2.4, 2.28, 6.25, 0.7, 1.38, -1.2],
    [12.5, 0.2, 2.58, 7.05, 0.2, 1.78, -1.6], [14.55, -1.6, 2.68, 5.85, 0.2, 1.48, -1.0],
    [14.72, -1.6, 2.68, 5.85, 0.2, 1.48, -1.0], [14.92, 117.2, 2.83, 7.15, 120.0, 1.43, -1.0],
    [17.5, 118.2, 2.13, 5.95, 119.2, 1.18, -0.9], [20.5, 121.6, 2.18, 5.75, 120.6, 1.28, -1.0],
    [23.5, 122.3, 2.38, 6.15, 120.9, 1.38, -1.1], [26.0, 119.0, 2.58, 5.95, 120.2, 1.33, -0.9],
    [26.15, 119.0, 2.58, 5.95, 120.2, 1.33, -0.9], [26.35, 237.2, 2.83, 7.15, 240.0, 1.48, -1.1],
    [29.0, 238.0, 2.18, 5.95, 239.0, 1.33, -1.0], [32.5, 241.4, 2.28, 5.75, 240.6, 1.28, -0.9],
    [35.8, 242.5, 2.23, 5.65, 241.6, 1.23, -0.9], [39.75, 239.0, 2.58, 6.05, 240.2, 1.33, -0.8],
    [39.92, 239.0, 2.58, 6.05, 240.2, 1.33, -0.8], [40.12, 357.2, 2.78, 7.05, 360.0, 1.48, -0.8],
    [43.5, 358.6, 2.18, 5.95, 359.8, 1.23, -0.5], [47.5, 361.5, 2.28, 6.05, 360.5, 1.38, -0.8],
    [51.5, 361.4, 2.18, 5.85, 360.3, 1.13, -0.4], [55.5, 360.7, 2.13, 5.75, 360.1, 1.08, -0.3],
    [60.1, 360.1, 2.08, 5.55, 360.0, 1.03, -0.2],
  ];
  const camTrack = (i) => CAMK.map(k => [k[0], k[i]]);
  const TRACKS = {
    Cam: { x: camTrack(1), y: camTrack(2), z: camTrack(3), tx: camTrack(4), ty: camTrack(5), tz: camTrack(6) },
    Plat731: { s: [[9.5, 0.001], [12.8, 0.001], [13.4, 1.22, OUT], [14.1, 1], [14.95, 1]] },
    PlatMuat: { s: [[20.2, 0.001], [24.3, 0.001], [24.9, 1.25, OUT], [25.6, 1], [26.4, 1]] },
    PlatTease: { s: [[51.0, 0.001], [56.2, 0.001], [56.9, 1.18, OUT], [57.6, 1], [60.1, 1]] },
  };
  function buildState(tracks) {
    const tracksByObject = {}; let n = 0;
    for (const [obj, props] of Object.entries(tracks)) {
      const trackIdByPropPath = {}, trackData = {};
      for (const [prop, kfs] of Object.entries(props)) {
        const id = 'trk' + (n++);
        trackIdByPropPath[JSON.stringify([prop])] = id;
        trackData[id] = { type: 'BasicKeyframedTrack', __debugName: obj + '.' + prop,
          keyframes: kfs.map(([position, value, handles], i) => ({ id: id + 'k' + i, position, value, connectedRight: true, handles: handles || EASE })) };
      }
      tracksByObject[obj] = { trackIdByPropPath, trackData };
    }
    return { sheetsById: { Scene: { staticOverrides: { byObject: {} },
      sequence: { type: 'PositionalSequence', length: TOTAL, subUnitsPerUnit: 30, tracksByObject } } },
      revisionHistory: [], definitionVersion: '0.4.0' };
  }
  let theatreObjs = null, theatreSheet = null;
  try {
    const th = window.__theatre;
    const project = th.getProject('Waktu1', { state: buildState(TRACKS) });
    theatreSheet = project.sheet('Scene');
    theatreObjs = {};
    for (const [name, props] of Object.entries(TRACKS)) {
      const cfg = {}; for (const p of Object.keys(props)) cfg[p] = th.types.number(0);
      theatreObjs[name] = theatreSheet.object(name, cfg);
    }
    window.__theatreReady = true;
  } catch (e) { console.log('THEATRE FAIL', e && e.message); window.__theatreReady = false; }

  // ================= EFFEKSEER =================
  const FX_SCHEDULE = [
    { t: 13.5, name: 'Simple_Ring_Shape1', x: 0.1, y: 2.2, z: 0.2, s: 0.55 },
    { t: 13.8, name: 'Simple_Sprite_FixedYAxis', x: 0.1, y: 1.6, z: -0.1, s: 0.10 },
    { t: 36.6, name: 'Simple_Ring_Shape1', x: 241.95, y: 1.9, z: -0.6, s: 0.42 },
    { t: 36.9, name: 'Simple_Sprite_FixedYAxis', x: 241.95, y: 1.4, z: -0.9, s: 0.10 },
    { t: 57.3, name: 'Simple_Ring_Shape1', x: 360, y: 1.5, z: -0.4, s: 0.6 },
    { t: 57.65, name: 'Simple_Sprite_FixedYAxis', x: 360, y: 1.1, z: -0.7, s: 0.10 },
  ];
  let fxCtx = null, fxEffects = {}, fxFired = 0, fxSimT = 0, fxLastT = -1;
  window.__fxReady = false;
  try {
    effekseer.initRuntime('effekseer/effekseer.wasm', () => {
      fxCtx = effekseer.createContext();
      const app = window.__app;
      fxCtx.init(app.renderer.getContext());
      fxCtx.setRestorationOfStatesFlag(false);
      const names = ['Simple_Ring_Shape1', 'Simple_Sprite_FixedYAxis'];
      let loaded = 0;
      for (const name of names) {
        fxEffects[name] = fxCtx.loadEffect('effekseer/Resources/' + name + '.efk', 1.0,
          () => { if (++loaded === names.length) { window.__fxReady = true; fxSeek(Math.max(0, fxLastT)); } },
          (m, url) => console.log('FX LOAD ERROR', m, url));
      }
    }, () => console.log('FX initRuntime failed'));
  } catch (e) { console.log('FX FAIL', e && e.message); }
  function fxStepTo(t) {
    if (!fxCtx || !window.__fxReady) { fxLastT = t; return; }
    if (t < fxSimT - 1e-6 || t - fxSimT > 0.5) { fxSeek(t); return; }
    while (fxFired < FX_SCHEDULE.length && FX_SCHEDULE[fxFired].t <= t) {
      const s = FX_SCHEDULE[fxFired++];
      const h = fxCtx.play(fxEffects[s.name], s.x, s.y, s.z);
      if (h) h.setScale(s.s, s.s, s.s);
    }
    fxCtx.update(2);
    fxSimT = t; fxLastT = t;
  }
  function fxSeek(t) {
    if (!fxCtx || !window.__fxReady) { fxLastT = t; return; }
    fxCtx.stopAll(); fxFired = 0; fxSimT = 0;
    const step = 1 / 30;
    for (let s = 0; s <= t + 1e-9; s += step) {
      while (fxFired < FX_SCHEDULE.length && FX_SCHEDULE[fxFired].t <= s) {
        const e = FX_SCHEDULE[fxFired++];
        const h = fxCtx.play(fxEffects[e.name], e.x, e.y, e.z);
        if (h) h.setScale(e.s, e.s, e.s);
      }
      fxCtx.update(2);
    }
    fxSimT = t; fxLastT = t;
  }
  window.__fxDraw = (camera, renderer) => {
    if (!fxCtx || !window.__fxReady) return;
    fxCtx.setProjectionMatrix(camera.projectionMatrix.elements);
    fxCtx.setCameraMatrix(camera.matrixWorldInverse.elements);
    fxCtx.draw();
    renderer.resetState();
  };

  // ================= PROPS / KARTU / KAMERA =================
  const cardEls = {};
  for (const id of ['series', 'hook', 'sarapan', '731', 'enam', 'tidur', 'tanah', 'timbang', 'bulan', 'tanya', 'tease'])
    cardEls[id] = document.getElementById('card-' + id);
  function setCard(el, t0, t1, t) {
    if (!el) return;
    if (t < t0 || t >= t1) { el.style.opacity = '0'; return; }
    const a = Math.min(t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t), 1 - ss(t1 - 0.15, t1, t));
    el.style.opacity = a.toFixed(3);
    el.style.transform = `scale(${lerp(0.92, 1, t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t)).toFixed(4)})`;
  }
  function updateProps(t) {
    npcs.forEach((h, i) => h.update(t + i * 3));
    // jarum jam: menit 1 putaran/5 dtk, jam 1 putaran/60 dtk (12 jam = 60 dtk layar)
    minHand.rotation.z = -t * (Math.PI * 2 / 5);
    hourHand.rotation.z = -t * (Math.PI * 2 / 60) - 0.5;
    // matahari A turun selama hook lalu terbit lagi cepat (siklus 12 jam)
    const cyc = (t % 12) / 12;
    sunA.position.y = 2.9 - Math.sin(cyc * Math.PI) * 1.9 + ss(0, 5.3, t) * 0;
    sunA.position.x = -2.65 + cyc * 1.4;
    alarm.rotation.z = (t < 2.2) ? Math.sin(t * 40) * 0.05 : 0;
    // bilah tidur pop berurutan L5
    barBlocks.forEach((b, i) => {
      const s = ss(20.4 + i * 0.32, 20.75 + i * 0.32, t);
      b.scale.setScalar(Math.max(0.001, s * (1 + Math.sin(Math.min(1, s) * Math.PI) * 0.18)));
    });
    // globe berputar 2x + cincin + garis kecepatan melesat
    globe.rotation.y = t * 0.9;
    equator.rotation.z = t * 0.35;
    speedLines.forEach((s, i) => {
      s.position.x = -3.6 + ((t * 2.6 + i * 0.83) % 2.4);
      s.material.opacity = 1;
    });
    // timbangan swap 70 -> 69,3 di L7
    const swap = ss(36.4, 36.9, t);
    plat70.scale.setScalar(Math.max(0.001, 1 - swap));
    plat693.scale.setScalar(Math.max(0.001, swap * (1 + Math.sin(swap * Math.PI) * 0.2)));
    // Bulan D menjauh perlahan (3,82 cm/tahun divisualkan)
    moonD.position.x = 1.85 + ss(40, 60, t) * 0.45;
    moonD.position.y = 3.75 + ss(40, 60, t) * 0.25;
    plat187.position.y = 2.5 + Math.sin(t * 2.2) * 0.03;
    plat382.position.y = 3.0 + Math.sin(t * 2.2 + 1.1) * 0.03;
    if (theatreSheet && theatreObjs) {
      theatreSheet.sequence.position = clamp(t, 0, TOTAL - 0.001);
      plat731.scale.setScalar(Math.max(0.001, theatreObjs.Plat731.value.s));
      platMuat.scale.setScalar(Math.max(0.001, theatreObjs.PlatMuat.value.s));
      platTease.scale.setScalar(Math.max(0.001, theatreObjs.PlatTease.value.s));
      const c = theatreObjs.Cam.value;
      const app = window.__app;
      if (app && app.camera) {
        app.camera.position.set(c.x, c.y, c.z);
        if (app.controls) app.controls.target.set(c.tx, c.ty, c.tz);
        app.camera.lookAt(c.tx, c.ty, c.tz);
      }
      window.__focusX = c.tx; window.__focusZ = c.tz;
    }
    fxStepTo(t);
  }
  function updateCards(t) {
    setCard(cardEls.series, 0, 55.91, t);
    setCard(cardEls.hook, 0, 5.57, t);
    setCard(cardEls.sarapan, 5.57, 9.51, t);
    setCard(cardEls['731'], 9.51, 14.71, t);
    setCard(cardEls.enam, 14.71, 20.19, t);
    setCard(cardEls.tidur, 20.19, 26.15, t);
    setCard(cardEls.tanah, 26.15, 33.58, t);
    setCard(cardEls.timbang, 33.58, 39.92, t);
    setCard(cardEls.bulan, 39.92, 50.95, t);
    setCard(cardEls.tanya, 50.95, 55.91, t);
    setCard(cardEls.tease, 55.91, TOTAL, t);
  }
  function applyFrame(rawT) {
    const t = clamp(rawT, 0, TOTAL);
    advanceSim(t);
    updateProps(t);
    updateCards(t);
  }
  function recordFrame(tt) { applyFrame(tt + TOFF); }
  let startWall = null;
  function update(now) {
    if (startWall === null) startWall = now;
    applyFrame(((now - startWall) * 0.001) % TOTAL);
  }
  window.__physicsReport = { rig: 'kit-v5.1-24pivot', theatre: !!theatreObjs, clockMinuteRevSec: 5, mugMassKg: 0.3, fxBeats: FX_SCHEDULE.map(s => s.t) };
  return { group, recordFrame, update };
}
