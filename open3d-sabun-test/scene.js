// Seri Waktu #2 "Tidak Pernah Mengantuk" — Teknisi Ungu (GLB rig 56 joint,
// gait riset terkunci) di set clay diorama kit v5.1. Theatre.js kamera+plat,
// Effekseer payoff. Gerbang deaji 21:16: frame0 mute test + teknisi 45-60%,
// SATU beat impact 22.28 (meter refleks runtuh). Deterministik fungsi t.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';

export function buildScene() {
  const TOTAL = 47.20; const OLD_TOTAL = 55.85;
  const IMPACT_T = 22.28;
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
    for (let i = 0; i < 8; i++) ball(p, 0.035 + rng() * 0.035, -4.6 + rng() * 9.2, 0.07, -3.4 + rng() * 6.4, ['#FF8FAB', '#FFD166', '#F4F1EA'][i % 3]);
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
  function bedProp(p, x, z, ry = 0, blanket = '#4361EE') {
    const bed = new THREE.Group(); bed.position.set(x, 0, z); bed.rotation.y = ry; p.add(bed);
    box(bed, 2.3, 0.35, 1.25, 0, 0.35, 0, '#7B5438');
    box(bed, 2.15, 0.28, 1.12, 0, 0.66, 0, blanket, 'cloth', 0.07);
    box(bed, 0.55, 0.2, 0.8, -0.75, 0.86, 0, '#F4F1EA', 'cloth', 0.08);
    box(bed, 1.1, 0.14, 1.15, 0.45, 0.84, 0, '#E9B44C', 'cloth', 0.06);
    box(bed, 0.14, 1.05, 1.25, -1.18, 0.75, 0, '#8A5A33');
    return bed;
  }
  function wallClock(p, x, y, z, R = 1.1) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    const face = cyl(g, R, R, 0.2, 0, 0, 0, '#F4E8C8', 'toy'); face.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.11, 12, 48), makeMat('toy', '#E07A3A'));
    rim.castShadow = true; g.add(rim);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      box(g, 0.08, 0.22, 0.05, Math.sin(a) * R * 0.82, Math.cos(a) * R * 0.82, 0.13, '#8A5A33', 'toy', 0.02).rotation.z = -a;
    }
    const hh = new THREE.Group(); hh.position.z = 0.16; g.add(hh);
    box(hh, 0.12, R * 0.55, 0.05, 0, R * 0.22, 0, '#2B3A8F', 'toy', 0.02);
    const mh = new THREE.Group(); mh.position.z = 0.2; g.add(mh);
    box(mh, 0.08, R * 0.8, 0.05, 0, R * 0.32, 0, '#C0392B', 'toy', 0.02);
    ball(g, 0.11, 0, 0, 0.22, '#E9B44C', 'metal');
    return { g, hh, mh };
  }

  // ================= SET A: Kamar 03.00 (frame 0 mute test) =================
  ground(gA, '#7A6FA8');
  const wallA1 = backdrop(gA, -3.75, '#3B3F7A'); const wallA2 = backdrop(gA, 3.75, '#2B2F66');
  // jendela kiri: bulan + bintang, matahari terbit L2
  const winA = new THREE.Group(); winA.position.set(-1.38, 3.05, -4.95); winA.scale.setScalar(0.88); gA.add(winA);
  box(winA, 2.0, 2.6, 0.14, 0, 0, 0, '#141B4D', 'wall', 0.05).castShadow = false;
  box(winA, 2.2, 0.16, 0.2, 0, 1.36, 0.05, '#8A5A33'); box(winA, 2.2, 0.16, 0.2, 0, -1.36, 0.05, '#8A5A33');
  box(winA, 0.16, 2.85, 0.2, -1.06, 0, 0.05, '#8A5A33'); box(winA, 0.16, 2.85, 0.2, 1.06, 0, 0.05, '#8A5A33');
  box(winA, 0.09, 2.6, 0.12, 0, 0, 0.06, '#8A5A33');
  const moonA = ball(winA, 0.27, -0.52, 0.82, 0.1, '#F4E8C8');
  ball(winA, 0.24, -0.36, 0.94, 0.16, '#141B4D', 'wall').castShadow = false;
  for (let i = 0; i < 10; i++) ball(winA, 0.035 + rng() * 0.03, -0.85 + rng() * 1.7, -1.1 + rng() * 2.2, 0.1, '#FFF3C4', 'glass').castShadow = false;
  const sunA = ball(winA, 0.3, 0.35, -1.58, 0.12, '#FFB347');
  sunA.material = new THREE.MeshStandardMaterial({ color: '#FFB347', emissive: '#F58A2E', emissiveIntensity: 0.85, roughness: 0.5 });
  const clockA = wallClock(gA, 0.98, 3.18, -4.6, 0.82);
  plate(gA, '03.00', 0.68, 1.95, -4.35, 0.92, { bg: '#2B3A8F', ink: '#F4F1EA', title: 'DINI HARI' });
  bedProp(gA, -1.8, -1.75, 0.3);
  plate(gA, 'RANJANG DIABAIKAN', -0.72, 1.95, -1.45, 0.92, { bg: '#F4F1EA', ink: '#2B3A8F' });
  // meja kanan: lampu + hape menyala + mug
  const deskA = new THREE.Group(); deskA.position.set(1.8, 0, -1.35); gA.add(deskA);
  box(deskA, 1.7, 0.1, 1.0, 0, 0.82, 0, '#9A6335');
  for (const [lx, lz] of [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]]) cyl(deskA, 0.05, 0.05, 0.82, lx, 0.41, lz, '#7B5438');
  cyl(deskA, 0.16, 0.22, 0.1, -0.55, 0.92, -0.2, '#C65A3A', 'toy');
  cyl(deskA, 0.04, 0.04, 0.5, -0.55, 1.2, -0.2, '#363B42', 'metal');
  const shadeA = cyl(deskA, 0.2, 0.34, 0.36, -0.55, 1.58, -0.2, '#F5A623', 'toy');
  shadeA.material = new THREE.MeshStandardMaterial({ color: '#F5A623', emissive: '#E07A3A', emissiveIntensity: 0.55, roughness: 0.6 });
  const phoneA = box(deskA, 0.34, 0.05, 0.62, 0.35, 0.9, 0.1, '#22262E', 'toy', 0.02);
  phoneA.rotation.y = -0.4;
  const screenA = box(deskA, 0.28, 0.02, 0.54, 0.35, 0.935, 0.1, '#9AD1FF', 'glass', 0.01);
  screenA.rotation.y = -0.4;
  screenA.material = new THREE.MeshStandardMaterial({ color: '#9AD1FF', emissive: '#5AA8E8', emissiveIntensity: 0.9, roughness: 0.3 });
  cyl(deskA, 0.1, 0.08, 0.18, 0.7, 0.96, -0.3, '#C65A3A', 'toy');
  plate(gA, 'HAPE TERUS', 1.45, 2.25, -1.3, 0.92, { bg: '#E9B44C', ink: '#4A2E12' });
  const rugA = cyl(gA, 1.65, 1.65, 0.06, 0, 0.075, 0.7, '#4A5AA8', 'cloth'); rugA.castShadow = false;
  box(gA, 0.95, 0.44, 0.6, -1.08, 0.22, 1.95, '#D94F30', 'toy', 0.06); // toolbox
  box(gA, 0.68, 0.13, 0.2, -1.08, 0.5, 1.95, '#8A2F1C', 'toy', 0.04);
  tree(gA, -4.6, 0.6, 0.8, '#5A7A8B');
  npc(gA, 4.3, 1.6, '#C98A5A', -0.7, 0.85);

  // ================= SET B: Meter refleks =================
  ground(gB, '#8FA88B');
  backdrop(gB, -3.75, '#7FB2D9'); backdrop(gB, 3.75, '#5A8AC9');
  cloud(gB, -3.0, 5.1, -4.4, '#F4F1EA', 1.0); cloud(gB, 3.2, 4.4, -4.4, '#EAF2FA', 0.85);
  tree(gB, -4.5, -1.5, 0.95); tree(gB, 4.6, -2.6, 0.9);
  lamp(gB, 3.9, 1.7);
  const meter = new THREE.Group(); meter.position.set(0, 2.8, -3.3); gB.add(meter);
  const mface = cyl(meter, 1.58, 1.58, 0.3, 0, 0, 0, '#F4E8C8', 'toy'); mface.rotation.x = Math.PI / 2;
  const mrim = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.14, 12, 56), makeMat('toy', '#2B3A8F'));
  mrim.castShadow = true; meter.add(mrim);
  // busur zona: hijau kiri-atas (refleks penuh) -> kuning -> merah kanan-bawah
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * 0.78 - i / 12 * Math.PI * 1.05;
    const c = i < 5 ? '#2A9D8F' : (i < 9 ? '#E9B44C' : '#C0392B');
    const seg = box(meter, 0.34, 0.2, 0.1, Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0.18, c, 'toy', 0.04);
    seg.rotation.z = a - Math.PI / 2;
  }
  const needle = new THREE.Group(); needle.position.z = 0.24; meter.add(needle);
  box(needle, 0.11, 1.3, 0.06, 0, 0.48, 0, '#C0392B', 'toy', 0.02);
  ball(meter, 0.17, 0, 0, 0.28, '#363B42', 'metal');
  plate(gB, 'REFLEKS', 0, 4.32, -3.2, 1.12, { bg: '#2B3A8F', ink: '#F4F1EA' });
  cyl(gB, 0.1, 0.14, 1.0, 0, 0.5, -3.35, '#7B5438');
  const plat17 = plate(gB, '17 JAM', -1.12, 2.15, -2.2, 0.92, { bg: '#E9B44C', ink: '#4A2E12', title: 'MELEK' });
  plat17.scale.setScalar(0.001);
  const plat24 = plate(gB, '24 JAM', 1.12, 2.15, -2.2, 0.92, { bg: '#C0392B', ink: '#F4F1EA', title: 'MELEK' });
  plat24.scale.setScalar(0.001);
  const platLar = plate(gB, 'DILARANG MENYETIR!', 0, 1.05, -1.2, 1.9, { bg: '#C0392B', ink: '#F4F1EA' });
  platLar.scale.setScalar(0.001);
  // speed lines impact (hanya beat 22.28)
  const speedLines = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const s = box(gB, 0.95, 0.07, 0.07, Math.cos(a) * 2.25, 2.8 + Math.sin(a) * 2.25, -2.9, '#FFFFFF', 'toy', 0.03);
    s.rotation.z = a; s.castShadow = false; s.scale.setScalar(0.001); speedLines.push(s);
  }
  const impactRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 10, 48),
    new THREE.MeshStandardMaterial({ color: '#C0392B', emissive: '#C0392B', emissiveIntensity: 0.7, roughness: 0.4 }));
  impactRing.position.set(0, 2.8, -2.75); impactRing.scale.setScalar(0.001); gB.add(impactRing);
  // lampu lalu lintas kiri
  const tl = new THREE.Group(); tl.position.set(-2.65, 0, -0.9); gB.add(tl);
  cyl(tl, 0.06, 0.09, 2.5, 0, 1.25, 0, '#363B42', 'metal');
  box(tl, 0.52, 1.35, 0.42, 0, 3.05, 0, '#2B3036', 'metal', 0.06);
  const tlR = ball(tl, 0.16, 0, 3.48, 0.22, '#C0392B', 'glass');
  const tlY = ball(tl, 0.16, 0, 3.05, 0.22, '#E9B44C', 'glass');
  const tlG = ball(tl, 0.16, 0, 2.62, 0.22, '#2A9D8F', 'glass');
  for (const [lx, lz] of [[-2.2, 1.5], [2.3, 1.3], [3.4, -0.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 20), makeMat('toy', '#E07A3A'));
    cone.position.set(lx, 0.38, lz); cone.castShadow = true; gB.add(cone);
    box(gB, 0.55, 0.08, 0.55, lx, 0.04, lz, '#C65A3A', 'toy', 0.02);
  }
  npc(gB, 4.1, 0.7, '#4A7C9B', -0.8); npc(gB, -4.2, 0.9, '#7E997A', 0.6);

  // ================= SET C: Lab 1964 =================
  ground(gC, '#B8A888');
  backdrop(gC, -3.75, '#E8DCC0'); backdrop(gC, 3.75, '#D9C9A8');
  box(gC, 15, 0.4, 0.3, 0, 5.6, -5.0, '#2A7F7F', 'wall', 0.05).castShadow = false;
  // papan tulis tengah
  const board = new THREE.Group(); board.position.set(-0.3, 2.8, -3.6); gC.add(board);
  box(board, 3.05, 2.4, 0.16, 0, 0, 0, '#8A5A33', 'wood', 0.05);
  box(board, 2.8, 2.12, 0.08, 0, 0, 0.06, '#2E5E4E', 'wall', 0.03);
  const platCount = plate(gC, '100 99 98 ...', -0.15, 3.35, -3.42, 1.5, { bg: '#F4F1EA', ink: '#2E5E4E', title: 'HITUNG MUNDUR' });
  const plat65 = plate(gC, 'BERHENTI DI 65', -0.15, 2.35, -3.42, 1.5, { bg: '#C0392B', ink: '#F4F1EA' });
  plat65.scale.setScalar(0.001);
  plate(gC, '1964', -1.5, 4.18, -3.9, 0.95, { bg: '#2B3A8F', ink: '#F4F1EA' });
  const plat264 = plate(gC, '264 JAM', 0.92, 3.98, -3.9, 1.08, { bg: '#E9B44C', ink: '#4A2E12', title: 'MELEK' });
  plat264.scale.setScalar(0.001);
  const plat11 = plate(gC, '11 HARI', 0.92, 3.18, -3.9, 0.98, { bg: '#F4F1EA', ink: '#2B3A8F' });
  plat11.scale.setScalar(0.001);
  // kalender sobek kiri
  const cal = new THREE.Group(); cal.position.set(-2.15, 2.65, -4.55); gC.add(cal);
  box(cal, 1.15, 1.45, 0.1, 0, 0, 0, '#F4F1EA', 'cloth', 0.03);
  box(cal, 1.15, 0.34, 0.12, 0, 0.58, 0.02, '#C0392B', 'toy', 0.03);
  const calPage = box(cal, 0.95, 1.05, 0.03, 0, -0.16, 0.07, '#FFF8EC', 'cloth', 0.02);
  // meja + kursi tengah-kiri
  const deskC = new THREE.Group(); deskC.position.set(-1.95, 0, -1.35); gC.add(deskC);
  box(deskC, 1.6, 0.1, 0.95, 0, 0.82, 0, '#9A6335');
  for (const [lx, lz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) cyl(deskC, 0.05, 0.05, 0.82, lx, 0.41, lz, '#7B5438');
  box(deskC, 0.55, 0.12, 0.4, -0.3, 0.93, 0, '#4361EE', 'cloth', 0.02);
  box(deskC, 0.5, 0.1, 0.36, 0.35, 0.92, 0.1, '#C65A3A', 'cloth', 0.02);
  cyl(deskC, 0.09, 0.07, 0.16, 0.65, 0.95, -0.25, '#F4F1EA', 'toy');
  bedProp(gC, 2.0, -1.4, -0.12, '#2A9D8F');
  const platTidur = plate(gC, '14 JAM 46 MENIT', 1.35, 2.6, -1.55, 1.35, { bg: '#2B3A8F', ink: '#F4F1EA', title: 'TIDUR SEKALI JALAN' });
  platTidur.scale.setScalar(0.001);
  const zzz = [];
  for (let i = 0; i < 3; i++) {
    const z = plate(gC, 'Z', 1.35 + i * 0.42, 1.55 + i * 0.42, -0.9, 0.42 + i * 0.14, { bg: '#7FB2D9', ink: '#F4F1EA' });
    z.scale.setScalar(0.001); zzz.push(z);
  }
  lamp(gC, -4.1, 1.4); tree(gC, 4.6, -2.8, 0.85);
  npc(gC, -3.6, 0.2, '#C98A5A', 0.7); npc(gC, 3.9, 0.6, '#4A7C9B', -0.6, 0.88);

  // ================= SET D: Teras fajar =================
  ground(gD, '#A8C686');
  backdrop(gD, -3.75, '#F2A65A'); backdrop(gD, 3.75, '#7FB2D9');
  const sunD = ball(gD, 0.85, -2.9, 3.9, -4.55, '#FFD166');
  sunD.material = new THREE.MeshStandardMaterial({ color: '#FFD166', emissive: '#F5A623', emissiveIntensity: 0.8, roughness: 0.5 });
  cloud(gD, -0.6, 5.2, -4.4, '#F7C59F', 1.0); cloud(gD, 3.0, 4.6, -4.4, '#F4F1EA', 0.85);
  house(gD, -3.5, -3.0, 1.05); house(gD, 4.1, -3.2, 0.8, '#D9D2E8', '#4A5AA8');
  tree(gD, -4.6, -1.2, 1.0); tree(gD, 4.6, -1.1, 0.9);
  lamp(gD, -2.9, 1.6); lamp(gD, 3.2, 1.7);
  box(gD, 3.8, 0.22, 2.3, 0, 0.11, -0.9, '#C9B896', 'floor', 0.05);
  // alarm raksasa kanan = kantuk alarm tubuh
  const alarmD = new THREE.Group(); alarmD.position.set(1.02, 0, -1.7); alarmD.scale.setScalar(0.8); gD.add(alarmD);
  const ab = cyl(alarmD, 0.95, 0.95, 0.35, 0, 1.55, 0, '#C0392B', 'toy'); ab.rotation.x = Math.PI / 2;
  const af = cyl(alarmD, 0.78, 0.78, 0.08, 0, 1.55, 0.19, '#F4E8C8', 'toy'); af.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    box(alarmD, 0.07, 0.18, 0.05, Math.sin(a) * 0.62, 1.55 + Math.cos(a) * 0.62, 0.25, '#8A5A33', 'toy', 0.02).rotation.z = -a;
  }
  box(alarmD, 0.09, 0.55, 0.05, 0, 1.78, 0.26, '#2B3A8F', 'toy', 0.02).rotation.z = -0.5;
  box(alarmD, 0.07, 0.7, 0.05, 0.12, 1.72, 0.28, '#C0392B', 'toy', 0.02).rotation.z = 0.9;
  ball(alarmD, 0.28, -0.78, 2.62, 0, '#E9B44C', 'metal'); ball(alarmD, 0.28, 0.78, 2.62, 0, '#E9B44C', 'metal');
  cyl(alarmD, 0.05, 0.05, 0.7, -0.55, 0.35, 0, '#363B42', 'metal').rotation.z = 0.25;
  cyl(alarmD, 0.05, 0.05, 0.7, 0.55, 0.35, 0, '#363B42', 'metal').rotation.z = -0.25;
  plate(gD, 'KANTUK = ALARM', 0.92, 3.02, -1.65, 1.25, { bg: '#C0392B', ink: '#F4F1EA' });
  const plat79 = plate(gD, '7-9 JAM', -1.02, 2.7, -2.5, 1.08, { bg: '#2B3A8F', ink: '#F4F1EA', title: 'TIDUR DEWASA' });
  cyl(gD, 0.045, 0.06, 2.0, -1.02, 1.0, -2.55, '#7B5438');
  const platTease = plate(gD, 'SEHARI 48 JAM?', 0, 2.15, -2.3, 1.95, { bg: '#2B3A8F', ink: '#F4F1EA' });
  platTease.scale.setScalar(0.001);
  npc(gD, -2.7, 0.6, '#7E997A', 0.6); npc(gD, 3.1, 0.8, '#C98A5A', -0.6);

  // ================= TEKNISI UNGU (GLB + gait riset) =================
  const heroGroup = new THREE.Group(); group.add(heroGroup);
  const heroShadow = contactShadow(0.62, 0.34); heroShadow.position.y = 0.01; group.add(heroShadow);
  let bones = {}, rest = {}, heroReady = false;
  window.__heroReady = false;
  new GLTFLoader().load('technician.glb', (g) => {
    const hero = g.scene;
    hero.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      if (o.isBone) { bones[o.name] = o; rest[o.name] = o.quaternion.clone(); }
    });
    heroGroup.add(hero); heroReady = true; window.__heroReady = true;
    console.log('TECHNICIAN LOADED bones=' + Object.keys(bones).length);
  }, undefined, (e) => { console.log('TECHNICIAN LOAD ERROR', String(e)); window.__heroReady = true; });

  const D2R = Math.PI / 180, FOOTYAW = 0.57;
  const HIP_K = [[0, 28], [0.12, 22], [0.31, 4], [0.50, -12], [0.60, -10], [0.73, 14], [0.87, 27], [1, 28]];
  const KNEE_K = [[0, 5], [0.12, 18], [0.31, 8], [0.50, 6], [0.60, 40], [0.73, 58], [0.87, 34], [1, 5]];
  const FOOT_K = [[0, -12], [0.10, 0], [0.40, 0], [0.50, 16], [0.60, 34], [0.73, 14], [0.87, -2], [1, -12]];
  const TOE_K = [[0, 0], [0.40, 0], [0.50, 24], [0.60, 42], [0.73, 8], [0.87, 0], [1, 0]];
  function curve(p, keys) {
    p = ((p % 1) + 1) % 1;
    for (let i = 0; i < keys.length - 1; i++) {
      const [a, va] = keys[i], [b, vb] = keys[i + 1];
      if (p >= a && p <= b) { const u = (p - a) / (b - a), w = u * u * (3 - 2 * u); return (va + (vb - va) * w) * D2R; }
    }
    return keys[0][1] * D2R;
  }
  function rot(name, x = 0, y = 0, z = 0) {
    const b = bones[name]; if (!b) return;
    b.quaternion.copy(rest[name]); b.rotateX(x); b.rotateY(y); b.rotateZ(z);
  }
  function applyFists() {
    for (const side of ['Left', 'Right']) {
      const sgn = side === 'Left' ? 1 : -1;
      for (const f of ['Index', 'Middle', 'Ring', 'Little']) {
        rot(side + f + '1', 0, sgn * 1.35, 0); rot(side + f + '2', 0, sgn * 1.55, 0); rot(side + f + '3', 0, sgn * 1.05, 0);
      }
      rot(side + 'Thumb1', 0, sgn * 1.15, sgn * 0.9);
      rot(side + 'Thumb2', 0, sgn * 0.95, 0); rot(side + 'Thumb3', 0, sgn * 0.75, 0);
    }
  }
  // posisi/arah kunci [t,x,z,faceY]; lompat antar-set dt kecil jarak besar
  const POSK = [
    [0, 0, 1.25, 0], [4.3, 0, 1.15, 0], [6.4, 0.7, 0.25, 0.75], [9.9, 1.2, -0.05, 0.4],
    [11.3, 1.2, -0.05, -0.55], [13.9, -1.0, 0.45, -0.85], [15.38, -1.0, 0.45, -0.35],
    [15.45, 118.7, 0.95, 0.95], [19.8, 120.9, 0.7, 0.85], [21.4, 121.2, 0.65, 0.55],
    [24.5, 121.3, 0.6, 0.35],
    [24.57, 238.6, 0.8, 0.35], [30.9, 238.8, 0.75, 0.28], [33.6, 239.6, 0.8, 0.55],
    [35.9, 240.9, 0.55, 1.35], [37.3, 242.05, -1.38, 1.57], [40.09, 242.05, -1.38, 1.57],
    [40.16, 358.2, 0.95, 0.85], [43.6, 359.6, 0.75, 0.4], [47.6, 360, 0.82, 0.12],
    [51.2, 360, 0.88, 0], [55.85, 360, 0.88, 0],
  ];
  function posAt(t) {
    if (t <= POSK[0][0]) return POSK[0].slice(1);
    for (let i = 0; i < POSK.length - 1; i++) {
      const a = POSK[i], b = POSK[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const u = ss(a[0], b[0], t);
        let dy = b[3] - a[3];
        while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), a[3] + dy * u];
      }
    }
    return POSK[POSK.length - 1].slice(1);
  }
  // tabel jarak kumulatif (fase gait dari jarak, anti foot-slide)
  const DTAB = 1 / 240, NTAB = Math.ceil(TOTAL / DTAB) + 2;
  const cumDist = new Float32Array(NTAB);
  {
    let prev = posAt(0), acc = 0;
    for (let i = 1; i < NTAB; i++) {
      const p = posAt(i * DTAB);
      const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      if (d < 3 * DTAB * 4) acc += d; // abaikan lompat antar-set
      cumDist[i] = acc; prev = p;
    }
  }
  function gaitAt(t) {
    const i = clamp(Math.round(t / DTAB), 6, NTAB - 7);
    const dist = cumDist[i];
    const speed = (cumDist[i + 6] - cumDist[i - 6]) / (12 * DTAB);
    return { phase: dist / 1.22, amp: clamp(speed / 1.07, 0, 1) };
  }
  // pose kunci: aLX/aLZ lengan kiri, aRX/aRZ kanan, eL/eR siku x, eLY/eRY twist
  const POSE0 = { aLX: 0, aLZ: -1.24, aRX: 0, aRZ: 1.24, eL: -0.15, eR: -0.15, eLY: 0, eRY: 0, headX: 0, headZ: 0, spineX: 0.03, leanZ: 0 };
  const PUMP = { aLX: -0.35, aLZ: -0.62, aRX: -1.85, aRZ: 0.35, eL: -1.15, eR: -0.1, eLY: -0.6, eRY: 2.05, headX: -0.1, headZ: 0.09, spineX: 0.02, leanZ: 0.05 };
  const POSEK = [
    [0, PUMP], [3.9, PUMP],
    [4.6, { aRX: -1.55, aRZ: 0.95, eR: -0.1, aLX: -0.4, aLZ: -1.0, eL: -0.5, headZ: 0.08 }],
    [7.0, { aRX: -1.2, aRZ: 1.05, eR: -0.7, aLX: -0.25, aLZ: -1.1, headX: 0.14 }],
    [10.2, { aRX: -1.05, aRZ: 1.0, eR: -0.9, aLX: -0.3, aLZ: -1.05, headX: 0.18 }],
    [11.6, { aLX: -1.5, aLZ: -0.85, eL: -0.15, aRX: -0.35, aRZ: 1.05, headX: -0.12, headZ: -0.06 }],
    [14.6, { aLX: -1.7, aLZ: -0.75, eL: -0.2, aRX: -0.5, aRZ: 0.95, headX: -0.16 }],
    [15.45, POSE0], [19.9, { headX: 0.22, spineX: 0.16, aLZ: -1.08, aRZ: 1.08 }],
    [21.6, { headX: 0.34, spineX: 0.26, leanZ: 0.1, aLZ: -0.95, aRZ: 0.95, aLX: -0.3, aRX: -0.3 }],
    [22.28, { headX: 0.42, spineX: 0.34, leanZ: 0.22, aLZ: -0.35, aRZ: 1.05, aLX: -1.5, aRX: -0.25, eL: -0.2, eR: -0.7 }],
    [23.4, { headX: 0.38, spineX: 0.3, leanZ: 0.14, aLZ: -0.8, aRZ: 0.8, aLX: -0.4, aRX: -0.4 }],
    [24.57, { aRX: -1.45, aRZ: 0.9, eR: -0.12, aLX: -0.3, aLZ: -1.08, headX: -0.06 }],
    [30.9, { aRX: -1.3, aRZ: 0.95, eR: -0.3, headX: 0.2, spineX: 0.14 }],
    [33.2, { headX: 0.48, headZ: 0.14, spineX: 0.34, leanZ: 0.1, aLZ: -1.15, aRZ: 0.7, aLX: -0.15, aRX: -0.85, eL: -0.15, eR: -1.0 }],
    [35.9, { headX: 0.4, spineX: 0.28, aLZ: -1.05, aRZ: 1.05 }],
    [37.3, POSE0], [40.09, POSE0],
    [40.16, { aLX: -1.4, aLZ: -0.85, eL: -0.2, aRX: -0.4, aRZ: 1.0, headX: -0.1 }],
    [44.5, { aRX: -1.55, aRZ: 0.9, eR: -0.12, aLX: -0.35, aLZ: -1.0, headZ: 0.05 }],
    [47.6, { aLX: -0.2, aLZ: -0.72, eL: -0.65, aRX: -0.3, aRZ: 1.08, headZ: 0.17, headX: 0.05 }],
    [50.7, { aLX: -0.2, aLZ: -0.72, eL: -0.65, aRX: -0.3, aRZ: 1.08, headZ: 0.17, headX: 0.05 }],
    [51.2, PUMP], [55.85, PUMP],
  ];
  function poseAt(t) {
    const out = { ...POSE0 };
    let a = POSEK[0], b = POSEK[POSEK.length - 1];
    for (let i = 0; i < POSEK.length - 1; i++) {
      if (t >= POSEK[i][0] && t <= POSEK[i + 1][0]) { a = POSEK[i]; b = POSEK[i + 1]; break; }
    }
    const u = a === b ? 0 : ss(a[0], b[0], t);
    for (const k of Object.keys(POSE0)) {
      const va = (k in a[1]) ? a[1][k] : POSE0[k];
      const vb = (k in b[1]) ? b[1][k] : POSE0[k];
      out[k] = lerp(va, vb, u);
    }
    return out;
  }
  function updateHero(t) {
    if (!heroReady) return;
    for (const n in bones) bones[n].quaternion.copy(rest[n]);
    const [hx, hz, faceY] = posAt(t);
    const { phase, amp } = gaitAt(t);
    const pose = poseAt(t);
    const lie = ss(36.7, 37.6, t) * (1 - ss(39.85, 40.09, t));
    const a = Math.min(1, amp * 1.2) * (1 - lie);
    let hy = 0;
    // kaki: gait riset / stance
    const leg = (side, p) => {
      const hip = curve(p, HIP_K) * a, knee = curve(p, KNEE_K) * a + 0.05 * (1 - a);
      rot(side + 'UpperLeg', -hip);
      rot(side + 'LowerLeg', knee);
      const pitch = curve(p, FOOT_K) * a;
      const yaw = side === 'Left' ? -FOOTYAW : FOOTYAW;
      rot(side + 'Foot', pitch - (-hip + knee), yaw, 0);
      rot(side + 'Toes', curve(p, TOE_K) * a);
      return [hip, knee];
    };
    const [hipL, kneeL] = leg('Left', phase), [hipR, kneeR] = leg('Right', phase + 0.5);
    const reach = (h, k) => 0.44 * Math.cos(h) + 0.44 * Math.cos(h - k);
    hy += (Math.max(reach(hipL, kneeL), reach(hipR, kneeR)) - 0.88) * 0.38 * a;
    const cyc = Math.cos(2 * Math.PI * phase), syc = Math.sin(2 * Math.PI * phase);
    const bounce = (t < 4.3 ? Math.abs(Math.sin(t * Math.PI * 1.7)) * 0.045 : 0)
      + (t > 51.2 ? Math.abs(Math.sin((t - 51.2) * Math.PI * 1.5)) * 0.04 : 0);
    const nod = (t > 31 && t < 35.7) ? Math.max(0, Math.sin((t - 31) * 2.6)) * 0.22 : 0;
    const tap = (t > 25 && t < 30.9) ? Math.sin((t - 25) * 5.2) * 0.13 : 0;
    const pumpOsc = (t < 4.3 || t > 51.2) ? Math.sin(t * Math.PI * 3.4) * 0.14 : 0;
    rot('Hips', 0.07 * a + pose.spineX * 0.4, -0.10 * cyc * a, 0.065 * syc * a + pose.leanZ);
    rot('Spine', 0.05 * a + pose.spineX * 0.6, 0.05 * cyc * a, -0.03 * syc * a);
    rot('Chest', 0.02 * a + pose.spineX * 0.3, 0.06 * cyc * a, -0.035 * syc * a);
    rot('Head', -0.06 * a + pose.headX + nod, -0.04 * cyc * a, 0.02 * syc * a + pose.headZ);
    if (bones['Neck']) rot('Neck', pose.headX * 0.35, 0, pose.headZ * 0.4);
    // lengan: ayun gait berlawanan kaki sesisi, blend ke pose
    const arm = (side, hipOpp, px, pz, pe, pey, extra) => {
      const flex = hipOpp * 0.72;
      const b = bones[side + 'UpperArm']; if (!b) return;
      b.quaternion.copy(rest[side + 'UpperArm']);
      const zDown = side === 'Left' ? -1.24 : 1.24;
      b.rotateZ(lerp(pz, zDown, a));
      b.rotateX(lerp(px + extra, 0, a));
      b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -flex * a));
      const elbGait = (24 + 16 * Math.max(0, flex / 0.35)) * D2R * a + 0.08;
      const lb = bones[side + 'LowerArm']; if (!lb) return;
      lb.quaternion.copy(rest[side + 'LowerArm']);
      lb.rotateY(pey * (1 - a));
      lb.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lerp(pe, -elbGait, a)));
    };
    arm('Left', hipR, pose.aLX, pose.aLZ, pose.eL, pose.eLY, pumpOsc);
    arm('Right', hipL, pose.aRX, pose.aRZ, pose.eR, pose.eRY, -pumpOsc + tap);
    applyFists();
    const lieY = lerp(0, 0.98, lie);
    heroGroup.position.set(hx, hy + bounce + lieY, hz + 0.028 * syc * a);
    heroGroup.quaternion.setFromEuler(new THREE.Euler(0, faceY, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-lie * Math.PI / 2, 0, 0)));
    heroShadow.position.set(hx, 0.01, hz);
    heroShadow.material.opacity = 0.34 * (1 - lie * 0.5);
    window.__heroState = { x: hx, z: hz, amp, phase, lie };
  }

  // ================= THEATRE.JS =================
  const EASE = [0.42, 0, 0.58, 1], OUT = [0.16, 1, 0.3, 1];
  const CAMK = [
    [0, 0.65, 1.44, 4.55, -0.02, 1.2, 0.3], [4.3, 0.55, 1.46, 4.4, 0.02, 1.16, 0.2],
    [10.4, 2.25, 1.72, 5.9, 0.85, 1.12, -0.35], [13.5, -0.35, 1.88, 6.6, -0.7, 1.4, -0.9],
    [15.38, -1, 2.08, 7, -0.35, 1.5, -1], [15.45, 117.6, 2.32, 8.55, 120, 1.67, -1.4],
    [18.5, 118.9, 1.95, 7.95, 120.1, 1.62, -1.7], [21, 121.9, 1.95, 7.75, 120.4, 1.67, -2],
    [22.05, 121.85, 1.95, 6.75, 120.4, 1.6, -2.1], [IMPACT_T, 121.6, 1.85, 7.1, 120.4, 1.68, -2.25],
    [22.75, 121.7, 1.98, 7.85, 120.4, 1.62, -1.85], [24.5, 119, 2.22, 8.15, 120.15, 1.52, -1.1],
    [24.57, 237.4, 2.32, 8.55, 240, 1.67, -1.5], [28.5, 238.4, 1.95, 7.85, 239.4, 1.57, -1.85],
    [33, 240.8, 1.95, 7.85, 240.1, 1.52, -1.5], [37.5, 242.2, 2.52, 7.05, 241.5, 1.07, -1.25],
    [40.09, 238.9, 2.22, 7.6, 240.15, 1.5, -1.1], [40.16, 356.4, 2.3, 7.85, 360, 1.62, -1.1],
     [44.5, 358.7, 1.8, 6.5, 359.65, 1.4, -0.8], [48.5, 360.95, 1.75, 6.55, 360.15, 1.27, -0.55],
    [52.5, 360.55, 1.66, 6, 360, 1.18, -0.35], [55.85, 360.25, 1.62, 5.8, 360, 1.15, -0.25],
  ];
  const camTrack = (i) => CAMK.map(k => [k[0], k[i]]);
  const TRACKS = {
    Cam: { x: camTrack(1), y: camTrack(2), z: camTrack(3), tx: camTrack(4), ty: camTrack(5), tz: camTrack(6) },
    PlatTease: { s: [[51.2, 0.001], [53.7, 0.001], [54.35, 1.18, OUT], [55.0, 1], [55.85, 1]] },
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
      sequence: { type: 'PositionalSequence', length: OLD_TOTAL, subUnitsPerUnit: 30, tracksByObject } } },
      revisionHistory: [], definitionVersion: '0.4.0' };
  }
  let theatreObjs = null, theatreSheet = null;
  try {
    const th = window.__theatre;
    const project = th.getProject('Waktu2', { state: buildState(TRACKS) });
    theatreSheet = project.sheet('Scene');
    theatreObjs = {};
    for (const [name, props] of Object.entries(TRACKS)) {
      const cfg = {}; for (const p of Object.keys(props)) cfg[p] = th.types.number(0);
      theatreObjs[name] = theatreSheet.object(name, cfg);
    }
    window.__theatreReady = true;
  } catch (e) { console.log('THEATRE FAIL', e && e.message); window.__theatreReady = false; }

  // ================= EFFEKSEER (impact terbesar, lain kecil) =================
  const FX_SCHEDULE = [
    { t: IMPACT_T, name: 'Simple_Ring_Shape1', x: 120, y: 2.55, z: -2.4, s: 0.85 },
    { t: IMPACT_T + 0.3, name: 'Simple_Sprite_FixedYAxis', x: 120, y: 1.9, z: -2.2, s: 0.16 },
    { t: 54.15, name: 'Simple_Ring_Shape1', x: 360, y: 1.6, z: -0.5, s: 0.42 },
    { t: 54.45, name: 'Simple_Sprite_FixedYAxis', x: 360, y: 1.2, z: -0.7, s: 0.08 },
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
  for (const id of ['series', 'hook', 'sinyal', 'hape', '17', '24', '264', '65', 'tidur', 'alarm', 'tanya', 'tease'])
    cardEls[id] = document.getElementById('card-' + id);
  function setCard(el, t0, t1, t) {
    if (!el) return;
    if (t < t0 || t >= t1) { el.style.opacity = '0'; return; }
    const a = Math.min(t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t), 1 - ss(t1 - 0.15, t1, t));
    el.style.opacity = a.toFixed(3);
    el.style.transform = `scale(${lerp(0.92, 1, t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t)).toFixed(4)})`;
  }
  function popScale(t, t0, dur = 0.45, over = 0.22) {
    const s = ss(t0, t0 + dur, t);
    return Math.max(0.001, s * (1 + Math.sin(Math.min(1, s) * Math.PI) * over));
  }
  const tlMats = [tlR, tlY, tlG].map(m => m.material);
  function updateProps(t) {
    npcs.forEach((h, i) => h.update(t + i * 3));
    // jam A: mulai 03.00, L2 jarum berputar cepat ke pagi, matahari terbit
    const spin = ss(10.43, 15.2, t);
    clockA.mh.rotation.z = -spin * Math.PI * 2 * 3;
    clockA.hh.rotation.z = -Math.PI / 2 - spin * Math.PI / 2;
    sunA.position.y = -1.58 + spin * 2.05; sunA.visible = spin > 0.02;
    moonA.position.y = 0.75 + spin * 0.9;
    const dawn = new THREE.Color('#3B3F7A').lerp(new THREE.Color('#8A6FA8'), spin);
    wallA1.material.color.copy(dawn);
    screenA.material.emissiveIntensity = 0.75 + Math.sin(t * 6) * 0.25;
    // meter B: jarum turun L3, RUNTUH di impact 22.28 + speed lines + ring
    let needleA = lerp(0.9, 0.05, ss(16.2, 19.9, t));
    const crash = ss(IMPACT_T, IMPACT_T + 0.27, t);
    needleA = lerp(needleA, -2.0, crash);
    if (t > IMPACT_T && t < IMPACT_T + 1.1) needleA += Math.sin((t - IMPACT_T) * 34) * 0.09 * Math.exp(-(t - IMPACT_T) * 3.2);
    needle.rotation.z = needleA;
    meter.position.x = (t > IMPACT_T && t < IMPACT_T + 0.6) ? Math.sin((t - IMPACT_T) * 55) * 0.05 * Math.exp(-(t - IMPACT_T) * 5) : 0;
    plat17.scale.setScalar(popScale(t, 16.2));
    plat24.scale.setScalar(popScale(t, 20.5));
    platLar.scale.setScalar(popScale(t, IMPACT_T + 0.05, 0.4, 0.3));
    const slWin = ss(IMPACT_T, IMPACT_T + 0.12, t) * (1 - ss(IMPACT_T + 0.55, IMPACT_T + 0.95, t));
    speedLines.forEach((s, i) => s.scale.setScalar(Math.max(0.001, slWin * (0.8 + (i % 3) * 0.25))));
    const ringS = ss(IMPACT_T, IMPACT_T + 0.5, t) * (1 - ss(IMPACT_T + 0.6, IMPACT_T + 1.0, t));
    impactRing.scale.setScalar(Math.max(0.001, ringS * 2.6));
    const tlState = t < 16.2 ? 2 : (t < IMPACT_T ? 1 : 0);
    tlMats.forEach((m, i) => { m.emissive = new THREE.Color(i === tlState ? ['#C0392B', '#E9B44C', '#2A9D8F'][i] : '#000000'); m.emissiveIntensity = i === tlState ? 0.9 : 0; });
    // lab C
    plat264.scale.setScalar(popScale(t, 27.5));
    plat11.scale.setScalar(popScale(t, 29.6));
    calPage.rotation.z = -ss(25.2, 30.5, t) * 0.18;
    calPage.position.x = ss(25.2, 30.5, t) * 0.08;
    const swap65 = ss(33.9, 34.4, t);
    platCount.scale.setScalar(Math.max(0.001, 1 - swap65 * 0.85));
    plat65.scale.setScalar(popScale(t, 34.15, 0.45, 0.26));
    platTidur.scale.setScalar(popScale(t, 37.4));
    zzz.forEach((z, i) => {
      const s = popScale(t, 37.9 + i * 0.55, 0.5, 0.15);
      z.scale.setScalar(s);
      z.position.y = 1.55 + i * 0.42 + Math.sin(t * 2 + i) * 0.04;
    });
    // teras D: alarm berdering L8
    alarmD.rotation.z = (t > 40.2 && t < 47.4) ? Math.sin(t * 42) * 0.035 : 0;
    plat79.position.y = 2.7 + Math.sin(t * 2.2) * 0.03;
    sunD.position.y = 3.9 + ss(40.2, 55.85, t) * 0.35;
    if (theatreSheet && theatreObjs) {
      theatreSheet.sequence.position = clamp(t, 0, OLD_TOTAL - 0.001);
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
    setCard(cardEls.series, 0, 51.18, t);
    setCard(cardEls.hook, 0, 4.3, t);
    setCard(cardEls.sinyal, 4.3, 10.43, t);
    setCard(cardEls.hape, 10.43, 15.45, t);
    setCard(cardEls['17'], 15.45, 20.21, t);
    setCard(cardEls['24'], 20.21, 24.57, t);
    setCard(cardEls['264'], 24.57, 30.99, t);
    setCard(cardEls['65'], 30.99, 35.76, t);
    setCard(cardEls.tidur, 35.76, 40.19, t);
    setCard(cardEls.alarm, 40.19, 47.57, t);
    setCard(cardEls.tanya, 47.57, 51.18, t);
    setCard(cardEls.tease, 51.18, OLD_TOTAL, t);
  }
  const WARP=[[0,0],[4.30,4.30],[9.63,10.43],[13.911,15.45],[17.803,20.21],[19.743,22.28],[21.833,24.57],[27.355,30.987],[31.105,35.757],[34.709,40.187],[40.004,47.573],[43.304,51.183],[47.20,55.85]];
  function warp(t){ for(let i=0;i<WARP.length-1;i++){const a=WARP[i],b=WARP[i+1]; if(t>=a[0]&&t<=b[0]) return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);} return OLD_TOTAL; }
  function applyFrame(rawT) {
    const t = warp(clamp(rawT, 0, TOTAL));
    updateHero(t);
    updateProps(t);
    updateCards(t);
  }
  function recordFrame(tt) { applyFrame(tt + TOFF); }
  let startWall = null;
  function update(now) {
    if (startWall === null) startWall = now;
    applyFrame(((now - startWall) * 0.001) % TOTAL);
  }
  window.__physicsReport = { rig: 'technician-56joint-gait-riset', theatre: !!theatreObjs, impactT: IMPACT_T, fxBeats: FX_SCHEDULE.map(s => s.t) };
  return { group, recordFrame, update };
}
