// Uang & Hidup #4 "Semua Harga Sama" — kit v5.1 clay diorama.
// Kombinasi baru: Theatre.js (@theatre/core, bundle lokal) mengoreografi
// kamera antar-set + plat harga; Effekseer WebGL resmi = VFX payoff.
// Semua gerak deterministik fungsi t; recordFrame(tt)=applyFrame(tt+TOFF).
import * as THREE from 'three';
import { PALETTE, makeMat, roundedBox, contactShadow, makeLabelPlate, makeHero } from './kit.js';

export function buildScene() {
  const TOTAL = 58.6;
  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
  const group = new THREE.Group();
  const gA = new THREE.Group(), gB = new THREE.Group(), gC = new THREE.Group(), gD = new THREE.Group();
  gB.position.x = 120; gC.position.x = 240; gD.position.x = 360;
  group.add(gA, gB, gC, gD);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let seed = 20261214;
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
    box(g, 0.5, 0.5, 0.08, 0.5, 1.05, 0.92, '#A8D8EA', 'glass');
    box(g, 0.34, 0.75, 0.34, 0.68, 2.35, -0.35, '#B08968');
    return g;
  }
  function bread(p, x, y, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g);
    const b = ball(g, 0.34, 0, 0.16, 0, '#D9A05B'); b.scale.set(1.35, 0.72, 0.85);
    for (let i = -1; i <= 1; i++) { const sc = box(g, 0.035, 0.03, 0.34, i * 0.17, 0.38, 0, '#B57B38', 'toy', 0.01); sc.rotation.y = 0.35; }
    return g;
  }
  function stall(p, x, z, awning = '#17663C') {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    box(g, 2.2, 0.85, 1.1, 0, 0.43, 0, '#9C6B4E');
    box(g, 2.35, 0.1, 1.25, 0, 0.9, 0, '#B08968');
    for (const sx of [-1.05, 1.05]) cyl(g, 0.05, 0.05, 2.1, sx, 1.05, 0.45, '#7B5438');
    for (let i = 0; i < 6; i++) {
      const a = box(g, 0.42, 0.07, 1.5, -1.05 + i * 0.42, 2.18, 0.05, i % 2 ? '#F4F1EA' : awning, 'cloth', 0.03);
      a.rotation.x = 0.16;
    }
    return g;
  }
  function ground(p, c = '#A8C686') {
    const gnd = cyl(p, 6.4, 6.9, 0.5, 0, -0.26, -0.6, c, 'floor'); gnd.castShadow = false;
    box(p, 2.0, 0.07, 7.5, 0, 0.02, 0.9, '#E8D8AE', 'floor', 0.03).castShadow = false;
    for (let i = 0; i < 26; i++) ball(p, 0.07 + rng() * 0.06, -4.6 + rng() * 9.2, 0.07, -3.4 + rng() * 6.4, ['#FF8FAB', '#FFD166', '#F4F1EA'][i % 3]);
  }
  function lamp(p, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    cyl(g, 0.05, 0.09, 2.6, 0, 1.3, 0, '#363B42', 'metal');
    const bulb = ball(g, 0.17, 0, 2.72, 0, '#FFF1C1', 'glass');
    bulb.material = new THREE.MeshStandardMaterial({ color: '#FFF1C1', emissive: '#F5C45E', emissiveIntensity: 0.9, roughness: 0.3 });
    box(g, 0.42, 0.07, 0.42, 0, 2.92, 0, '#2B3036', 'metal', 0.02);
    return g;
  }
  const npcs = [];
  function npc(p, x, z, shirt, ry = 0, s = 0.92) {
    const h = makeHero({ shirt, skin: PALETTE.skin, hair: '#3A2A20', pants: '#5A6B72', blinkSeed: 3 + npcs.length * 7 });
    h.group.position.set(x, 0, z); h.group.rotation.y = ry; h.group.scale.setScalar(s);
    const sh = contactShadow(0.7, 0.3); sh.position.y = 0.005; h.group.add(sh);
    p.add(h.group); npcs.push(h); return h;
  }
  function queue(p, x0, z0, n, dx = 0.62, dz = 0.28) {
    const cols = ['#4A7C9B', '#7E997A', '#C98A5A', '#8A6BA8', '#5A8A7A', '#B85A6B'];
    const out = [];
    for (let i = 0; i < n; i++) out.push(npc(p, x0 + i * dx, z0 + i * dz, cols[i % cols.length], -0.5 + (i % 3) * 0.22));
    return out;
  }

  // ================= SET A: Pasar Satu Harga =================
  ground(gA, '#8FB573');
  house(gA, -3.6, -3.2, 1.05); house(gA, 3.9, -3.5, 0.95, '#EAD9C2', '#A85A44');
  tree(gA, -4.4, -1.6, 1.1); tree(gA, 4.5, -1.4, 1.0); tree(gA, 2.9, -3.9, 0.85);
  lamp(gA, -3.1, 1.6); lamp(gA, 3.4, 1.9);
  const stallA = stall(gA, -1.7, -1.15);
  const breadA = bread(gA, -1.7, 0.95, -1.05, 1.5);
  plate(gA, 'ROTI', -1.7, 1.95, -0.55, 0.8, { bg: '#F4F1EA', ink: '#17663C' });
  const platBreadA = plate(gA, 'Rp50 RIBU', -1.7, 0.62, -0.5, 1.15);
  const houseA = house(gA, 1.95, -1.5, 1.12);
  plate(gA, 'RUMAH', 1.95, 2.62, -0.62, 0.9, { bg: '#F4F1EA', ink: '#17663C' });
  const platHouseA = plate(gA, 'Rp50 RIBU', 1.95, 1.45, -0.48, 1.15);
  // sepeda mini di tengah belakang
  const bike = new THREE.Group(); bike.position.set(0.15, 0, -2.5); gA.add(bike);
  for (const wx of [-0.42, 0.42]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 28), makeMat('metal', '#363B42'));
    w.position.set(wx, 0.3, 0); w.castShadow = true; bike.add(w);
  }
  const bar1 = cyl(bike, 0.035, 0.035, 0.95, 0, 0.62, 0, '#C0392B', 'metal'); bar1.rotation.z = Math.PI / 2 - 0.18;
  box(bike, 0.34, 0.07, 0.2, -0.38, 0.82, 0, '#7B5438');
  plate(gA, 'SEPEDA Rp50 RIBU', 0.15, 1.35, -2.42, 1.25, { bg: '#F4F1EA', ink: '#17663C' });
  const queueA = queue(gA, 2.9, 0.2, 5, 0.5, 0.5);
  npc(gA, -3.3, 0.4, '#C98A5A', 0.7);
  // plat raksasa jatuh (Theatre beat hero utama)
  const platGiant = plate(gA, 'SEMUA Rp50 RIBU', 0.1, 3.05, -2.7, 1.95, { bg: '#17663C', ink: '#F4F1EA' });

  // ================= SET B: Antrean + roti menyusut =================
  ground(gB, '#93B877');
  house(gB, 2.5, -2.6, 1.35); house(gB, -3.9, -3.3, 0.95, '#EAD9C2');
  tree(gB, -4.4, -1.5, 1.05); tree(gB, 4.6, -1.2, 0.95);
  lamp(gB, -3.2, 1.7);
  plate(gB, 'Rp50 RIBU', 2.5, 1.9, -1.45, 1.3);
  const soldOut = plate(gB, 'STOK HABIS!', 2.5, 2.75, -1.5, 1.45, { bg: '#C0392B', ink: '#F4F1EA' });
  soldOut.scale.setScalar(0.001);
  const queueB = queue(gB, -0.6, 1.5, 7, 0.55, -0.34);
  const stallB = stall(gB, -2.5, -1.2, '#C65A3A');
  const breadB = bread(gB, -2.5, 0.95, -1.1, 1.7);
  plate(gB, 'ROTI Rp50 RIBU', -2.5, 0.6, -0.55, 1.25);
  // barang bagus disembunyikan: peti tertutup + barang jelek di depan
  box(gB, 1.15, 0.75, 0.8, 0.4, 0.38, -2.2, '#7B5438');
  plate(gB, 'BAGUS: DISEMBUNYIKAN', 0.4, 1.05, -1.78, 1.5, { bg: '#363B42', ink: '#F4F1EA' });
  ball(gB, 0.3, -0.7, 0.3, -1.9, '#9A8F7A'); box(gB, 0.55, 0.45, 0.5, -1.25, 0.23, -1.8, '#8F8578', 'toy', 0.08).rotation.z = 0.18;
  plate(gB, 'JELEK: Rp50 RIBU', -1.0, 0.95, -1.7, 1.3, { bg: '#F4F1EA', ink: '#8A4A2A' });
  npc(gB, 3.6, 0.6, '#4A7C9B', -0.8);

  // ================= SET C: Woolworth + digit kiri =================
  ground(gC, '#A9B184');
  // toko Woolworth
  const shop = new THREE.Group(); shop.position.set(-1.9, 0, -2.2); gC.add(shop);
  box(shop, 3.4, 2.5, 1.6, 0, 1.25, 0, '#E8DCC4', 'wall', 0.06);
  box(shop, 3.7, 0.28, 1.9, 0, 2.62, 0, '#8A4A3A', 'toy', 0.05);
  plate(shop, 'WOOLWORTH 1879', 0, 2.25, 0.84, 2.2, { bg: '#5A3A2A', ink: '#F4E8C8' });
  box(shop, 1.15, 1.15, 0.08, -0.95, 1.05, 0.82, '#A8D8EA', 'glass');
  box(shop, 0.72, 1.5, 0.08, 0.75, 0.75, 0.82, '#7B5438');
  plate(shop, '5 SEN', -1.25, 1.55, 0.9, 0.85);
  plate(shop, '10 SEN', -0.55, 1.55, 0.9, 0.85);
  for (let i = 0; i < 5; i++) ball(shop, 0.14, -1.35 + i * 0.22, 0.78, 0.88, ['#E4572E', '#FFD166', '#2A9D8F', '#FF8FAB', '#4361EE'][i]);
  tree(gC, 4.4, -2.6, 1.0); tree(gC, -4.5, -1.4, 0.95);
  lamp(gC, 3.6, 1.6);
  house(gC, 4.1, -3.6, 0.85, '#EAD9C2');
  queue(gC, -2.9, 0.7, 4, 0.6, 0.36);
  // plat digit kiri raksasa
  const plat9900 = plate(gC, '9.900', 1.7, 1.8, -2.0, 1.4, { bg: '#17663C', ink: '#F4F1EA', title: 'TERASA MURAH' });
  const plat10000 = plate(gC, '10.000', 3.15, 1.35, -2.3, 1.35, { bg: '#8F8578', ink: '#F4F1EA', title: 'TERASA MAHAL' });
  cyl(gC, 0.05, 0.07, 1.15, 1.7, 0.58, -2.05, '#7B5438');
  cyl(gC, 0.05, 0.07, 0.85, 3.15, 0.43, -2.35, '#7B5438');
  bread(gC, 1.55, 0.02, -0.75, 1.15);
  // koin sinyal
  const coin = cyl(gC, 0.62, 0.62, 0.12, -0.2, 1.55, -2.9, '#E9B44C', 'metal');
  coin.rotation.x = Math.PI / 2;
  plate(gC, 'Rp', -0.2, 1.55, -2.8, 0.7, { bg: '#E9B44C', ink: '#7A4A12' });

  // ================= SET D: Teras senja finale =================
  ground(gD, '#A8A06E');
  house(gD, -3.4, -3.0, 1.1, '#F0DFC4', '#B85A44'); house(gD, 3.8, -3.2, 1.0, '#EAD9C2');
  tree(gD, -4.5, -1.3, 1.05, '#7E997A'); tree(gD, 4.6, -1.2, 0.95, '#7E997A');
  lamp(gD, -2.9, 1.5); lamp(gD, 3.1, 1.7);
  box(gD, 3.6, 0.22, 2.2, 0, 0.11, -0.9, '#C9B896', 'floor', 0.05);
  const loafD = bread(gD, 1.35, 0.22, -0.55, 1.25);
  const platSama1 = plate(gD, 'SAMA', -1.55, 1.7, -1.6, 1.05, { bg: '#17663C', ink: '#F4F1EA', title: 'ROTI' });
  const platSama2 = plate(gD, 'SAMA', 0, 2.15, -2.1, 1.05, { bg: '#17663C', ink: '#F4F1EA', title: 'SEPEDA' });
  const platSama3 = plate(gD, 'SAMA', 1.55, 1.7, -1.6, 1.05, { bg: '#17663C', ink: '#F4F1EA', title: 'RUMAH' });
  for (const px of [-1.55, 0, 1.55]) cyl(gD, 0.045, 0.06, 1.35, px, 0.68, px === 0 ? -2.15 : -1.65, '#7B5438');
  npc(gD, -2.6, 0.5, '#7E997A', 0.6); npc(gD, 2.7, 0.7, '#C98A5A', -0.6);

  // ================= HERO =================
  const hero = makeHero({ shirt: PALETTE.heroShirt, skin: PALETTE.skin, hair: PALETTE.hair, pants: PALETTE.denim, blinkSeed: 7 });
  const hsh = contactShadow(0.78, 0.35); hsh.position.y = 0.005; hero.group.add(hsh);
  group.add(hero.group);

  const ACTIONS = [
    [-1.55, () => { hero.teleport(-0.15, 0, 1.55, 0.25); hero.setExpression('surprised');
      hero.setPose({ shoulderR: { x: -1.25, z: -0.3 }, elbowR: { x: -0.3 }, shoulderL: { x: -0.4, z: 0.5 }, head: { x: -0.1, z: 0.07 } }); }],
    [1.6, () => hero.setPose({ shoulderL: { x: -1.55, z: 0.32 }, elbowL: { x: -0.2 }, shoulderR: { x: -0.35, z: -0.55 }, head: { z: -0.07 } })],
    [3.4, () => { hero.hop(0.14); }],
    [5.0, () => { hero.setExpression('happy'); hero.walkTo({ x: 1.15, z: 0.75 }, { speed: 1.55 });
      hero.setPose({ upper: { x: 0.2 }, shoulderR: { x: 0.3 }, shoulderL: { x: -0.55 } }); }],
    [7.2, () => { hero.faceTo({ x: 1.95, z: -1.5 }); hero.setPose({ shoulderR: { x: -1.7, z: -0.25 }, elbowR: { x: -0.15 }, shoulderL: { x: -0.6, z: 0.5 } }); }],
    [10.5, () => hero.setPose({ shoulderL: { x: -1.9, z: 0.35 }, elbowL: { x: -0.3 }, shoulderR: { x: -0.5, z: -0.6 }, head: { z: 0.06 } })],
    [13.5, () => { hero.walkTo({ x: 0.2, z: 1.35 }, { speed: 1.1 }); }],
    [16.55, () => { hero.teleport(118.2, 0, 1.9, 0.45); hero.setExpression('surprised');
      hero.setPose({ shoulderR: { x: -1.3, z: -0.2 }, shoulderL: { x: -0.3, z: 0.42 }, head: { x: -0.08 } }); }],
    [19.0, () => { hero.walkTo({ x: 119.3, z: 1.0 }, { speed: 0.9 }); hero.setExpression('worried'); }],
    [21.2, () => hero.setPose({ shoulderL: { x: -1.5, z: 0.3 }, elbowL: { x: -0.25 }, shoulderR: { x: -0.35, z: -0.5 } })],
    [23.6, () => { hero.walkTo({ x: 121.2, z: 1.25 }, { speed: 1.1 }); hero.setExpression('surprised'); }],
    [25.8, () => { hero.faceTo({ x: 120.4, z: -2.0 }); hero.setPose({ shoulderR: { x: -1.95, z: -0.18 }, elbowR: { x: -0.15 }, shoulderL: { x: -0.65, z: 0.5 }, head: { x: -0.12 } }); }],
    [28.85, () => { hero.teleport(238.1, 0, 1.9, 0.5); hero.setExpression('normal');
      hero.setPose({ shoulderR: { x: -1.05, z: -0.3 }, elbowR: { x: -0.45 }, shoulderL: { x: -0.3, z: 0.42 } }); }],
    [31.5, () => { hero.walkTo({ x: 239.2, z: 0.95 }, { speed: 0.9 }); }],
    [34.0, () => hero.setPose({ shoulderL: { x: -1.4, z: 0.32 }, shoulderR: { x: -0.35, z: -0.5 }, head: { z: -0.07 } })],
    [36.8, () => { hero.faceTo({ x: 241.6, z: -1.7 }); hero.setExpression('surprised');
      hero.setPose({ shoulderR: { x: -1.8, z: -0.22 }, elbowR: { x: -0.2 }, shoulderL: { x: -0.6, z: 0.48 } }); }],
    [40.2, () => { hero.walkTo({ x: 240.7, z: 1.15 }, { speed: 0.95 }); hero.setExpression('happy'); }],
    [43.8, () => hero.setPose({ shoulderL: { x: -1.15, z: 0.4 }, elbowL: { x: -0.45 }, shoulderR: { x: -0.5, z: -0.35 }, head: { z: 0.06 } })],
    [46.2, () => { hero.setPose({ shoulderR: { x: -0.85, z: -0.75 }, shoulderL: { x: -0.55, z: 0.95 }, upper: { x: -0.04, z: 0.03 } }); }],
    [47.9, () => hero.hop(0.12)],
    [48.35, () => { hero.teleport(358.9, 0, 1.6, 0.45); hero.setExpression('happy');
      hero.setPose({ shoulderR: { x: -1.05, z: -0.28 }, shoulderL: { x: -0.4, z: 0.44 } }); }],
    [50.2, () => hero.walkTo({ x: 360.7, z: 0.25 }, { speed: 1.05 })],
    [51.9, () => { hero.pickUp(loafD, 1, { hand: 'R' }); }],
    [52.9, () => hero.walkTo({ x: 360, z: 0.95 }, { speed: 0.85 })],
    [54.4, () => { hero.faceTo({ x: 360, z: 9 }); hero.setPose({ shoulderL: { x: -2.0, z: 0.4 }, elbowL: { x: -0.35 }, head: { x: -0.08, z: 0.05 } }); }],
    [56.6, () => hero.hop(0.12)],
    [57.7, () => hero.setPose({ shoulderL: { x: -0.55, z: 0.45 }, shoulderR: { x: -0.45, z: -0.3 } })],
  ];
  let simT = -1.6, firedIdx = 0;
  function advanceSim(targetT) {
    if (targetT < simT - 1e-6) { // seek mundur: replay deterministik
      simT = -1.6; firedIdx = 0;
      loafD.position.set(1.35, 0.22, -0.55); loafD.scale.setScalar(1.25);
      if (loafD.parent !== gD) gD.add(loafD);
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
  // Track keyframe bezier: kamera (transisi antar-set + dolly), plat raksasa
  // (beat hero utama frame 0), pop plat SAMA + plat 9.900.
  const EASE = [0.42, 0, 0.58, 1], OUT = [0.16, 1, 0.3, 1], IN = [0.7, 0, 0.84, 0];
  const CAMK = [
    [0.0, -2.6, 2.25, 7.8999999999999995, 0.0, 1.05, -0.3], [2.5, -1.6, 2.05, 7.1000000000000005, 0.2, 1.0, -0.4],
    [5.0, 1.8, 2.15, 6.9, 0.6, 1.0, -0.6], [8.8, 2.6, 2.35, 7.3, 1.2, 1.1, -1.0],
    [12.0, 0.4, 2.55, 8.1, 0.8, 1.2, -1.2], [16.8, -1.8, 2.75, 6.9, 0.6, 1.2, -0.9],
    [17.2, 117.2, 2.95, 8.299999999999999, 120.0, 1.3, -1.0], [20.0, 118.0, 2.25, 7.1000000000000005, 119.0, 1.1, -0.8],
    [23.2, 121.8, 2.25, 6.7, 120.8, 1.1, -0.8], [26.0, 122.4, 2.45, 7.3, 121.0, 1.2, -1.0],
    [29.0, 119.0, 2.65, 7.1000000000000005, 120.4, 1.2, -0.9], [29.4, 237.2, 2.95, 8.299999999999999, 240.0, 1.3, -1.0],
    [32.0, 238.0, 2.25, 7.1000000000000005, 239.0, 1.1, -0.8], [36.4, 241.8, 2.25, 6.9, 240.8, 1.15, -0.9],
    [40.0, 242.6, 2.35, 6.7, 241.4, 1.2, -1.0], [43.5, 240.2, 2.25, 7.3, 240.4, 1.1, -0.6],
    [48.15, 238.8, 2.55, 7.1000000000000005, 240.0, 1.15, -0.5], [48.6, 357.2, 2.85, 8.1, 360.0, 1.25, -0.6],
    [51.0, 358.6, 2.2, 7.1000000000000005, 359.8, 1.1, -0.3], [53.8, 361.6, 2.3, 7.1000000000000005, 360.4, 1.15, -0.5],
    [56.0, 360.8, 2.25, 6.9, 360.2, 1.15, -0.4], [58.6, 360.2, 2.2, 6.7, 360.0, 1.12, -0.2],
  ];
  const WHIP = [0.88, 0, 0.12, 1]; // dwell di set, whip di tengah antar-set
  const camTrack = (i) => CAMK.map(k => [16.8, 29.0, 48.15].includes(k[0]) ? [k[0], k[i], WHIP] : [k[0], k[i]]);
  const TRACKS = {
    Cam: { x: camTrack(1), y: camTrack(2), z: camTrack(3), tx: camTrack(4), ty: camTrack(5), tz: camTrack(6) },
    PlatGiant: {
      y: [[0, 4.3], [0.55, 3.0, IN], [0.8, 3.18, OUT], [1.05, 3.05], [16.4, 3.05], [17.2, 3.05]],
      rot: [[0, -0.14], [0.55, 0.05], [1.05, 0], [17.2, 0]],
      s: [[0, 0.6], [0.55, 1.08, OUT], [0.9, 1], [17.2, 1]],
    },
    Plat9900: { s: [[36.4, 0.85], [40.6, 0.85], [41.3, 1.22, OUT], [42.0, 1.08], [48.6, 1.08]] },
    PlatSama: { s: [[48.6, 0.7], [54.2, 0.7], [54.9, 1.18, OUT], [55.6, 1], [58.6, 1]] },
    SoldOut: { s: [[8.8, 0.001], [15.2, 0.001], [15.7, 1.25, OUT], [16.3, 1], [29.4, 1]] },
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
    const project = th.getProject('Uang4', { state: buildState(TRACKS) });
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
    { t: 15.45, name: 'Simple_Ring_Shape1', x: 0.6, y: 1.25, z: 0.1, s: 0.55 },
    { t: 15.75, name: 'Simple_Sprite_FixedYAxis', x: 0.6, y: 0.9, z: -0.2, s: 0.10 },
    { t: 41.15, name: 'Simple_Ring_Shape1', x: 240.9, y: 1.3, z: -0.4, s: 0.55 },
    { t: 41.45, name: 'Simple_Sprite_FixedYAxis', x: 240.9, y: 0.9, z: -0.7, s: 0.10 },
    { t: 55.9, name: 'Simple_Ring_Shape1', x: 360, y: 1.35, z: -0.5, s: 0.6 },
    { t: 56.25, name: 'Simple_Sprite_FixedYAxis', x: 360, y: 0.95, z: -0.8, s: 0.10 },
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
    fxCtx.update(2); // 60fps particle sim per 30fps frame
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
  for (const id of ['series', 'hook', 'antre', 'murah', 'roti', 'jelek', 'wool', 'digit', 'sinyal', 'tanya', 'tease'])
    cardEls[id] = document.getElementById('card-' + id);
  function setCard(el, t0, t1, t) {
    if (!el) return;
    if (t < t0 || t >= t1) { el.style.opacity = '0'; return; }
    const a = Math.min(t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t), 1 - ss(t1 - 0.15, t1, t));
    el.style.opacity = a.toFixed(3);
    el.style.transform = `scale(${lerp(0.92, 1, t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t)).toFixed(4)})`;
  }
  function updateProps(t) {
    // antrean A maju, B gelisah
    queueA.forEach((h, i) => { h.group.position.z = 0.2 + i * 0.5 - ss(5, 16, t) * 0.4; h.update(t + i); });
    queueB.forEach((h, i) => { h.group.position.x = -0.6 + i * 0.55 + Math.sin(t * 2.1 + i * 1.7) * 0.035; h.update(t + i * 2); });
    npcs.forEach((h, i) => { if (!queueA.includes(h) && !queueB.includes(h)) h.update(t + i * 3); });
    // roti B menyusut terukur 1.7 -> 0.55 selama L4
    const shrink = lerp(1.7, 0.55, ss(17.4, 22.4, t));
    breadB.scale.setScalar(shrink);
    // koin berputar, plat melayang halus
    coin.rotation.z = t * 0.7;
    platBreadA.position.y = 0.62 + Math.sin(t * 2.4) * 0.03;
    platHouseA.position.y = 1.45 + Math.sin(t * 2.4 + 1.2) * 0.03;
    // Theatre-driven
    if (theatreSheet && theatreObjs) {
      theatreSheet.sequence.position = clamp(t, 0, TOTAL - 0.001);
      const pg = theatreObjs.PlatGiant.value;
      platGiant.position.y = pg.y; platGiant.rotation.z = pg.rot; platGiant.scale.setScalar(Math.max(0.001, pg.s));
      plat9900.scale.setScalar(theatreObjs.Plat9900.value.s);
      const ps = theatreObjs.PlatSama.value.s;
      platSama1.scale.setScalar(ps); platSama2.scale.setScalar(ps); platSama3.scale.setScalar(ps);
      soldOut.scale.setScalar(Math.max(0.001, theatreObjs.SoldOut.value.s));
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
    setCard(cardEls.series, 0, 53.85, t);
    setCard(cardEls.hook, 0, 5.03, t);
    setCard(cardEls.antre, 5.03, 8.78, t);
    setCard(cardEls.murah, 8.78, 17.09, t);
    setCard(cardEls.roti, 17.09, 23.16, t);
    setCard(cardEls.jelek, 23.16, 29.04, t);
    setCard(cardEls.wool, 29.04, 36.45, t);
    setCard(cardEls.digit, 36.45, 43.52, t);
    setCard(cardEls.sinyal, 43.52, 48.42, t);
    setCard(cardEls.tanya, 48.42, 53.85, t);
    setCard(cardEls.tease, 53.85, TOTAL, t);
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
  window.__physicsReport = { rig: 'kit-v5.1-24pivot', theatre: !!theatreObjs, breadShrink: '1.7->0.55', loafMassKg: 1, fxBeats: FX_SCHEDULE.map(s => s.t) };
  return { group, recordFrame, update };
}
