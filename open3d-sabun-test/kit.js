// KIT ASET ANIME RHYTHMop v3 — perintah deaji 2026-12-18 09:59 + 10:12 + 10:22
// v2 "lebih anime": +6 set, +20 properti, +11 efek, +12 pose.
// v3 "aset general masa depan": +8 set lintas topik, +24 properti,
// +7 efek, +4 pose, NPC + hewan (lihat README).
// Diekstrak dari produksi terbukti: anime-style (gaya, acc 07:58) +
// anime-ecu fix3 (bahasa adegan ECU/eskalasi, acc Pendekatan A 09:22).
// Produksi baru WAJIB impor kit ini dulu; builder baru hanya bila kit
// tidak punya, lalu masukkan kembali ke kit + katalog README.md.
// Deterministik terhadap t (syarat render paralel GitHub Actions):
// tidak ada Math.random tanpa seed, tidak ada state antar-frame.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const D2R = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function seeded(seed = 7) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- Palet terkunci ----------
export const PALETTE = {
  ink: '#14102a', purple: '#A626FF', helmet: '#FFC400', orange: '#FF7A00',
  pink: '#FF2E63', sakura: '#FFB7D5', sakuraDeep: '#FF8FB5', yellow: '#FFE600',
  sun: '#FFE94D', sunRing: '#FFB703', sky: '#7ED6FF', skyDeep: '#2E9BFF',
  cyan: '#00B4D8', green: '#00E676', grass: '#58C24A', wood: '#7A4A21',
  woodLight: '#B07D4F', night: '#1E3A6E', nightDeep: '#23214F', red: '#C0392B',
};
// Mood latar per babak: background + fog + warna lantai panggung.
export const MOODS = {
  dawn:   { bg: '#FFD9A0', fog: '#FFE8C8', floor: '#C98A5A' },
  day:    { bg: '#BFE9FF', fog: '#D8F6FF', floor: '#7AC74F' },
  night:  { bg: '#23214F', fog: '#2B2A5E', floor: '#3A3566' },
  dusk:   { bg: '#FFE1B0', fog: '#FFE8C8', floor: '#3E3E52' },
  danger: { bg: '#FF5A5A', fog: '#FF8A7A', floor: '#26262E' },
  dream:  { bg: '#D8C7FF', fog: '#E4D9FF', floor: '#6B4FA1' },
  office: { bg: '#FFF3C4', fog: '#FFF8DC', floor: '#D9B380' },
  deepNight: { bg: '#16295C', fog: '#1E3A6E', floor: '#24365E' },
  sunrise:{ bg: '#FFC7D9', fog: '#FFDCE8', floor: '#C0392B' },
  park:   { bg: '#C8F2C8', fog: '#DFF6D8', floor: '#58C24A' },
  gate:   { bg: '#FFE600', fog: '#FFF3C4', floor: '#58C24A' },
  kitchen:{ bg: '#FFE8D6', fog: '#FFF3E4', floor: '#E8B07D' },
  market: { bg: '#FFF0C9', fog: '#FFF8DC', floor: '#D9A05B' },
  classroom:{ bg: '#DFF3FF', fog: '#EEF9FF', floor: '#B07D4F' },
  workshop:{ bg: '#D8E6F2', fog: '#EAF2F8', floor: '#7A8699' },
  beach:  { bg: '#AEE7FF', fog: '#DFF6FF', floor: '#F2D8A0' },
  living: { bg: '#FFE3EE', fog: '#FFF0F5', floor: '#C98A5A' },
  clinic: { bg: '#E2F6FF', fog: '#EEFBFF', floor: '#BFE3F2' },
  gym:    { bg: '#FFE1C9', fog: '#FFF0E2', floor: '#7A8699' },
  farm:   { bg: '#D8F6C8', fog: '#EEF9E2', floor: '#8A5A33' },
  city:   { bg: '#CDEBFF', fog: '#E2F4FF', floor: '#3E3E52' },
  space:  { bg: '#14102A', fog: '#23214F', floor: '#2B2A5E' },
  sea:    { bg: '#0E6BA8', fog: '#2E9BFF', floor: '#F2D8A0' },
  mountain:{ bg: '#D8F0FF', fog: '#EEF9FF', floor: '#58C24A' },
  station:{ bg: '#FFE8C8', fog: '#FFF3E4', floor: '#5A6B84' },
};

// ---------- Material cel + primitif ----------
const gradTex = (() => { const d = new Uint8Array([90, 160, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const mat = (c, e = 0) => new THREE.MeshToonMaterial({
  color: c, gradientMap: gradTex, emissive: c, emissiveIntensity: e * .35 });
export const basic = c => new THREE.MeshBasicMaterial({ color: c });
export function add(parent, geo, c, x, y, z, e = 0) {
  const m = new THREE.Mesh(geo, mat(c, e));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
export const box = (p, w, h, d, x, y, z, c, e = 0) => add(p, new THREE.BoxGeometry(w, h, d), c, x, y, z, e);
export const cyl = (p, rt, rb, h, x, y, z, c, e = 0) => add(p, new THREE.CylinderGeometry(rt, rb, h, 36), c, x, y, z, e);
export const sph = (p, r, x, y, z, c, e = 0) => add(p, new THREE.SphereGeometry(r, 24, 18), c, x, y, z, e);
export const cone = (p, r, h, x, y, z, c, e = 0) => add(p, new THREE.ConeGeometry(r, h, 28), c, x, y, z, e);
export const tor = (p, r, t, x, y, z, c, e = 0) => add(p, new THREE.TorusGeometry(r, t, 12, 64), c, x, y, z, e);

// ---------- Panggung: renderer, cahaya, lantai, awan, sakura ----------
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(MOODS.dawn.bg);
  scene.fog = new THREE.Fog(MOODS.dawn.fog, 16, 34);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8fd0ff', 1.6));
  const key = new THREE.DirectionalLight('#fff6e0', 3.0);
  key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const rim = new THREE.PointLight(PALETTE.purple, 45, 18); rim.position.set(-3.5, 3, -2); scene.add(rim);
  const floor = cyl(scene, 5.2, 5.6, .28, 0, -.14, -.6, MOODS.dawn.floor);
  // sakura/partikel pink (seeded = deterministik antar-chunk)
  const rnd = seeded(11), pgeo = new THREE.BufferGeometry(), ppos = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) { ppos[i * 3] = (rnd() - .5) * 10; ppos[i * 3 + 1] = rnd() * 6; ppos[i * 3 + 2] = -4 + rnd() * 5; }
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const sakura = new THREE.Points(pgeo, new THREE.PointsMaterial({
    color: PALETTE.sakura, size: .09, transparent: true, opacity: .85 }));
  scene.add(sakura);
  const clouds = [];
  for (let i = 0; i < 6; i++) { const cl = new THREE.Group();
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.42 - j * .06, 20, 14), basic('#ffffff'));
      b.position.set(j * .5 - .7, (j % 2) * .14, 0); b.scale.y = .55; cl.add(b); }
    cl.position.set(-5 + i * 2, 4.3 + (i % 3) * .5, -6); scene.add(cl); clouds.push(cl); }
  return { renderer, scene, camera, floor, sakura, clouds,
    setMood(mood) { const m = MOODS[mood] || MOODS.day;
      scene.background.set(m.bg); scene.fog.color.set(m.fog); floor.material = mat(m.floor); },
    updateAmbient(t, { clouds: showClouds = false, sakura: showSakura = false } = {}) {
      clouds.forEach((cl, i) => { cl.visible = showClouds; cl.position.x = -5 + i * 2 + Math.sin(t * .15 + i) * .4; });
      sakura.visible = showSakura; sakura.rotation.y = t * .04; sakura.position.y = -((t * .35) % 1.2); } };
}

// ---------- Efek anime ----------
export function makeSpeedLines() { // 集中線 impact frame, satu beat per episode
  const g = new THREE.Group();
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2;
    const l = box(g, .09, 1.5, .03, Math.cos(a) * 3.2, 2.5 + Math.sin(a) * 2.7, -2.4, '#ffffff', .6);
    l.rotation.z = a + Math.PI / 2; }
  g.visible = false;
  g.userData.baseScale = null;
  g.userData.update = t => { if (g.userData.baseScale === null) g.userData.baseScale = g.scale.x;
    g.rotation.z = t * .18; g.scale.setScalar(g.userData.baseScale * (1 + .12 * Math.sin(t * 22))); };
  return g; }
export function makeSweatDrops(n = 3) { // keringat anime saat goyah/panik
  const drops = [];
  for (let i = 0; i < n; i++) { const d = new THREE.Mesh(new THREE.ConeGeometry(.045, .13, 12), basic('#4DC9FF'));
    d.rotation.x = Math.PI; d.visible = false; drops.push(d); }
  return { drops, update(t, x, on) { drops.forEach((d, i) => { d.visible = on;
    if (on) { const a = t * 5 + i * 2.1;
      d.position.set(x + Math.sin(a) * .3, 1.98 + Math.cos(a * 1.3) * .14, .8); d.rotation.z = Math.sin(a) * .5; } }); } }; }
export function makeSunDisc(r = .95) {
  const g = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(r, 40), basic(PALETTE.sun)); g.add(sun);
  tor(g, r * 1.24, .06, 0, 0, 0, PALETTE.sunRing, .6); return g; }

// ---------- Properti ECU (interaksi wajib, bukan dekorasi) ----------
export function makeAlarmClock() { // jarum di userData.hands, lonceng kuning
  const g = new THREE.Group();
  tor(g, .62, .11, 0, 0, 0, PALETTE.pink, .3);
  cyl(g, .53, .53, .1, 0, 0, -.02, '#ffffff').rotation.x = Math.PI / 2;
  const h1 = box(g, .07, .42, .05, 0, 0, .1, PALETTE.ink); h1.geometry.translate(0, .18, 0); h1.rotation.z = -2.6;
  const h2 = box(g, .05, .55, .05, 0, 0, .12, PALETTE.pink); h2.geometry.translate(0, .24, 0);
  sph(g, .16, -.43, .72, 0, PALETTE.yellow, .6); sph(g, .16, .43, .72, 0, PALETTE.yellow, .6);
  g.userData.hands = [h1, h2]; return g; }
export function makeBattery() { // userData.setLevel(0..4, full)
  const g = new THREE.Group();
  box(g, 1.5, .62, .12, 0, 0, 0, PALETTE.ink); box(g, .16, .34, .12, .84, 0, 0, PALETTE.ink);
  const bars = []; for (let i = 0; i < 4; i++) bars.push(box(g, .3, .42, .14, -.52 + i * .35, 0, .02, PALETTE.green, .6));
  g.userData.setLevel = (level, full = false) => bars.forEach((b, i) => {
    b.visible = i < level; b.material = mat(full ? PALETTE.green : i < 2 ? PALETTE.pink : PALETTE.sunRing, .6); });
  return g; }
export function makeGauge() { // userData.needle, zona hijau->kuning->merah
  const g = new THREE.Group();
  tor(g, .85, .13, 0, 0, 0, PALETTE.ink);
  cyl(g, .76, .76, .09, 0, 0, -.03, '#ffffff').rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) { const a = Math.PI * (.85 - i * .28);
    box(g, .09, .3, .05, Math.cos(a) * .58, Math.sin(a) * .58, .04,
      i < 2 ? PALETTE.green : i < 5 ? PALETTE.sunRing : PALETTE.pink, .5).rotation.z = a - Math.PI / 2; }
  const needle = box(g, .09, .68, .05, 0, 0, .07, PALETTE.pink, .4); needle.geometry.translate(0, .26, 0);
  g.userData.needle = needle; return g; }
export function makeSignalX() { // sinyal hilang: ring sinyal + X merah
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) tor(g, .28 + i * .26, .045, 0, 0, 0, PALETTE.cyan, .6);
  const x1 = box(g, 1.5, .16, .06, 0, 0, .1, PALETTE.pink, .6); x1.rotation.z = .7;
  const x2 = box(g, 1.5, .16, .06, 0, 0, .1, PALETTE.pink, .6); x2.rotation.z = -.7;
  return g; }
export function makeSteeringWheel() { // utuh dalam frame (fix3: hub kuning + jari diagonal)
  const g = new THREE.Group();
  tor(g, .58, .1, 0, 0, 0, PALETTE.ink);
  box(g, 1.08, .13, .09, 0, 0, 0, PALETTE.ink); box(g, .13, .56, .09, 0, -.28, 0, PALETTE.ink);
  cyl(g, .17, .17, .14, 0, 0, .05, PALETTE.yellow, .35).rotation.x = Math.PI / 2;
  const d1 = box(g, .1, .52, .08, -.22, -.2, 0, PALETTE.ink); d1.rotation.z = .65;
  const d2 = box(g, .1, .52, .08, .22, -.2, 0, PALETTE.ink); d2.rotation.z = -.65;
  box(g, .15, .7, .15, 0, -.8, -.07, '#3A3A4A'); return g; }
export function makeCalendarCard(marked = 0) { // kecil, kepala merah + titik tanggal (fix3)
  const g = new THREE.Group();
  box(g, .4, .5, .035, 0, 0, 0, '#ffffff', .12);
  box(g, .4, .11, .045, 0, .195, .004, PALETTE.pink, .3);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 4; col++)
    box(g, .05, .05, .045, -.13 + col * .09, .06 - r * .11, .006,
      (r * 4 + col === marked) ? PALETTE.pink : '#8A93B8', .25);
  return g; }
export function makePhone() {
  const g = new THREE.Group();
  box(g, .8, 1.6, .09, 0, 0, 0, '#0d1b3e', .2);
  box(g, .65, 1.4, .04, 0, 0, .08, '#7dd7ff', .85); return g; }
export function makeCoffeeCup() {
  const g = new THREE.Group();
  cyl(g, .5, .38, .75, 0, 0, 0, '#ffffff'); tor(g, .27, .07, .57, 0, 0, '#ffffff');
  cyl(g, .45, .45, .06, 0, .4, 0, '#5B3416'); return g; }
export function makeCar(color = PALETTE.pink) { // foreground melintas / latar jalan
  const g = new THREE.Group();
  box(g, 2.6, .7, 1.1, 0, .55, 0, color); box(g, 1.4, .6, 1, 0, 1.15, 0, '#7dd7ff', .4);
  cyl(g, .36, .36, .24, -.85, .36, .55, PALETTE.ink).rotation.x = Math.PI / 2;
  cyl(g, .36, .36, .24, .85, .36, .55, PALETTE.ink).rotation.x = Math.PI / 2;
  sph(g, .22, 1.35, .62, .4, PALETTE.sun, .9); return g; }
export function makeTrafficLight() {
  const g = new THREE.Group();
  box(g, .16, 2.6, .16, 0, 1.3, 0, '#5A5A6E');
  sph(g, .3, 0, 2.85, 0, PALETTE.pink, .8); sph(g, .3, 0, 2.2, 0, PALETTE.yellow, .8);
  sph(g, .3, 0, 1.55, 0, PALETTE.green, .8); return g; }
export function makeTree(blossom = false, s = 1) {
  const g = new THREE.Group();
  cyl(g, .13 * s, .18 * s, 1.4 * s, 0, .7 * s, 0, PALETTE.wood);
  sph(g, .85 * s, 0, 1.85 * s, 0, blossom ? PALETTE.sakura : '#2FA84F');
  sph(g, .55 * s, .5 * s, 2.3 * s, 0, blossom ? PALETTE.sakuraDeep : '#2FA84F'); return g; }
export function makeBed(blanket = PALETTE.pink, frame = '#5B3A8E') {
  const g = new THREE.Group();
  box(g, 2.6, .4, 1.3, 0, .35, 0, '#7A4FD0'); box(g, 2.45, .25, 1.2, 0, .65, 0, blanket);
  box(g, .6, .2, .9, -.9, .85, 0, '#ffffff'); box(g, .18, 1.2, 1.3, -1.3, .8, 0, frame); return g; }


// ---------- Efek anime v2 (lebih anime, perintah deaji 2026-12-18 10:12) ----------
// Semua deterministik terhadap t: userData.update(t) murni, seeded.
function starGeo(r = .16, points = 4) { const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) { const a = i / (points * 2) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 ? r * .32 : r, x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }); }
function shapeMesh(points, depth, c, e = 0) { const s = new THREE.Shape();
  points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat(c, e));
  m.castShadow = true; return m; }
// Outline hitam untuk properti (gaya anime): kloning mesh BackSide diskala.
export function outlineGroup(g, k = 1.045) { const src = [];
  g.traverse(o => { if (o.isMesh) src.push(o); });
  for (const o of src) { const c = new THREE.Mesh(o.geometry,
      new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide }));
    c.position.copy(o.position); c.quaternion.copy(o.quaternion);
    c.scale.copy(o.scale).multiplyScalar(k); o.parent.add(c); }
  return g; }
export function makeSparkles(n = 10, color = PALETTE.yellow) { // kirakira berkilau
  const g = new THREE.Group(), rnd = seeded(31), stars = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(starGeo(.1 + rnd() * .12), basic(color));
    s.userData = { x: (rnd() - .5) * 2.6, y: .6 + rnd() * 2.6, ph: rnd() * 6.28 };
    g.add(s); stars.push(s); }
  g.userData.update = t => stars.forEach(s => { const u = s.userData;
    s.position.set(u.x, u.y + Math.sin(t * 2 + u.ph) * .08, -.6);
    s.scale.setScalar(.55 + .45 * Math.abs(Math.sin(t * 3 + u.ph))); s.rotation.z = t * 1.5 + u.ph; });
  return g; }
export function makeAngerVein() { // urat marah 💢 di dekat kepala
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4;
    const b = box(g, .09, .3, .05, Math.cos(a) * .17, Math.sin(a) * .17, 0, PALETTE.pink, .7);
    b.rotation.z = a - Math.PI / 2; }
  g.userData.update = t => g.scale.setScalar(1 + .16 * Math.sin(t * 14));
  return g; }
export function makeImpactBurst(color = PALETTE.yellow) { // ledakan bintang impact
  const g = new THREE.Group();
  const outer = new THREE.Mesh(starGeo(1.05, 9), basic(color)); g.add(outer);
  const inner = new THREE.Mesh(starGeo(.68, 9), basic('#ffffff')); inner.position.z = .04; g.add(inner);
  g.userData.baseScale = null;
  g.userData.update = t => { if (g.userData.baseScale === null) g.userData.baseScale = g.scale.x;
    g.rotation.z = Math.sin(t * 9) * .07;
    g.scale.setScalar(g.userData.baseScale * (1 + .07 * Math.sin(t * 18))); };
  return g; }
export function makeZzz() { // Zzz tidur melayang membesar
  const g = new THREE.Group(), zs = [];
  for (let i = 0; i < 3; i++) { const z = new THREE.Group(), s = .16 + i * .09;
    box(z, s, .05, .04, 0, s / 2, 0, PALETTE.skyDeep, .5);
    box(z, s, .05, .04, 0, -s / 2, 0, PALETTE.skyDeep, .5);
    const d = box(z, .05, s * 1.25, .04, 0, 0, 0, PALETTE.skyDeep, .5); d.rotation.z = .7;
    z.userData.ph = i * 2.1; g.add(z); zs.push(z); }
  g.userData.update = t => zs.forEach((z, i) => { const u = ((t * .45 + i / 3) % 1);
    z.position.set(u * .55, u * .8, 0); z.scale.setScalar(.6 + u * .9);
    z.visible = u < .92; });
  return g; }
export function makeDizzyStars() { // bintang pusing berputar di atas kepala
  const g = new THREE.Group(), stars = [];
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(starGeo(.13, 5), basic(PALETTE.yellow));
    g.add(s); stars.push(s); }
  g.userData.update = t => stars.forEach((s, i) => { const a = t * 3.4 + i / 5 * Math.PI * 2;
    s.position.set(Math.cos(a) * .42, Math.sin(a) * .14, Math.sin(a) * .18);
    s.rotation.z = t * 4 + i; });
  return g; }
export function makeHearts(n = 7) { // hati melayang (suka/syukur)
  const g = new THREE.Group(), rnd = seeded(47), hs = [];
  for (let i = 0; i < n; i++) { const h = new THREE.Group();
    sph(h, .11, -.09, .06, 0, PALETTE.pink, .5); sph(h, .11, .09, .06, 0, PALETTE.pink, .5);
    cone(h, .15, .24, 0, -.1, 0, PALETTE.pink, .5).rotation.x = Math.PI;
    h.userData = { x: (rnd() - .5) * 2.4, ph: rnd() }; g.add(h); hs.push(h); }
  g.userData.update = t => hs.forEach(h => { const u = (t * .3 + h.userData.ph) % 1;
    h.position.set(h.userData.x + Math.sin(t * 2 + u * 6) * .1, .7 + u * 2.4, -.7);
    h.scale.setScalar(.7 + u * .6); h.visible = u < .94; });
  return g; }
export function makeAura(color = PALETTE.purple) { // aura power-up menyala
  const g = new THREE.Group(), flames = [];
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .2,
    side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.21, 1.45, 10), m);
    const a = i / 9 * Math.PI * 2; f.userData = { a, ph: i * 1.7 };
    f.position.set(Math.cos(a) * .44, .72, Math.sin(a) * .24 - .1); g.add(f); flames.push(f); }
  g.userData.update = t => flames.forEach(f => { const u = f.userData;
    f.scale.set(1, .85 + .3 * Math.sin(t * 11 + u.ph), 1);
    f.rotation.z = Math.sin(t * 9 + u.ph) * .14; });
  return g; }
export function makeRain(n = 46) { // hujan anime garis miring
  const g = new THREE.Group(), rnd = seeded(61), drops = [];
  for (let i = 0; i < n; i++) { const d = box(g, .025, .34, .025, 0, 0, 0, '#7dd7ff', .7);
    d.rotation.z = .28; d.userData = { x: (rnd() - .5) * 6, y: rnd() * 4.6, z: -2.4 + rnd() * 2.6 };
    g.add(d); drops.push(d); }
  g.userData.update = t => drops.forEach(d => { const u = d.userData;
    d.position.set(u.x + ((t * 1.1) % 1) * .4, 4.6 - ((u.y + t * 3.4) % 4.6), u.z); });
  return g; }
export function makeConfetti(n = 40) { // confetti perayaan jatuh berputar
  const g = new THREE.Group(), rnd = seeded(73), cols = [PALETTE.pink, PALETTE.yellow,
    PALETTE.cyan, PALETTE.green, PALETTE.purple, PALETTE.orange], ps = [];
  for (let i = 0; i < n; i++) { const p = box(g, .11, .16, .015, 0, 0, 0, cols[i % 6], .45);
    p.userData = { x: (rnd() - .5) * 5, y: rnd() * 4.4, z: -2 + rnd() * 2, ph: rnd() * 6.28 };
    g.add(p); ps.push(p); }
  g.userData.update = t => ps.forEach(p => { const u = p.userData;
    p.position.set(u.x + Math.sin(t * 2.2 + u.ph) * .25, 4.4 - ((u.y + t * 1.15) % 4.4), u.z);
    p.rotation.set(t * 3 + u.ph, t * 2.1 + u.ph, u.ph); });
  return g; }
export function makeSteam() { // uap makanan/minuman naik
  const g = new THREE.Group(), puffs = [];
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false });
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), m);
    p.userData.ph = i / 6; g.add(p); puffs.push(p); }
  g.userData.update = t => puffs.forEach(p => { const u = (t * .55 + p.userData.ph) % 1;
    p.position.set(Math.sin(u * 9 + p.userData.ph * 6) * .14, u * .95, 0);
    p.scale.setScalar(.55 + u * 1.15); p.visible = u < .95; });
  return g; }
export function makeDustPuffs() { // debu lari di kaki
  const g = new THREE.Group(), puffs = [];
  const m = new THREE.MeshBasicMaterial({ color: '#E8DCC8', transparent: true, opacity: .7, depthWrite: false });
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 9), m);
    p.userData.ph = i / 7; g.add(p); puffs.push(p); }
  g.userData.update = t => puffs.forEach(p => { const u = (t * 1.6 + p.userData.ph) % 1;
    p.position.set(-u * 1.15, .14 + u * .3, 0); p.scale.set(1 + u * 1.6, .62 + u * .5, 1);
    p.visible = u < .95; });
  return g; }
export function makeHalftonePanel(w = 5.6, h = 4.2, color = '#FFB7D5') { // screentone manga
  const g = new THREE.Group();
  for (let r = 0; r < 9; r++) for (let c = 0; c < 12; c++) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(.045 + (r / 9) * .05, 12), basic(color));
    d.position.set(-w / 2 + c * (w / 11), -h / 2 + r * (h / 8), 0); g.add(d); }
  return g; }
export function makeMangaFrame(w = 3.4, h = 4.6) { // bingkai panel manga
  const g = new THREE.Group(), t = .09;
  box(g, w, t, .05, 0, h / 2, 0, PALETTE.ink); box(g, w, t, .05, 0, -h / 2, 0, PALETTE.ink);
  box(g, t, h, .05, -w / 2, 0, 0, PALETTE.ink); box(g, t, h, .05, w / 2, 0, 0, PALETTE.ink);
  return g; }

// ---------- Properti v2: rumah, tubuh, uang, hewan, alam ----------
export function makeRiceCooker() { const g = new THREE.Group();
  cyl(g, .52, .58, .72, 0, 0, 0, '#F4F6FA'); sph(g, .5, 0, .34, 0, '#DDE6F2').scale.y = .55;
  box(g, .34, .2, .06, 0, .05, .56, PALETTE.ink); box(g, .2, .08, .07, 0, .08, .58, PALETTE.pink, .6);
  sph(g, .09, 0, .66, 0, PALETTE.pink, .4); return g; }
export function makeFridge() { const g = new THREE.Group();
  box(g, 1.05, 2.1, .85, 0, 1.05, 0, '#BFE9FF'); box(g, 1.05, .06, .87, 0, 1.42, 0, PALETTE.ink);
  box(g, .07, .62, .07, .4, 1.05, .47, PALETTE.ink); box(g, .07, .4, .07, .4, 1.72, .47, PALETTE.ink);
  sph(g, .11, -.25, 1.78, .45, PALETTE.pink, .5); sph(g, .09, .05, 1.6, .45, PALETTE.yellow, .5);
  return g; }
export function makeMoney() { // lembar uang + koin melayang
  const g = new THREE.Group();
  const bill = box(g, 1.15, .55, .03, 0, .25, 0, '#7ED491', .25); bill.rotation.z = -.16;
  cyl(g, .21, .21, .05, 0, .25, .05, '#4CAF50', .4).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) cyl(g, .17, .17, .06, -.5 + i * .33, -.38 - (i % 2) * .12, .1,
    PALETTE.sunRing, .65).rotation.x = Math.PI / 2;
  return g; }
export function makeUmbrella(color = PALETTE.pink) { const g = new THREE.Group();
  cone(g, 1.05, .5, 0, .55, 0, color); cyl(g, .035, .035, 1.5, 0, -.25, 0, PALETTE.ink);
  tor(g, .16, .035, .14, -.98, 0, PALETTE.ink); return g; }
export function makeHeart() { // jantung stylized berdenyut (userData.update)
  const g = new THREE.Group();
  sph(g, .34, -.24, .22, 0, PALETTE.pink, .35); sph(g, .34, .24, .22, 0, PALETTE.pink, .35);
  cone(g, .46, .72, 0, -.28, 0, PALETTE.pink, .35).rotation.x = Math.PI;
  cyl(g, .1, .13, .34, .18, .62, 0, '#FF5A7A'); cyl(g, .08, .1, .3, -.2, .6, 0, PALETTE.cyan);
  g.userData.baseScale = null;
  g.userData.update = t => { if (g.userData.baseScale === null) g.userData.baseScale = g.scale.x;
    const b = g.userData.baseScale * (1 + .09 * Math.pow(Math.abs(Math.sin(t * 4.6)), 3));
    g.scale.setScalar(b); };
  return g; }
export function makeBrain() { const g = new THREE.Group(), rnd = seeded(83);
  sph(g, .52, 0, 0, 0, '#FF9EC6').scale.set(1.12, .88, .92);
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, b = rnd() * 3.14;
    sph(g, .17 + rnd() * .1, Math.cos(a) * Math.sin(b) * .5, Math.cos(b) * .4,
      Math.abs(Math.sin(a) * Math.sin(b)) * .42, '#FFB7D5'); }
  box(g, .05, .62, .05, 0, .08, .5, '#E56B9F'); return g; }
export function makeEye() { const g = new THREE.Group();
  sph(g, .55, 0, 0, 0, '#ffffff').scale.set(1.25, .92, .7);
  cyl(g, .3, .3, .08, 0, 0, .36, PALETTE.cyan, .5).rotation.x = Math.PI / 2;
  cyl(g, .15, .15, .09, 0, 0, .4, PALETTE.ink).rotation.x = Math.PI / 2;
  sph(g, .07, .1, .12, .46, '#ffffff', .9);
  for (let i = 0; i < 5; i++) { const l = box(g, .06, .3, .05, -.42 + i * .21, .56, .2, PALETTE.ink);
    l.rotation.z = (i - 2) * -.28; }
  return g; }
export function makeThermometer() { const g = new THREE.Group();
  cyl(g, .13, .13, 1.25, 0, .25, 0, '#ffffff'); sph(g, .27, 0, -.5, 0, PALETTE.pink, .55);
  cyl(g, .06, .06, .95, 0, .12, .1, PALETTE.pink, .6);
  for (let i = 0; i < 5; i++) box(g, .18, .04, .04, .17, -.05 + i * .24, .1, PALETTE.ink);
  return g; }
export function makeScale() { // timbangan badan
  const g = new THREE.Group();
  box(g, 1.15, .16, .95, 0, .08, 0, PALETTE.cyan);
  cyl(g, .3, .3, .07, 0, .2, -.18, '#ffffff').rotation.x = Math.PI / 2;
  const n = box(g, .045, .26, .04, 0, .2, -.1, PALETTE.pink, .6); n.geometry.translate(0, .1, 0);
  n.rotation.z = -1.9; box(g, .7, .05, .4, 0, .18, .28, '#8FE3FF', .4);
  g.userData.needle = n; return g; }
export function makeStopwatch() { const g = new THREE.Group();
  tor(g, .55, .09, 0, 0, 0, PALETTE.cyan, .35);
  cyl(g, .48, .48, .08, 0, 0, -.02, '#ffffff').rotation.x = Math.PI / 2;
  const h = box(g, .06, .46, .05, 0, 0, .08, PALETTE.pink, .6); h.geometry.translate(0, .18, 0);
  box(g, .2, .14, .12, 0, .72, 0, PALETTE.ink); tor(g, .16, .04, 0, .92, 0, PALETTE.ink);
  g.userData.hand = h; return g; }
export function makeLightbulb() { const g = new THREE.Group();
  sph(g, .42, 0, .18, 0, PALETTE.sun, .85);
  cyl(g, .17, .2, .3, 0, -.34, 0, '#9AA3B8');
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2;
    const r = box(g, .05, .3, .04, Math.cos(a) * .66, .18 + Math.sin(a) * .66, -.05, PALETTE.sunRing, .8);
    r.rotation.z = a - Math.PI / 2; }
  return g; }
export function makeBook(color = PALETTE.purple) { const g = new THREE.Group();
  box(g, .85, 1.15, .16, 0, 0, 0, color); box(g, .74, 1.04, .18, .05, 0, .01, '#ffffff');
  box(g, .5, .09, .2, .02, .32, .02, PALETTE.yellow, .4);
  box(g, .5, .07, .2, .02, .08, .02, '#B8C4D8'); box(g, .5, .07, .2, .02, -.12, .02, '#B8C4D8');
  return g; }
export function makeBackpack(color = PALETTE.orange) { const g = new THREE.Group();
  box(g, .85, 1.05, .45, 0, 0, 0, color); box(g, .6, .55, .16, 0, -.14, .3, PALETTE.yellow);
  tor(g, .24, .05, 0, .62, 0, PALETTE.ink);
  box(g, .12, .8, .06, -.3, .05, .26, PALETTE.ink); box(g, .12, .8, .06, .3, .05, .26, PALETTE.ink);
  return g; }
export function makeShoppingBag() { const g = new THREE.Group();
  box(g, .85, 1, .5, 0, 0, 0, PALETTE.sakuraDeep);
  tor(g, .26, .04, 0, .58, .12, PALETTE.ink); tor(g, .26, .04, 0, .58, -.12, PALETTE.ink);
  sph(g, .2, -.18, .58, 0, '#2FA84F'); cyl(g, .07, .1, .42, .2, .66, 0, PALETTE.orange);
  return g; }
export function makeCat(color = '#FFB703') { const g = new THREE.Group();
  sph(g, .34, 0, .34, 0, color).scale.set(1.25, .82, .85);
  sph(g, .27, .48, .58, 0, color);
  cone(g, .11, .24, .36, .86, .13, color); cone(g, .11, .24, .36, .86, -.13, color);
  sph(g, .045, .7, .62, .11, PALETTE.ink); sph(g, .045, .7, .62, -.11, PALETTE.ink);
  sph(g, .05, .74, .5, 0, PALETTE.pink, .5);
  for (const [x, z] of [[-.28, .16], [-.28, -.16], [.3, .16], [.3, -.16]])
    cyl(g, .07, .08, .34, x, .17, z, color);
  const tail = cyl(g, .055, .07, .62, -.52, .62, 0, color); tail.rotation.z = .8;
  g.userData.tail = tail; return g; }
export function makeFish(color = PALETTE.cyan) { const g = new THREE.Group();
  sph(g, .42, 0, 0, 0, color, .25).scale.set(1.45, .78, .5);
  cone(g, .34, .5, -.72, 0, 0, color).rotation.z = Math.PI / 2;
  cone(g, .2, .34, -.05, .38, 0, PALETTE.orange);
  sph(g, .07, .42, .1, .18, '#ffffff', .8); sph(g, .04, .46, .1, .23, PALETTE.ink);
  tor(g, .3, .035, .18, 0, .16, '#ffffff', .4).scale.set(.55, 1, 1);
  return g; }
export function makeLightning() { // petir extrude kuning beroutline lewat outlineGroup
  const g = new THREE.Group();
  const bolt = shapeMesh([[.18, .85], [-.34, .05], [-.02, .05], [-.2, -.85], [.36, .12], [.02, .12]], .09,
    PALETTE.yellow, .75);
  g.add(bolt); outlineGroup(g, 1.06); return g; }
export function makeRainCloud() { const g = new THREE.Group();
  sph(g, .5, 0, .15, 0, '#8A93B8').scale.set(1.35, .75, .8);
  sph(g, .38, -.45, .02, 0, '#7A84AC'); sph(g, .4, .45, .05, 0, '#9AA3C8');
  sph(g, .07, -.18, .18, .42, PALETTE.ink); sph(g, .07, .2, .18, .42, PALETTE.ink);
  return g; }
export function makeChart() { // grafik batang + panah naik
  const g = new THREE.Group(), cols = [PALETTE.cyan, PALETTE.green, PALETTE.yellow, PALETTE.pink];
  box(g, 1.7, .08, .08, 0, -.62, 0, PALETTE.ink); box(g, .08, 1.5, .08, -.82, .05, 0, PALETTE.ink);
  for (let i = 0; i < 4; i++) box(g, .3, .42 + i * .3, .16, -.45 + i * .42, -.4 + i * .15, 0, cols[i], .35);
  const ar = box(g, 1.55, .09, .06, .05, .42, .14, PALETTE.pink, .6); ar.rotation.z = .52;
  cone(g, .17, .36, .78, .82, .14, PALETTE.pink, .6).rotation.z = -1.05;
  return g; }
export function makeKey() { const g = new THREE.Group();
  tor(g, .3, .08, -.42, 0, 0, PALETTE.sunRing, .6);
  box(g, .95, .13, .09, .28, 0, 0, PALETTE.sunRing, .6);
  box(g, .13, .34, .09, .58, -.2, 0, PALETTE.sunRing, .6);
  box(g, .13, .26, .09, .82, -.16, 0, PALETTE.sunRing, .6);
  return g; }
export function makeRicePlate() { const g = new THREE.Group();
  cyl(g, .62, .42, .14, 0, 0, 0, '#ffffff');
  sph(g, .44, 0, .16, 0, '#FFFDF4').scale.y = .62;
  sph(g, .16, .34, .2, .18, PALETTE.orange); sph(g, .13, -.36, .18, -.1, '#2FA84F');
  cyl(g, .05, .05, .3, -.1, .42, .1, PALETTE.pink, .5).rotation.z = .5;
  return g; }
export function makeDumbbell() { const g = new THREE.Group();
  cyl(g, .07, .07, 1.05, 0, 0, 0, PALETTE.ink).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { cyl(g, .34, .34, .18, s * .44, 0, 0, PALETTE.purple).rotation.z = Math.PI / 2;
    cyl(g, .25, .25, .14, s * .62, 0, 0, PALETTE.pink).rotation.z = Math.PI / 2; }
  return g; }

// ---------- Set lokasi (11 terbukti, koordinat panggung sama) ----------
// Tiap set: grup di origin, teknisi bermain di z=.35, backdrop z≈-3.6.

// ---------- v3 ASET GENERAL lintas topik (deaji 2026-12-18 10:22) ----------
// Tubuh/kesehatan, uang/kerja, alam/antariksa, sosial, kendaraan, makanan.
export function makePill() { const g=new THREE.Group();
  const c=cyl(g,.22,.22,.85,0,0,0,'#ffffff'); c.rotation.z=1.1;
  const h=cyl(g,.225,.225,.43,.2,.18,0,PALETTE.pink); h.rotation.z=1.1; return g; }
export function makeTooth() { const g=new THREE.Group();
  sph(g,.42,0,.18,0,'#ffffff').scale.set(1,.9,.75);
  cone(g,.16,.55,-.2,-.35,0,'#ffffff').rotation.x=Math.PI;
  cone(g,.16,.55,.2,-.35,0,'#ffffff').rotation.x=Math.PI; return g; }
export function makeBone() { const g=new THREE.Group();
  const b=cyl(g,.13,.13,1.0,0,0,0,'#FFF6E0'); b.rotation.z=.8;
  for(const [x,y] of [[-.42,.3],[-.3,.45],[.42,-.3],[.3,-.45]]) sph(g,.2,x,y,0,'#FFF6E0'); return g; }
export function makeMuscleArm() { const g=new THREE.Group();
  sph(g,.42,0,.25,0,'#F2B183').scale.set(1,1.15,.8);
  const f=cyl(g,.2,.16,.8,.35,-.35,0,'#F2B183'); f.rotation.z=.7;
  sph(g,.24,.62,-.62,0,'#F2B183'); return g; }
export function makeWaterDrop() { const g=new THREE.Group();
  sph(g,.38,0,-.15,0,PALETTE.cyan,.45).scale.y=1.15;
  cone(g,.3,.65,0,.42,0,PALETTE.cyan,.45);
  sph(g,.1,-.13,.05,.3,'#ffffff',.8); return g; }
export function makeFire() { const g=new THREE.Group();
  cone(g,.48,1.15,0,.25,0,PALETTE.orange,.7);
  cone(g,.32,.85,.12,.12,.08,PALETTE.yellow,.8);
  cone(g,.17,.5,-.08,0,.14,'#FFF3C4',.9);
  g.userData.update=t=>{g.scale.set(1+Math.sin(t*9)*.06,1+Math.sin(t*11)*.1,1);}; return g; }
export function makeGlobe() { const g=new THREE.Group();
  sph(g,.55,0,.15,0,PALETTE.skyDeep,.25);
  for(const [x,y,z,r] of [[-.25,.35,.45,.24],[.28,.05,.47,.2],[-.05,-.25,.5,.17],[.42,.42,.3,.14]])
    sph(g,r,x,y,z,'#2FA84F').scale.z=.45;
  cyl(g,.07,.07,.5,0,-.62,0,PALETTE.wood); cyl(g,.34,.4,.1,0,-.88,0,PALETTE.wood);
  g.userData.update=t=>{g.rotation.y=Math.sin(t*.7)*.35;}; return g; }
export function makeRocket() { const g=new THREE.Group();
  cyl(g,.34,.38,1.15,0,.15,0,'#ffffff');
  cone(g,.36,.62,0,1.02,0,PALETTE.pink);
  cyl(g,.17,.17,.08,0,.42,.35,PALETTE.cyan,.7).rotation.x=Math.PI/2;
  for(const s of [-1,1]) cone(g,.2,.62,s*.42,-.35,0,PALETTE.pink).rotation.z=s*.5;
  cone(g,.2,.55,0,-.72,0,PALETTE.orange,.8).rotation.x=Math.PI;
  g.userData.update=t=>{g.position.y+=0; g.rotation.z=Math.sin(t*3)*.05;}; return g; }
export function makePlanet(color=PALETTE.purple) { const g=new THREE.Group();
  sph(g,.5,0,0,0,color,.3);
  const ring=tor(g,.78,.09,0,0,0,PALETTE.yellow,.4); ring.rotation.x=1.25;
  sph(g,.13,-.2,.22,.44,'#ffffff',.5); return g; }
export function makeMoon() { const g=new THREE.Group();
  sph(g,.52,0,0,0,'#FFF3C4',.55);
  for(const [x,y,r] of [[-.18,.2,.13],[.22,-.12,.1],[.05,.32,.08]])
    sph(g,r,x,y,.46,'#E8D9A0').scale.z=.35; return g; }
export function makeTelescope() { const g=new THREE.Group();
  const tube=cyl(g,.17,.22,1.25,0,.35,0,PALETTE.cyan); tube.rotation.z=-.75;
  for(const a of [-.5,0,.5]){const leg=cyl(g,.045,.045,1.0,Math.sin(a)*.35,-.45,Math.cos(a)*.2,PALETTE.ink); leg.rotation.z=a;}
  sph(g,.12,.48,.78,0,PALETTE.yellow,.7); return g; }
export function makeLaptop() { const g=new THREE.Group();
  box(g,1.05,.78,.07,0,.42,-.18,PALETTE.ink);
  box(g,.92,.65,.04,0,.42,-.13,'#7dd7ff',.7);
  const base=box(g,1.05,.07,.72,0,0,.12,'#5A6B84'); base.rotation.x=.12;
  box(g,.7,.03,.4,0,.06,.12,'#D8E6F2'); return g; }
export function makeWallet() { const g=new THREE.Group();
  box(g,1.0,.68,.14,0,0,0,'#8A5A33');
  box(g,1.0,.2,.15,0,.18,0,'#B07D4F');
  const card=box(g,.72,.42,.05,.12,.42,-.03,PALETTE.cyan); card.rotation.z=.12;
  sph(g,.11,.32,-.05,.1,PALETTE.yellow,.5); return g; }
export function makeTrophy() { const g=new THREE.Group();
  cyl(g,.34,.2,.55,0,.35,0,PALETTE.yellow,.55);
  for(const s of [-1,1]) tor(g,.2,.055,s*.4,.42,0,PALETTE.sunRing).rotation.y=Math.PI/2;
  cyl(g,.09,.09,.35,0,-.08,0,PALETTE.sunRing); box(g,.55,.14,.4,0,-.32,0,PALETTE.wood); return g; }
export function makeTarget() { const g=new THREE.Group();
  for(const [r,c] of [[.58,'#ffffff'],[.44,PALETTE.pink],[.3,'#ffffff'],[.16,PALETTE.pink]])
    cyl(g,r,r,.07,0,0,(0.58-r)*.25,c).rotation.x=Math.PI/2;
  const arrow=cyl(g,.035,.035,.9,.35,.3,.25,PALETTE.wood); arrow.rotation.z=1.0;
  cone(g,.11,.28,.72,.62,.25,PALETTE.cyan).rotation.z=-.6; return g; }
export function makeShield() { const g=new THREE.Group();
  box(g,.85,.95,.12,0,.12,0,PALETTE.cyan,.3);
  cone(g,.43,.55,0,-.58,0,PALETTE.cyan,.3).rotation.x=Math.PI;
  box(g,.16,.62,.06,0,.12,.09,'#ffffff',.6); box(g,.5,.16,.06,0,.28,.09,'#ffffff',.6); return g; }
export function makeMagnet() { const g=new THREE.Group();
  tor(g,.42,.17,0,.15,0,PALETTE.red).rotation.z=Math.PI;
  box(g,.34,.55,.3,-.42,-.18,0,PALETTE.red); box(g,.34,.55,.3,.42,-.18,0,PALETTE.red);
  box(g,.35,.22,.32,-.42,-.42,0,'#ffffff'); box(g,.35,.22,.32,.42,-.42,0,'#ffffff'); return g; }
export function makeWifi() { const g=new THREE.Group();
  for(let i=0;i<3;i++){const a=tor(g,.28+i*.26,.07,0,-.25,0,PALETTE.cyan,.65);
    a.rotation.z=Math.PI/2-.75; }
  sph(g,.13,0,-.28,0,PALETTE.cyan,.8);
  g.userData.update=t=>{g.children.forEach((c,i)=>{if(c.material)c.material.emissiveIntensity=.25+.3*Math.max(0,Math.sin(t*4-i));});}; return g; }
export function makeChatBubble(color='#ffffff') { const g=new THREE.Group();
  sph(g,.55,0,.12,0,color).scale.set(1.25,.82,.42);
  cone(g,.2,.45,-.42,-.38,0,color).rotation.z=.7;
  for(let i=0;i<3;i++) sph(g,.09,-.3+i*.3,.12,.24,PALETTE.purple); return g; }
export function makeBicycle(color=PALETTE.pink) { const g=new THREE.Group();
  for(const x of [-.62,.62]) tor(g,.42,.055,x,-.25,0,PALETTE.ink);
  const bar=(x,y,len,rz)=>{const b=cyl(g,.045,.045,len,x,y,0,color); b.rotation.z=rz;};
  bar(-.3,.12,1.0,1.15); bar(.28,.14,1.05,-1.2); bar(0,.42,1.0,Math.PI/2);
  box(g,.42,.09,.22,-.45,.62,0,PALETTE.wood); cyl(g,.04,.04,.55,.62,.55,0,PALETTE.ink); return g; }
export function makeBus(color=PALETTE.cyan) { const g=new THREE.Group();
  box(g,2.3,1.05,.9,0,.35,0,color); box(g,2.34,.22,.94,0,.98,0,'#ffffff');
  for(let i=0;i<4;i++) box(g,.42,.42,.05,-.82+i*.55,.58,.47,'#BFE9FF',.6);
  for(const x of [-.75,.75]) cyl(g,.27,.27,.18,x,-.28,.42,PALETTE.ink).rotation.x=Math.PI/2;
  sph(g,.11,1.12,.12,.4,PALETTE.yellow,.8); return g; }
export function makeDog(color='#F2B183') { const g=new THREE.Group();
  sph(g,.42,0,.42,0,color).scale.set(1.25,.85,.8);
  sph(g,.34,.58,.68,0,color); cone(g,.13,.34,.42,.98,.16,'#B07D4F'); cone(g,.13,.34,.42,.98,-.16,'#B07D4F');
  sph(g,.07,.9,.62,0,PALETTE.ink);
  for(const [x,z] of [[-.35,.2],[-.35,-.2],[.35,.2],[.35,-.2]]) cyl(g,.09,.08,.45,x,.12,z,color);
  const tail=cyl(g,.06,.045,.55,-.62,.62,0,color); tail.rotation.z=.9; g.userData.tail=tail; return g; }
export function makeBird(color=PALETTE.cyan) { const g=new THREE.Group();
  sph(g,.34,0,.35,0,color).scale.set(1.15,.9,.85);
  sph(g,.24,.36,.62,0,color); cone(g,.1,.3,.62,.6,0,PALETTE.orange).rotation.z=-Math.PI/2;
  sph(g,.05,.46,.68,.18,PALETTE.ink);
  const wing=sph(g,.26,-.05,.42,.3,'#2E9BFF'); wing.scale.set(1.2,.55,.25); g.userData.wing=wing;
  cone(g,.16,.5,-.48,.42,0,'#2E9BFF').rotation.z=1.25;
  g.userData.update=t=>{wing.rotation.x=Math.sin(t*10)*.55;}; return g; }
export function makeNPC(color=PALETTE.cyan) { // warga latar faceless, bukan karakter utama
  const g=new THREE.Group();
  cyl(g,.3,.38,.85,0,.85,0,color); sph(g,.3,0,1.62,0,'#F2B183');
  cone(g,.34,.28,0,1.92,0,PALETTE.ink);
  for(const s of [-1,1]){const a=cyl(g,.09,.08,.72,s*.42,.92,0,color); a.rotation.z=s*.28;
    cyl(g,.11,.1,.62,s*.17,.3,0,'#42506B');}
  return g; }
export function makeApple() { const g=new THREE.Group();
  sph(g,.42,0,0,0,PALETTE.pink,.25).scale.y=.92;
  cyl(g,.045,.045,.42,.05,.48,0,PALETTE.wood).rotation.z=-.25;
  sph(g,.2,.3,.55,0,'#2FA84F').scale.set(1.3,.45,.6); sph(g,.1,-.16,.16,.34,'#ffffff',.7); return g; }
export function makeBurger() { const g=new THREE.Group();
  sph(g,.52,.0,.28,0,'#F2B183').scale.y=.62;
  cyl(g,.5,.5,.13,0,.05,0,'#2FA84F'); cyl(g,.48,.48,.16,0,-.12,0,'#8A5A33');
  cyl(g,.5,.46,.2,0,-.3,0,'#F2B183');
  for(const [x,z] of [[-.25,.3],[.1,.42],[.32,.18]]) sph(g,.045,x,.52,z,'#FFF3C4'); return g; }
export function makeBottle(color=PALETTE.cyan) { const g=new THREE.Group();
  cyl(g,.27,.3,.95,0,-.05,0,color,.35); cone(g,.27,.35,0,.58,0,color,.35);
  cyl(g,.13,.13,.2,0,.85,0,PALETTE.pink); box(g,.4,.34,.04,0,-.05,.29,'#ffffff'); return g; }
// Efek general
export function makeSnow(n=42) { const g=new THREE.Group(), rnd=seeded(91), items=[];
  for(let i=0;i<n;i++){const m=sph(g,.045+rnd()*.05,0,0,0,'#ffffff',.7);
    items.push({m,x:(rnd()-.5)*5.5,z:-2+rnd()*2.6,o:rnd()});}
  g.userData.update=t=>items.forEach(o=>{o.m.position.set(o.x+Math.sin(t+o.o*9)*.25,4.6-((t*.45+o.o*5)%5),o.z);}); return g; }
export function makeBubbles(n=18) { const g=new THREE.Group(), rnd=seeded(97), items=[];
  for(let i=0;i<n;i++){const m=sph(g,.07+rnd()*.13,0,0,0,'#BFE9FF',.65); m.material.transparent=true; m.material.opacity=.55;
    items.push({m,x:(rnd()-.5)*5,z:-1.8+rnd()*2,o:rnd()});}
  g.userData.update=t=>items.forEach(o=>{o.m.position.set(o.x+Math.sin(t*2+o.o*9)*.18,-.2+((t*.55+o.o*5)%5),o.z);}); return g; }
export function makeWindLines() { const g=new THREE.Group(), items=[];
  for(let i=0;i<7;i++){const m=box(g,.85,.07,.04,0,0,0,'#ffffff',.75); items.push({m,y:.7+i*.42,o:i*.17});}
  g.userData.update=t=>items.forEach(o=>{o.m.position.set(-3+((t*2.2+o.o*7)%6.5),o.y,-.7);}); return g; }
export function makeQuestionMarks() { const g=new THREE.Group();
  for(let i=0;i<3;i++){const q=new THREE.Group();
    tor(q,.2,.075,0,.22,0,PALETTE.yellow,.7).rotation.z=.5;
    cyl(q,.07,.07,.34,.13,-.12,0,PALETTE.yellow,.7); sph(q,.09,.13,-.42,0,PALETTE.yellow,.7);
    q.position.set(-.55+i*.55,Math.sin(i*2)*.16,0); q.rotation.z=(i-1)*.18; g.add(q);}
  g.userData.baseY=null; g.userData.update=t=>{if(g.userData.baseY===null)g.userData.baseY=g.position.y; g.position.y=g.userData.baseY+Math.sin(t*3)*.08;}; return g; }
export function makeExclaim() { const g=new THREE.Group();
  cyl(g,.13,.09,.78,0,.28,0,PALETTE.pink,.75); sph(g,.14,0,-.38,0,PALETTE.pink,.75);
  g.userData.baseScale=null; g.userData.update=t=>{if(g.userData.baseScale===null)g.userData.baseScale=g.scale.x;
    const s=g.userData.baseScale*(1+Math.max(0,Math.sin(t*6))*.14); g.scale.set(s,s,g.userData.baseScale);}; return g; }
export function makeArrowUp(color='#2FA84F') { const g=new THREE.Group();
  box(g,.34,.85,.14,0,-.2,0,color,.45); cone(g,.48,.62,0,.55,0,color,.45).scale.z=.35;
  g.userData.baseY=null; g.userData.update=t=>{if(g.userData.baseY===null)g.userData.baseY=g.position.y;
    g.position.y=g.userData.baseY+Math.sin(t*3.5)*.1;}; return g; }
export function makeGlowRing(color=PALETTE.yellow) { const g=new THREE.Group();
  const r=tor(g,.72,.07,0,0,0,color,.85); r.rotation.x=Math.PI/2;
  g.userData.baseScale=null; g.userData.update=t=>{if(g.userData.baseScale===null)g.userData.baseScale=g.scale.x;
    const s=g.userData.baseScale*(1+Math.sin(t*4)*.12); g.scale.set(s,g.userData.baseScale,s);}; return g; }
// Kabel sinyal tubuh putus (metafora kantuk, remake anti-template 2026-12-18):
// dua ujung kabel terpisah, serabut tembaga, percikan di celah. userData.setGap(0..1)
// 1=putus total, 0=tersambung; update(t) percikan deterministik.
export function makeSignalCable() { const g=new THREE.Group();
  const seg=(x,y,len,rz,c='#14102a')=>{const m=cyl(g,.075,.075,len,x,y,0,c); m.rotation.z=rz; return m;};
  const left=new THREE.Group(), right=new THREE.Group(); g.add(left,right);
  const lseg=(x,y,len,rz,c)=>{const m=cyl(left,.075,.075,len,x,y,0,c||'#14102a'); m.rotation.z=rz;};
  const rseg=(x,y,len,rz,c)=>{const m=cyl(right,.075,.075,len,x,y,0,c||'#00B4D8'); m.rotation.z=rz;};
  lseg(-.85,.28,1.15,1.25); lseg(-.38,.02,.55,1.75);
  rseg(.85,.34,1.15,-1.25); rseg(.38,.1,.55,-1.8);
  box(left,.34,.3,.24,-1.38,.48,0,PALETTE.pink); box(right,.34,.3,.24,1.38,.54,0,PALETTE.cyan,.4);
  for(let i=0;i<4;i++){const a=-.5+i*.33;
    const s1=cyl(left,.018,.018,.34,-.12+Math.sin(a)*.1,-.16+Math.cos(a)*.05,.05,'#FFB703',.7); s1.rotation.z=1.4+a;
    const s2=cyl(right,.018,.018,.34,.12-Math.sin(a)*.1,-.02+Math.cos(a)*.05,.05,'#FFB703',.7); s2.rotation.z=-1.4-a;}
  const spark=new THREE.Group(); g.add(spark);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
    const m=box(spark,.045,.24,.04,Math.cos(a)*.16,-.08+Math.sin(a)*.16,.12,PALETTE.yellow,.95);
    m.rotation.z=a-Math.PI/2;}
  sph(spark,.11,0,-.08,.12,'#ffffff',.95);
  g.userData.setGap=u=>{left.position.x=-.34*u; right.position.x=.34*u;
    left.rotation.z=-.14*u; right.rotation.z=.14*u; spark.visible=u>.25;};
  g.userData.setGap(1);
  g.userData.update=t=>{const f=.75+.45*Math.abs(Math.sin(t*17));
    spark.scale.setScalar(f); spark.rotation.z=Math.sin(t*23)*.35;};
  return g; }
// Bayangan memanjang hari lambat: elips gelap di lantai, setStretch(0..1).
export function makeLongShadow() { const g=new THREE.Group();
  const m=new THREE.Mesh(new THREE.CircleGeometry(.55,32),
    new THREE.MeshBasicMaterial({color:'#14102a',transparent:true,opacity:.38}));
  m.rotation.x=-Math.PI/2; m.scale.set(2.6,1,1); g.add(m);
  const head=new THREE.Mesh(new THREE.CircleGeometry(.3,24),
    new THREE.MeshBasicMaterial({color:'#14102a',transparent:true,opacity:.38}));
  head.rotation.x=-Math.PI/2; head.position.set(1.35,.01,0); g.add(head);
  g.userData.setStretch=u=>{m.scale.set(1.2+2.6*u,1,1); m.position.x=.65*u;
    head.position.x=.65+1.3*u;};
  g.userData.setStretch(.5); return g; }
// Kue ulang tahun lilin (taruhan umur, Seri Waktu #5 2026-12-18):
// dua tingkat pink/putih, lilin menyala berkedip deterministik update(t).
export function makeBirthdayCake() { const g=new THREE.Group();
  cyl(g,.78,.84,.5,0,.25,0,PALETTE.sakuraDeep); cyl(g,.58,.62,.42,0,.71,0,'#ffffff');
  tor(g,.78,.07,0,.5,0,PALETTE.pink).rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
    sph(g,.09,Math.cos(a)*.66,.52,Math.sin(a)*.66,i%2?PALETTE.pink:PALETTE.cyan,.3);}
  const flames=[];
  for(const x of [-.3,0,.3]){ cyl(g,.045,.045,.42,x,1.13,0,PALETTE.cyan);
    const f=sph(g,.09,x,1.44,0,PALETTE.sun,.95); f.scale.y=1.5; flames.push(f); }
  g.userData.update=t=>{flames.forEach((f,i)=>{f.scale.y=1.5+Math.sin(t*11+i*2)*.25;
    f.position.x=[-.3,0,.3][i]+Math.sin(t*9+i)*.015;});};
  return g; }
// Heliks DNA raksasa (lab sel, Seri Waktu #5): dua untai bola magenta/ungu,
// anak tangga cyan; update(t) berputar deterministik.
export function makeDNAHelix() { const g=new THREE.Group(), inner=new THREE.Group(); g.add(inner);
  for(let i=0;i<11;i++){const y=-1.05+i*.21, a=i*.62;
    const x1=Math.cos(a)*.34, z1=Math.sin(a)*.34;
    sph(inner,.13,x1,y,z1,PALETTE.pink,.35); sph(inner,.13,-x1,y,-z1,PALETTE.purple,.35);
    const rung=cyl(inner,.035,.035,.68,0,y,0,PALETTE.cyan,.4);
    rung.rotation.z=Math.PI/2; rung.rotation.y=-a; }
  g.userData.update=t=>{inner.rotation.y=t*1.15;};
  return g; }
// Kromosom X + tutup telomer kuning di 4 ujung (Seri Waktu #5):
// userData.setCap(0..1) mengecilkan tutup = telomer memendek.
export function makeChromosome() { const g=new THREE.Group();
  const a=cyl(g,.17,.17,2.1,0,0,0,PALETTE.purple); a.rotation.z=.62;
  const b=cyl(g,.17,.17,2.1,0,0,0,'#7A4FD0'); b.rotation.z=-.62;
  sph(g,.22,0,0,0,PALETTE.pink,.3);
  const caps=[];
  for(const [x,y] of [[-.61,.9],[.61,.9],[-.61,-.9],[.61,-.9]])
    caps.push(sph(g,.21,x,y,0,PALETTE.yellow,.55));
  g.userData.setCap=u=>{const s=.35+.65*u; caps.forEach(c=>c.scale.setScalar(s));};
  g.userData.setCap(1);
  g.userData.update=t=>{g.rotation.z=Math.sin(t*1.6)*.07;};
  return g; }
// Set general
function setClinic() { const g=new THREE.Group();
  box(g,7.5,5,.15,0,2.5,-3.6,'#BFE9FF');
  box(g,.62,1.85,.12,-1.55,3.3,-3.42,PALETTE.pink); box(g,1.85,.62,.12,-1.55,3.3,-3.42,PALETTE.pink);
  box(g,2.6,1.5,.12,1.9,3.25,-3.45,'#BFE9FF',.35);
  box(g,3.4,.22,1.15,.7,.95,-2.2,'#ffffff'); box(g,3.4,.75,1.0,.7,.48,-2.2,'#9AD6F2');
  box(g,.85,.28,.75,-.65,1.18,-2.2,'#ffffff');
  cyl(g,.05,.05,1.9,3.05,1.35,-2.2,'#5A6B84'); box(g,.5,.7,.12,3.05,2.15,-2.2,'#BFE9FF',.55);
  const pill=makePill(); pill.position.set(-2.65,.75,-1.7); g.add(pill); return g; }
function setGym() { const g=new THREE.Group();
  box(g,7.5,5,.15,0,2.5,-3.6,'#FFE8D6');
  box(g,4.8,1.9,.12,-.8,3.25,-3.45,'#BFE9FF',.3);
  for(let i=0;i<4;i++) box(g,.08,1.9,.06,-2.8+i*1.3,3.25,-3.36,'#ffffff',.5);
  box(g,5.6,.16,1.3,0,.55,-2.35,'#42506B');
  for(let i=0;i<3;i++){const d=makeDumbbell(); d.position.set(-2.1+i*1.55,1.05,-2.25); d.scale.setScalar(.85); g.add(d);}
  tor(g,.62,.16,2.85,.72,-2.0,PALETTE.pink); sph(g,.42,2.85,1.75,-2.2,PALETTE.orange); return g; }
function setFarm() { const g=new THREE.Group();
  box(g,10,2.6,.15,0,1.3,-4.4,'#8FE388');
  for(let i=0;i<7;i++) box(g,.16,1.0,.12,-3.6+i*1.2,.72,-2.75,PALETTE.woodLight);
  box(g,7.6,.14,.12,0,1.05,-2.75,PALETTE.woodLight); box(g,7.6,.14,.12,0,.55,-2.75,PALETTE.woodLight);
  const tree=makeTree(false,1.25); tree.position.set(-3.1,0,-3.1); g.add(tree);
  const sun=makeSunDisc(.65); sun.position.set(3.2,3.85,-4.8); g.add(sun);
  for(let r=0;r<3;r++) for(let i=0;i<6;i++){cone(g,.16,.62,-2.4+i*.95,.32,-1.65-r*.45,'#2FA84F');
    sph(g,.13,-2.4+i*.95,.62,-1.65-r*.45,PALETTE.yellow);}
  const dog=makeDog(); dog.position.set(2.75,0,-1.65); dog.rotation.y=-.6; g.add(dog); return g; }
function setCity() { const g=new THREE.Group();
  const cols=['#7A4FD0','#2E9BFF','#FF8FB5','#5A6B84','#00B4D8'];
  for(let i=0;i<7;i++){const h=2.2+((i*37)%3)*.85,x=-3.9+i*1.3;
    box(g,1.08,h,.8,x,h/2,-3.55,cols[i%5]);
    for(let r=0;r<Math.floor(h/.55);r++) for(let c=0;c<2;c++)
      box(g,.22,.28,.05,x-.25+c*.5,.55+r*.55,-3.12,PALETTE.yellow,.65);}
  box(g,9,.14,1.5,0,.18,-2.15,'#2B2A3A');
  for(let i=0;i<6;i++) box(g,.72,.07,.12,-3.4+i*1.35,.28,-2.1,'#ffffff',.6);
  const bus=makeBus(); bus.position.set(2.65,.42,-2.45); bus.scale.setScalar(.82); g.add(bus); return g; }
function setSpace() { const g=new THREE.Group(), rnd=seeded(101);
  for(let i=0;i<55;i++) sph(g,.035+rnd()*.045,(rnd()-.5)*9,rnd()*5.2,-4.4,'#ffffff',.9);
  const earth=makeGlobe(); earth.scale.setScalar(1.55); earth.position.set(-2.85,3.25,-3.7); g.add(earth);
  const planet=makePlanet(); planet.position.set(3.0,3.65,-3.9); g.add(planet);
  const moon=makeMoon(); moon.position.set(2.55,1.15,-3.5); moon.scale.setScalar(.8); g.add(moon);
  const rocket=makeRocket(); rocket.position.set(-3.0,.85,-2.3); rocket.rotation.z=.25; g.add(rocket); return g; }
function setUnderwater() { const g=new THREE.Group();
  box(g,10,5.4,.15,0,2.55,-4.3,'#0E6BA8');
  for(let i=0;i<8;i++){cone(g,.22,1.1+((i*29)%3)*.35,-3.8+i*1.05,.45,-2.9,'#2FA84F').rotation.z=Math.sin(i)*.22;
    sph(g,.2,-3.45+i*1.05,.28,-2.55,i%2?PALETTE.pink:PALETTE.orange).scale.y=.65;}
  const fish=makeFish(PALETTE.yellow); fish.position.set(2.6,2.65,-2.9); fish.scale.setScalar(1.25); g.add(fish);
  const fish2=makeFish(); fish2.position.set(-2.8,3.45,-3.2); fish2.rotation.y=Math.PI; g.add(fish2);
  sph(g,.48,3.25,.35,-2.25,'#FF8FB5').scale.y=.6; return g; }
function setMountain() { const g=new THREE.Group();
  for(const [x,h,c] of [[-2.9,3.7,'#5A6B84'],[.1,4.6,'#42506B'],[3.0,3.4,'#7A8699']]){
    cone(g,2.05,h,x,h/2,-3.9,c); cone(g,.72,1.15,x,h-.55,-3.82,'#ffffff');}
  const sun=makeSunDisc(.6); sun.position.set(-3.25,4.15,-4.8); g.add(sun);
  for(const x of [-3.2,-2.25,2.45,3.35]){const tr=makeTree(false,.85); tr.position.set(x,0,-2.35); g.add(tr);}
  box(g,1.15,.16,2.6,.35,.1,-1.9,'#D9B380').rotation.y=.18; return g; }
function setStation() { const g=new THREE.Group();
  box(g,8,5,.15,0,2.5,-3.8,'#FFE8C8');
  box(g,7.6,.28,1.5,0,3.65,-2.9,PALETTE.pink);
  for(const x of [-3.3,-1.1,1.1,3.3]) cyl(g,.09,.09,3.45,x,1.72,-2.65,'#5A6B84');
  box(g,3.5,1.25,.95,2.15,1.05,-3.0,PALETTE.cyan);
  for(let i=0;i<4;i++) box(g,.58,.55,.05,1.05+i*.78,1.28,-2.5,'#BFE9FF',.65);
  for(const x of [1.15,3.15]) cyl(g,.3,.3,.18,x,.32,-2.55,PALETTE.ink).rotation.x=Math.PI/2;
  box(g,8,.16,.22,0,.14,-2.15,'#8A5A33'); box(g,8,.08,.08,0,.3,-2.15,'#D8E6F2');
  const clock=makeAlarmClock(); clock.position.set(-2.75,2.85,-3.35); clock.scale.setScalar(.72); g.add(clock); return g; }

function setBedroomDawn() { const g = new THREE.Group();
  box(g, 7, 5, .15, 0, 2.5, -3.6, '#FFE3B3'); box(g, 1.7, 2, .1, 1.9, 2.9, -3.45, '#FF9E4D', .5);
  box(g, .08, 2, .12, 1.9, 2.9, -3.4, PALETTE.wood); box(g, 1.7, .08, .12, 1.9, 2.9, -3.4, PALETTE.wood);
  const bed = makeBed(); bed.position.set(-1.7, 0, -1.2); g.add(bed);
  const al = makeAlarmClock(); al.position.set(1.05, 1.7, -1.6); g.add(al); g.userData.alarm = al;
  cyl(g, 1.5, 1.5, .05, -.4, .03, -.4, PALETTE.sakuraDeep); return g; }
function setKampungStreet() { const g = new THREE.Group();
  const cols = [PALETTE.sakuraDeep, PALETTE.yellow, PALETTE.sky, '#9BE15D'];
  for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4;
    box(g, 2, 2.2, .9, x, 1.1, -3.2, cols[i]);
    cone(g, 1.55, .9, x, 2.65, -3.2, PALETTE.red).rotation.y = Math.PI / 4;
    box(g, .55, .9, .1, x, .45, -2.7, PALETTE.wood); box(g, .5, .5, .1, x + .55, 1.45, -2.7, '#DFF6FF', .4); }
  box(g, 10, .06, 1.6, 0, .03, -1, '#5A5A6E');
  for (let i = 0; i < 6; i++) box(g, .8, .07, .14, -3.5 + i * 1.4, .07, -1, '#ffffff');
  for (const x of [-3.2, 3.2]) { const tr = makeTree(x > 0); tr.position.set(x, 0, -1.9); g.add(tr); }
  return g; }
function setWarungKopi() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#2B2A5E');
  for (let i = 0; i < 4; i++) { cyl(g, .02, .02, 1, -2.7 + i * 1.8, 4.4, -2, PALETTE.ink);
    sph(g, .22, -2.7 + i * 1.8, 3.85, -2, PALETTE.sun, .9); }
  box(g, 4.6, .18, 1, 1.2, 1.05, -2.2, PALETTE.woodLight); box(g, 4.6, 1, .9, 1.2, .5, -2.2, '#8A5A33');
  const cup = makeCoffeeCup(); cup.position.set(1.15, 1.5, -1.7); g.add(cup);
  const ph = makePhone(); ph.position.set(-1.5, 1.85, -2.1); ph.rotation.z = -.14; g.add(ph);
  for (let i = 0; i < 3; i++) cyl(g, .32, .32, .08, -.6 + i * .9, .45, -.9, PALETTE.pink);
  return g; }
function setZebraCross() { const g = new THREE.Group();
  box(g, 10, .06, 4.5, 0, .03, -1.4, '#3E3E52');
  for (let i = 0; i < 5; i++) box(g, 3.4, .07, .42, -1.2, .07, -2.9 + i * .85, '#ffffff');
  for (let i = 0; i < 4; i++) { cone(g, .34, .95, 1.5 + i * .75, .48, -2.2 + (i % 2) * 1.3, PALETTE.orange);
    box(g, .5, .12, .5, 1.5 + i * .75, .06, -2.2 + (i % 2) * 1.3, '#ffffff'); }
  const tl = makeTrafficLight(); tl.position.set(-3.1, 0, -2.6); g.add(tl); return g; }
function setHighwayImpact() { const g = new THREE.Group();
  box(g, 10, .06, 4.5, 0, .03, -1.4, '#26262E');
  for (let i = 0; i < 5; i++) box(g, .25, .07, 1.1, 0, .07, -3.4 + i * 1.2, PALETTE.yellow);
  const wheel = makeSteeringWheel(); wheel.position.set(.2, 1.72, -1.55); g.add(wheel);
  const car = makeCar(); car.position.set(-2.4, 0, -2.6); car.scale.setScalar(.92); g.add(car);
  return g; }
function setLibrary() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#4A3577');
  const cols = [PALETTE.pink, PALETTE.cyan, PALETTE.yellow, '#9BE15D', PALETTE.sakuraDeep];
  for (let s = 0; s < 3; s++) { box(g, 6.8, .12, .7, 0, .75 + s * 1.35, -3.1, PALETTE.wood);
    for (let i = 0; i < 11; i++) box(g, .42, 1.05, .55, -3 + i * .6, 1.32 + s * 1.35, -3.1, cols[(i + s) % 5]); }
  return g; }
function setOffice() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#FFF3C4'); box(g, 2.2, 1.6, .1, -2.2, 3, -3.45, '#BFE9FF', .3);
  box(g, 3, .16, 1.4, .9, .95, -1.9, PALETTE.woodLight);
  box(g, .16, .95, 1.2, -.1, .48, -1.9, '#8A5A33'); box(g, .16, .95, 1.2, 3.1, .48, -1.9, '#8A5A33');
  box(g, .95, .65, .06, 1.35, 1.42, -2.1, PALETTE.ink); box(g, .82, .52, .04, 1.35, 1.42, -2.05, '#7dd7ff', .7);
  cyl(g, .16, .13, .3, .45, 1.18, -1.6, PALETTE.pink);
  for (let i = 0; i < 7; i++) { const p = box(g, .55, .75, .03, -1.8 + i * .55, 2.6 + ((i * 37) % 10) / 8, -2.4, '#ffffff', .1);
    p.rotation.z = (i % 3 - 1) * .5; }
  return g; }
function setBedroomNight() { const g = new THREE.Group();
  box(g, 7, 5, .15, 0, 2.5, -3.6, PALETTE.night); box(g, 1.6, 1.9, .1, 2.1, 3, -3.45, '#0F2148');
  sph(g, .42, 2.35, 3.45, -3.35, '#FFF6C9', .8);
  for (let i = 0; i < 14; i++) sph(g, .05, -3 + ((i * 53) % 60) / 10, 3.4 + ((i * 29) % 14) / 10, -3.4, '#ffffff', .9);
  const bed = makeBed('#7A4FD0', '#2B2A5E'); bed.scale.set(1.23, 1, 1.15); bed.position.set(-.6, 0, -1.1); g.add(bed);
  cyl(g, .05, .05, .9, 2.6, .45, -1.4, PALETTE.ink); cone(g, .4, .5, 2.6, 1.15, -1.4, PALETTE.sun, .7);
  return g; }
function setRooftopSunrise() { const g = new THREE.Group();
  box(g, 8, .5, 3.4, 0, .05, -2, PALETTE.red);
  for (let i = 0; i < 7; i++) box(g, 8, .1, .3, 0, .34, -3.3 + i * .45, '#E74C3C');
  const sun = makeSunDisc(.95); sun.position.set(2.7, 3.4, -5.5); g.add(sun);
  const tr = makeTree(true, 1.15); tr.position.set(-3, 0, -2); g.add(tr);
  box(g, 1.4, 1.1, .8, 3.2, .55, -2.6, PALETTE.sky); box(g, 1, .8, .8, -3.4, .4, -3, PALETTE.yellow);
  return g; }
function setSakuraPark() { const g = new THREE.Group();
  cyl(g, 2.6, 2.6, .06, 0, .03, -.8, '#F2D8A0');
  for (const x of [-3, 3]) { const tr = makeTree(true, 1.25); tr.position.set(x, 0, -2.2); g.add(tr); }
  box(g, 1.9, .12, .55, 2.2, .55, -1.2, PALETTE.woodLight);
  box(g, .12, .55, .5, 1.45, .28, -1.2, '#8A5A33'); box(g, .12, .55, .5, 2.95, .28, -1.2, '#8A5A33');
  sph(g, .5, -2.4, .4, -.8, '#2FA84F'); sph(g, .38, 2.9, .3, -.4, '#2FA84F'); return g; }
function setGateDayNight() { const g = new THREE.Group();
  box(g, 2.6, 4.6, .18, -1.35, 2.3, -3.2, PALETTE.sky, .25);
  box(g, 2.6, 4.6, .18, 1.35, 2.3, -3.2, PALETTE.night);
  const sun = makeSunDisc(.6); sun.position.set(-1.35, 3.4, -3); g.add(sun);
  sph(g, .45, 1.5, 3.5, -3, '#FFF6C9', .8);
  box(g, .35, 4.9, .35, -2.85, 2.45, -3, PALETTE.pink); box(g, .35, 4.9, .35, 2.85, 2.45, -3, PALETTE.pink);
  box(g, 6, .4, .35, 0, 4.95, -3, PALETTE.yellow, .3);
  cyl(g, 1.7, 1.7, .06, 0, .03, -.8, PALETTE.sakuraDeep); return g; }


// ---------- Set v2: dapur, pasar, kelas, bengkel, pantai, ruang tamu ----------
function setKitchen() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#FFE8D6');
  for (let i = 0; i < 6; i++) box(g, 1.15, 1.15, .06, -3 + i * 1.2, 3.6, -3.5, i % 2 ? '#FFD9C2' : '#FFF3E4');
  box(g, 5.6, .16, 1.15, .6, 1.02, -2.5, PALETTE.woodLight);
  box(g, 5.6, .95, 1.05, .6, .5, -2.5, '#E8836B');
  for (let i = 0; i < 4; i++) box(g, .09, .5, .06, -1.6 + i * 1.35, .55, -1.95, PALETTE.ink);
  const rc = makeRiceCooker(); rc.scale.setScalar(.82); rc.position.set(1.75, 1.42, -2.35); g.add(rc);
  const fr = makeFridge(); fr.position.set(-2.85, 0, -2.7); g.add(fr);
  cyl(g, .34, .34, .07, .2, 1.14, -2.4, PALETTE.ink); cyl(g, .26, .3, .3, .2, 1.32, -2.4, '#9AA3B8');
  for (let i = 0; i < 3; i++) { cyl(g, .025, .025, .5, -1.1 + i * .75, 4.15, -3.2, PALETTE.ink);
    cyl(g, .3, .3, .06, -1.1 + i * .75, 3.82, -3.2, i % 2 ? PALETTE.cyan : PALETTE.pink).rotation.x = Math.PI / 2; }
  const plate = makeRicePlate(); plate.position.set(1.15, 1.16, -2.05); g.add(plate);
  return g; }
function setMarket() { const g = new THREE.Group();
  box(g, 8, 5, .15, 0, 2.5, -3.9, '#FFF0C9');
  for (let i = 0; i < 8; i++) { const aw = box(g, .95, .1, 1.7, -3.3 + i * .95, 3.35, -2.7,
      i % 2 ? '#ffffff' : PALETTE.pink); aw.rotation.x = .32; }
  box(g, 6.4, .16, 1.3, 0, 1.05, -2.5, PALETTE.woodLight);
  box(g, 6.4, .95, 1.1, 0, .5, -2.5, '#B07D4F');
  const fruit = [PALETTE.orange, PALETTE.pink, '#2FA84F', PALETTE.yellow, PALETTE.red];
  for (let c = 0; c < 5; c++) { box(g, 1.05, .34, .8, -2.55 + c * 1.28, 1.3, -2.45, PALETTE.wood);
    for (let i = 0; i < 6; i++) sph(g, .17, -2.85 + c * 1.28 + (i % 3) * .32, 1.56 + Math.floor(i / 3) * .24,
      -2.45 + (i % 2) * .18, fruit[c]); }
  const bag = makeShoppingBag(); bag.position.set(2.9, .55, -1.5); g.add(bag);
  return g; }
function setClassroom() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#DFF3FF');
  box(g, 4.6, 2.3, .12, -.5, 3.05, -3.45, '#1E6B52');
  box(g, 4.8, .14, .16, -.5, 4.27, -3.42, PALETTE.wood); box(g, 4.8, .14, .16, -.5, 1.83, -3.42, PALETTE.wood);
  for (let i = 0; i < 4; i++) box(g, 1.1 + (i % 2) * .9, .09, .05, -1.9 + (i % 2) * 1.7,
    3.65 - Math.floor(i / 2) * .55, -3.36, '#ffffff', .55);
  const sun = makeSunDisc(.34); sun.position.set(1.15, 3.55, -3.34); g.add(sun);
  box(g, 1.7, 2.1, .1, 2.85, 3.05, -3.45, '#BFE9FF', .35);
  for (const x of [-2.3, .1, 2.5]) { box(g, 1.5, .12, .8, x, .82, -1.7, PALETTE.woodLight);
    box(g, .12, .82, .7, x - .62, .41, -1.7, '#8A5A33'); box(g, .12, .82, .7, x + .62, .41, -1.7, '#8A5A33');
    const bk = makeBook([PALETTE.pink, PALETTE.cyan, PALETTE.purple][Math.round(x + 3) % 3]);
    bk.scale.setScalar(.62); bk.position.set(x + .25, .98, -1.62); bk.rotation.x = -1.25; g.add(bk); }
  const bp = makeBackpack(); bp.position.set(-3.05, .58, -1.35); g.add(bp);
  return g; }
function setWorkshop() { const g = new THREE.Group(); // bengkel rumah teknisi
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#D8E6F2');
  box(g, 4.4, 2.5, .1, -1.1, 3.1, -3.45, '#B07D4F');
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++)
    sph(g, .035, -2.95 + c * .46, 2.1 + r * .46, -3.38, PALETTE.wood);
  const wrench = new THREE.Group(); tor(wrench, .2, .06, 0, .34, 0, '#5A6B84');
  box(wrench, .11, .62, .07, 0, -.05, 0, '#5A6B84'); wrench.position.set(-2.5, 3.35, -3.3); g.add(wrench);
  const hammer = new THREE.Group(); box(hammer, .1, .7, .08, 0, -.1, 0, PALETTE.woodLight);
  box(hammer, .48, .18, .14, 0, .32, 0, '#5A6B84'); hammer.position.set(-1.55, 3.3, -3.3);
  hammer.rotation.z = .3; g.add(hammer);
  const gear = tor(g, .42, .13, -.55, 3.45, -3.32, PALETTE.orange);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    box(g, .16, .22, .1, -.55 + Math.cos(a) * .5, 3.45 + Math.sin(a) * .5, -3.32, PALETTE.orange).rotation.z = a; }
  box(g, 4.8, .16, 1.25, .5, 1.0, -2.4, '#5A6B84');
  box(g, 4.8, .9, 1.05, .5, .48, -2.4, '#42506B');
  const wheel = makeSteeringWheel(); wheel.scale.setScalar(.8); wheel.position.set(1.9, 1.62, -2.25); g.add(wheel);
  tor(g, .62, .24, -2.85, .62, -2.1, PALETTE.ink); cyl(g, .34, .34, .2, -2.85, .62, -2.1, '#9AA3B8').rotation.x = Math.PI / 2;
  const key = makeKey(); key.position.set(.35, 1.32, -2.0); key.rotation.z = .4; g.add(key);
  sph(g, .2, 2.9, 4.15, -2.6, PALETTE.sun, .9); cyl(g, .03, .03, .8, 2.9, 4.7, -2.6, PALETTE.ink);
  return g; }
function setBeach() { const g = new THREE.Group();
  box(g, 11, 2.2, .15, 0, 1.55, -4.2, PALETTE.cyan, .25);
  for (let i = 0; i < 6; i++) { const w = tor(g, .55, .07, -3.6 + i * 1.45, 1.02 + (i % 2) * .3, -3.9, '#ffffff', .6);
    w.scale.set(1.3, .42, 1); }
  const sun = makeSunDisc(.8); sun.position.set(3, 3.9, -5.4); g.add(sun);
  const um = makeUmbrella(); um.scale.setScalar(1.35); um.position.set(-2.7, 1.15, -2.1); um.rotation.z = .16; g.add(um);
  cyl(g, .11, .16, 2.3, 3.15, 1.15, -2.3, PALETTE.wood).rotation.z = -.18;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2;
    const leaf = cone(g, .2, 1.5, 3.35 + Math.cos(a) * .62, 2.55 + Math.sin(a) * .18, -2.3, '#2FA84F');
    leaf.rotation.z = Math.cos(a) * 1.25; }
  sph(g, .17, 3.2, 2.28, -2.15, PALETTE.wood); sph(g, .15, 3.48, 2.22, -2.35, PALETTE.wood);
  const fish = makeFish(); fish.position.set(1.7, .55, -2.9); fish.rotation.y = .4; g.add(fish);
  sph(g, .3, -1.8, .18, -1.1, PALETTE.sakuraDeep).scale.y = .5;
  return g; }
function setLivingRoom() { const g = new THREE.Group();
  box(g, 7.5, 5, .15, 0, 2.5, -3.6, '#FFE3EE');
  box(g, 2.7, 1.6, .12, 1.35, 2.95, -3.42, PALETTE.ink);
  box(g, 2.45, 1.36, .06, 1.35, 2.95, -3.34, '#7dd7ff', .75);
  const tvSun = makeSunDisc(.3); tvSun.position.set(.75, 3.25, -3.28); g.add(tvSun);
  box(g, 2.45, .4, .05, 1.35, 2.42, -3.3, '#2FA84F', .3);
  box(g, 3.1, .75, 1.15, -1.15, .62, -2.15, PALETTE.purple);
  box(g, 3.1, .95, .34, -1.15, 1.25, -2.62, '#8E1FE0');
  box(g, .42, .85, 1.15, -2.85, .82, -2.15, '#8E1FE0'); box(g, .42, .85, 1.15, .55, .82, -2.15, '#8E1FE0');
  box(g, .62, .5, .2, -2.1, 1.05, -2.25, PALETTE.yellow); box(g, .62, .5, .2, -.25, 1.05, -2.25, PALETTE.pink);
  cyl(g, 1.9, 1.9, .05, -.5, .03, -.9, PALETTE.sakuraDeep);
  cyl(g, .05, .05, 1.5, 3.15, .75, -2.2, PALETTE.ink); cone(g, .45, .55, 3.15, 1.75, -2.2, PALETTE.sun, .7);
  const cat = makeCat(); cat.position.set(2.15, 0, -1.35); cat.rotation.y = -.5; g.add(cat);
  return g; }

// Registry set: id -> {nama, mood, clouds, sakura, build}
export const SETS = {
  bedroomDawn:   { name: 'Kamar fajar + alarm', mood: 'dawn', build: setBedroomDawn },
  kampungStreet: { name: 'Jalan kampung pagi', mood: 'day', clouds: true, sakura: true, build: setKampungStreet },
  warungKopi:    { name: 'Warung kopi malam', mood: 'night', build: setWarungKopi },
  zebraCross:    { name: 'Zebra cross + lampu lalu lintas', mood: 'dusk', build: setZebraCross },
  highwayImpact: { name: 'Jalan raya impact + setir', mood: 'danger', build: setHighwayImpact },
  library:       { name: 'Perpustakaan kalender', mood: 'dream', build: setLibrary },
  office:        { name: 'Meja kantor', mood: 'office', build: setOffice },
  bedroomNight:  { name: 'Kamar malam + bulan', mood: 'deepNight', build: setBedroomNight },
  rooftopSunrise:{ name: 'Atap sunrise sakura', mood: 'sunrise', clouds: true, sakura: true, build: setRooftopSunrise },
  sakuraPark:    { name: 'Taman sakura', mood: 'park', clouds: true, sakura: true, build: setSakuraPark },
  gateDayNight:  { name: 'Gerbang siang-malam', mood: 'gate', clouds: true, build: setGateDayNight },
  kitchen:       { name: 'Dapur + rice cooker', mood: 'kitchen', build: setKitchen },
  market:        { name: 'Pasar + lapak buah', mood: 'market', clouds: true, build: setMarket },
  classroom:     { name: 'Kelas + papan tulis', mood: 'classroom', build: setClassroom },
  workshop:      { name: 'Bengkel teknisi', mood: 'workshop', build: setWorkshop },
  beach:         { name: 'Pantai + payung', mood: 'beach', clouds: true, build: setBeach },
  livingRoom:    { name: 'Ruang tamu + TV + kucing', mood: 'living', build: setLivingRoom },
  clinic:        { name: 'Klinik + salib + ranjang periksa', mood: 'clinic', build: setClinic },
  gym:           { name: 'Gym + dumbbell', mood: 'gym', build: setGym },
  farm:          { name: 'Kebun + pagar + anjing', mood: 'farm', clouds: true, build: setFarm },
  city:          { name: 'Kota + gedung + bus', mood: 'city', clouds: true, build: setCity },
  space:         { name: 'Luar angkasa + bumi + roket', mood: 'space', build: setSpace },
  underwater:    { name: 'Bawah laut + ikan + karang', mood: 'sea', build: setUnderwater },
  mountain:      { name: 'Gunung salju + pinus', mood: 'mountain', clouds: true, build: setMountain },
  station:       { name: 'Stasiun + kereta', mood: 'station', build: setStation },
};
export function buildSets(scene) { // semua set sekali bangun, tampil satu per beat
  const built = {};
  for (const [id, def] of Object.entries(SETS)) { const g = def.build(); g.visible = false; scene.add(g); built[id] = g; }
  return { groups: built,
    show(stage, id) { for (const [k, g] of Object.entries(built)) g.visible = k === id;
      stage.setMood(SETS[id].mood); return SETS[id]; } };
}

// ---------- Teknisi Ungu: cel + outline + kepalan + gait + pose ----------
// Gait riset terkunci (BLUEPRINT butir 13): stance 60/swing 40.
export const GAIT = {
  HIP: [[0,28],[.12,22],[.31,4],[.5,-12],[.6,-10],[.73,14],[.87,27],[1,28]],
  KNEE: [[0,5],[.12,18],[.31,8],[.5,6],[.6,40],[.73,58],[.87,34],[1,5]],
  FOOT: [[0,-12],[.1,0],[.4,0],[.5,16],[.6,34],[.73,14],[.87,-2],[1,-12]] };
export function gaitCurve(p, k) { p = ((p % 1) + 1) % 1;
  for (let i = 0; i < k.length - 1; i++) { const [a, va] = k[i], [b, vb] = k[i + 1];
    if (p >= a && p <= b) { const u = (p - a) / (b - a), w = u * u * (3 - 2 * u);
      return (va + (vb - va) * w) * D2R; } }
  return k[0][1] * D2R; }
export const POSES = ['smash','pump','impact','point','wave','coffee','drink','walk',
  'tired','wobble','shake','nod','buried','faceplant','lie','stretch','jump',
  // v2 aksi: lari, jongkok, angkat, dorong, mikir, kaget, membungkuk,
  // makan, scroll hape, angkat beban, duduk, jatuh
  'run','crouch','carry','push','think','surprised','bow','eat','scroll','lift','sit','fall',
  // v3 general: renang, panjat, dansa, berlutut syukur
  'swim','climb','dance','kneel'];

export function loadTechnician(scene, url = 'technician.glb') {
  const group = new THREE.Group(); scene.add(group);
  const bones = {}, rest = {}; let ready = false;
  const api = { group, get ready() { return ready; } };
  new GLTFLoader().load(url, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        const conv = ms.map(m => new THREE.MeshToonMaterial({
          color: m.color ? m.color.clone() : new THREE.Color('#fff'), gradientMap: gradTex }));
        o.material = Array.isArray(o.material) ? conv : conv[0]; }
      if (o.isBone) { bones[o.name] = o; rest[o.name] = o.quaternion.clone(); } });
    group.add(g.scene);
    // outline hitam BackSide diekspansi normal 0,014 (terkunci)
    const outline = SkeletonUtils.clone(g.scene); const orig = [];
    g.scene.traverse(o => { if (o.isSkinnedMesh) orig.push(o); }); let oi = 0;
    outline.traverse(o => { if (o.isSkinnedMesh && orig[oi]) {
        o.skeleton = orig[oi].skeleton; o.bindMatrix.copy(orig[oi].bindMatrix);
        o.bindMatrixInverse.copy(orig[oi].bindMatrixInverse); oi++; }
      if (o.isMesh) { o.castShadow = o.receiveShadow = false;
        o.material = new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide });
        o.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(objectNormal) * 0.014;'); }; } });
    group.add(outline); ready = true; if (api.onReady) api.onReady();
  }, undefined, e => { console.log('LOAD ERR', e); ready = true; if (api.onReady) api.onReady(); });

  const rot = (n, x = 0, y = 0, z = 0) => { const b = bones[n]; if (!b) return;
    b.quaternion.copy(rest[n]); b.rotateX(x); b.rotateY(y); b.rotateZ(z); };
  function applyFists() { // kepalan rapat, jempol melintang di depan (fix deaji 2026-12-17)
    for (const side of ['Left', 'Right']) { const s = side === 'Left' ? 1 : -1;
      for (const f of ['Index', 'Middle', 'Ring', 'Little']) {
        rot(side + f + '1', 0, s * 1.45, 0); rot(side + f + '2', 0, s * 1.6, 0); rot(side + f + '3', 0, s * 1.1, 0); }
      rot(side + 'Thumb1', -s * .55, s * 1.25, -s * 1.15);
      rot(side + 'Thumb2', 0, s * 1.05, 0); rot(side + 'Thumb3', 0, s * .85, 0); } }
  // GERAK VARIATIF v4 (kritik deaji 2026-12-18 11:53 monoton):
  // applyPose = satu pose; api.pose = blend transisi 0,38 dtk dari pose
  // sebelumnya (deterministik, aman chunk toff) + idle hidup di applyPose.
  const applyPose = (pose, t, bt = 0) => {
    if (!ready) return { bob: 0, jump: 0, lie: 0, squash: 1, zig: 0, dy: 0, dx: 0 };
    for (const n in bones) bones[n].quaternion.copy(rest[n]);
    const walkAmp = pose === 'walk' || pose === 'carry' ? 1 : pose === 'run' ? 1.3 : pose === 'tired' ? .65 : pose === 'wobble' || pose === 'climb' ? .85 : 0;
    const phase = t / (pose === 'run' ? .68 : pose === 'tired' ? 1.5 : 1.14);
    const leg = (side, p) => { const hip = gaitCurve(p, GAIT.HIP) * walkAmp;
      const knee = gaitCurve(p, GAIT.KNEE) * walkAmp + .05 * (1 - walkAmp);
      rot(side + 'UpperLeg', -hip); rot(side + 'LowerLeg', knee);
      rot(side + 'Foot', gaitCurve(p, GAIT.FOOT) * walkAmp - (-hip + knee),
        side === 'Left' ? -.57 : .57, 0); return hip; }; // yaw .57 = anti Chaplin
    const hipL = leg('Left', phase), hipR = leg('Right', phase + .5);
    if (pose === 'crouch') { rot('LeftUpperLeg', -1.25); rot('LeftLowerLeg', 1.9);
      rot('RightUpperLeg', -1.05); rot('RightLowerLeg', 1.75); }
    if (pose === 'sit') { rot('LeftUpperLeg', -1.45); rot('LeftLowerLeg', 1.5);
      rot('RightUpperLeg', -1.45); rot('RightLowerLeg', 1.5); }
    if (pose === 'kneel') { rot('LeftUpperLeg', -1.5); rot('LeftLowerLeg', 2.0);
      rot('RightUpperLeg', -.25); rot('RightLowerLeg', 1.85); }
    if (pose === 'climb') { rot('LeftUpperLeg', -1.15); rot('LeftLowerLeg', 1.25);
      rot('RightUpperLeg', .35); rot('RightLowerLeg', .8); }
    if (pose === 'dance') { rot('LeftUpperLeg', -.45+Math.sin(t*5)*.3); rot('LeftLowerLeg', .55);
      rot('RightUpperLeg', .3-Math.sin(t*5)*.3); rot('RightLowerLeg', .7); }
    if (pose === 'lift') { rot('LeftUpperLeg', -.35); rot('LeftLowerLeg', .55);
      rot('RightUpperLeg', .3); rot('RightLowerLeg', .5); }
    const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * .035 * walkAmp;
    const jumpCyc = (bt * .9) % 1; // antisipasi jongkok -> lompat -> mendarat squash
    const jump = pose === 'jump' ? (jumpCyc < .3 ? -ss(0, .3, jumpCyc) * .13
        : Math.sin((jumpCyc - .3) / .7 * Math.PI) * .42)
      : pose === 'surprised' ? Math.exp(-bt * 2.6) * Math.abs(Math.sin(bt * 9)) * .12
      : pose === 'run' ? Math.abs(Math.sin(phase * Math.PI * 2)) * .09 : 0;
    const wob = pose === 'wobble' ? Math.sin(t * 3.2) * .1 : 0;
    rot('Hips', pose === 'tired' ? .16 : .05 * walkAmp, -.1 * Math.cos(phase * Math.PI * 2) * walkAmp, wob);
    rot('Spine', pose === 'faceplant' ? .75 : pose === 'bow' ? .62 : pose === 'push' ? .48
      : pose === 'run' ? .34 : pose === 'buried' || pose === 'crouch' ? .35 : pose === 'impact' ? .22
      : pose === 'shake' || pose === 'tired' || pose === 'carry' ? .2
      : pose === 'surprised' ? -.16 : .04,
      pose === 'shake' ? Math.sin(t * 7) * .16 : pose === 'think' ? .18 : 0, wob * .6);
    rot('Head', pose === 'nod' ? .18 + Math.pow(Math.max(0, Math.sin(t * 2.9)), 3) * .62 : pose === 'faceplant' ? .7
      : pose === 'scroll' || pose === 'eat' ? .5 : pose === 'coffee' ? .38
      : pose === 'surprised' ? -.34 : pose === 'think' ? .3
      : pose === 'impact' || pose === 'shake' || pose === 'tired' ? .32 : -.05,
      pose === 'shake' ? Math.sin(t * 7) * .3 : pose === 'think' ? .35 : 0,
      pose === 'think' ? .22 : wob);
    const arm = (side, px, pz, pe, py = 0) => { const b = bones[side + 'UpperArm']; if (!b) return;
      b.quaternion.copy(rest[side + 'UpperArm']); b.rotateZ(pz); b.rotateX(px);
      const lb = bones[side + 'LowerArm']; lb.quaternion.copy(rest[side + 'LowerArm']); lb.rotateY(py);
      lb.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pe)); };
    const osc = Math.sin(t * Math.PI * 3.2) * .16;
    if (pose === 'smash') { arm('Left', -.15, -1.38, -.85, -.5); arm('Right', -2.5 + Math.sin(Math.min(bt * 5, Math.PI)) * .9, .15, -.1, 2.0); }
    else if (pose === 'drink') { const gulp = Math.pow(Math.max(0, Math.sin(bt * 2.6)), 2) * .35; arm('Left', -.3, -1.2, -.6, -.5); arm('Right', -1.15 - gulp, .55, -2.15 - gulp*.5, 1.5); if (bones.Head) bones.Head.rotateX(-gulp * .55); }
    else if (pose === 'stretch') { const up = ss(0, .7, bt) * (1 - ss(1.5, 2.1, bt) * .45); arm('Left', lerp(-.4, -2.5, up), -1.0, -.2, -.5); arm('Right', lerp(-.4, -2.5, up), 1.0, -.2, 2.0); if (bones.Spine) bones.Spine.rotateX(-.14 * up); }
    else if (pose === 'buried' || pose === 'faceplant') { arm('Left', -.9, -1.5, -.3); arm('Right', -.9, 1.5, -.3); }
    else if (pose === 'nod') { arm('Left', -.85, -.8, -1.2, -.6); arm('Right', -.85, .8, -1.2, 1.4); }
    else if (pose === 'pump' || pose === 'jump') { arm('Left', -.15, -1.38, -.85, -.5); arm('Right', -1.95 + osc, .22, -.12, 2.0); }
    else if (pose === 'impact') { const rec = Math.exp(-bt * 3.2) * Math.sin(bt * 14) * .3; arm('Left', -.2 - rec, -1.35, -.8, -.4); arm('Right', -1.55 - rec, .1, -.08, 1.9); }
    else if (pose === 'coffee') { arm('Left', -.85, -.7, -1.5, -.7); arm('Right', -.65, .95, -1.15, 1.2); }
    else if (pose === 'point') { const jab = Math.max(0, Math.sin(bt * 6.5)) * .38; arm('Left', -.15 + Math.sin(t*2.6)*.06, -1.38, -.85, -.5); arm('Right', -1.45 - jab, .35, -.1 - jab*.4, 1.85); }
    else if (pose === 'wave') { arm('Left', -.15, -1.38, -.85, -.5); arm('Right', -2.25 + Math.sin(t * 7) * .35, .3, -.15, 2.0); }
    else if (pose === 'wobble') { const fl = Math.sin(t * 6.8) * .55; arm('Left', -1.15 + fl, -1.25, -.4, -.5); arm('Right', -1.15 - fl, 1.25, -.4, 1.5); }
    else if (pose === 'shake') { const sh = Math.sin(t * 13) * .14; arm('Left', -1.5 + sh, -.55, -1.9, -.6); arm('Right', -1.5 - sh, .55, -1.9, 1.4); }
    else if (pose === 'lie' || pose === 'fall') { arm('Left', -.2, -1.05, -.3); arm('Right', -.2, 1.05, -.3); }
    else if (pose === 'run') { arm('Left', -hipR * 1.15, -1.05, -1.25);
      arm('Right', -hipL * 1.15, 1.05, -1.25); }
    else if (pose === 'crouch') { const tr = Math.sin(t * 22) * .035; arm('Left', -1.55 + tr, -1.0, -2.05, -.6); arm('Right', -1.55 - tr, 1.0, -2.05, 1.4); }
    else if (pose === 'carry') { const sw = Math.sin(phase * Math.PI * 2) * .09; arm('Left', -1.05 + sw, -1.12, -1.6, -.7); arm('Right', -1.05 - sw, 1.12, -1.6, 1.3); }
    else if (pose === 'push') { const strain = Math.sin(bt * 5.2) * .13 + Math.sin(t * 24) * .02; arm('Left', -1.45 - strain, -1.02, -.12, -.4); arm('Right', -1.45 - strain, 1.02, -.12, 1.6); if (bones.Spine) bones.Spine.rotateX(strain * .5); }
    else if (pose === 'think') { arm('Left', -.25, -1.25, -1.7, -.6);
      arm('Right', -.7, .5, -2.4, 1.55); }
    else if (pose === 'surprised') { arm('Left', -2.45, -.95, -.25, -.5);
      arm('Right', -2.45, .95, -.25, 2.0); }
    else if (pose === 'bow') { arm('Left', .25, -1.3, -.15); arm('Right', .25, 1.3, -.15); }
    else if (pose === 'eat') { arm('Left', -1.0, -.45, -1.9, -.7);
      arm('Right', -1.0 + Math.sin(t * 3.6) * .22, .45, -2.2, 1.5); }
    else if (pose === 'scroll') { arm('Left', -1.0, -.45, -1.75, -.7);
      arm('Right', -1.05, .45, -1.9 + Math.sin(t * 5) * .1, 1.35); }
    else if (pose === 'lift') { const up = ss(.1, .55, bt);
      arm('Left', lerp(-.5, -2.45, up), -1.0, -.15, -.5);
      arm('Right', lerp(-.5, -2.45, up), 1.0, -.15, 2.0); }
    else if (pose === 'sit') { const groove = Math.sin(t * 3.1) * .16; arm('Left', -.55 + groove, -1.18, -.95, -.5); arm('Right', -.55 - groove, 1.18, -.95, 1.5); if (bones.Head) bones.Head.rotateZ(Math.sin(t * 3.1) * .12); }
    else if (pose === 'swim') { arm('Left', -2.2+Math.sin(t*4.2)*.75, -.35, -.25, -.5);
      arm('Right', -2.2-Math.sin(t*4.2)*.75, .35, -.25, 2.0); }
    else if (pose === 'climb') { arm('Left', -2.45, -.3, -.35, -.5);
      arm('Right', -1.55+Math.sin(t*3.4)*.35, .45, -.9, 1.6); }
    else if (pose === 'dance') { arm('Left', -2.1+Math.sin(t*5)*.55, -.5, -.45, -.5);
      arm('Right', -1.35-Math.sin(t*5)*.55, .65, -.8, 1.7); }
    else if (pose === 'kneel') { const sob = Math.sin(t * 3.4) * .07; arm('Left', -1.25 + sob, -.42, -1.95, -.75);
      arm('Right', -1.25, .42, -1.95, 1.25); }
    else { arm('Left', -hipR * .75, -1.18, -.5); arm('Right', -hipL * .75, 1.18, -.5); }
    // --- idle hidup + secondary motion (semua pose, fase beda per sendi) ---
    const breathe = Math.sin(t * 2.1) * .028, sway = Math.sin(t * 1.35) * .035;
    const idleAmp = walkAmp > 0 ? .35 : 1;
    if (bones.Spine) bones.Spine.rotateX(breathe * idleAmp);
    if (bones.Head) { bones.Head.rotateY(Math.sin(t * .83) * .09 * idleAmp);
      bones.Head.rotateZ(Math.sin(t * 1.13 + 1) * .045 * idleAmp); }
    if (bones.Hips) bones.Hips.rotateZ(sway * idleAmp);
    // lengan secondary lag: osilasi kecil berlawanan fase (follow-through)
    if (bones.LeftUpperArm) bones.LeftUpperArm.rotateX(Math.sin(t * 2.6) * .05 * idleAmp);
    if (bones.RightUpperArm) bones.RightUpperArm.rotateX(Math.sin(t * 2.6 + Math.PI) * .05 * idleAmp);
    applyFists();
    const lie = pose === 'lie' ? ss(0, .8, bt) : pose === 'fall' ? ss(0, .45, bt) : 0;
    const dy = pose === 'crouch' ? -.42 : pose === 'sit' ? -.34 : pose === 'kneel' ? -.34
      : pose === 'swim' ? -.55 : pose === 'dance' ? Math.abs(Math.sin(t*5))*.12
      : pose === 'fall' ? -.55 * ss(0, .45, bt) : 0;
    const zig = pose === 'wobble' ? Math.sin(t * 2.4) * .22 : 0;
    const squash = pose === 'faceplant' || pose === 'fall'
      ? 1 - .16 * Math.sin(Math.min(bt * 6, Math.PI))
      : pose === 'smash' ? 1 - .08 * Math.sin(Math.min(bt * 5, Math.PI)) : 1;
    const trav = { walk: .62, run: .85, tired: .42, wobble: .35, carry: .55, climb: .3 }[pose] || 0;
    const dx = trav ? lerp(-trav, trav, ss(0, 2.6, bt)) : 0;
    const bounce = pose === 'fall' ? Math.exp(-Math.max(0, bt - .45) * 3.4) * Math.abs(Math.sin(Math.max(0, bt - .45) * 11)) * .09 : 0;
    const breathDy = pose === 'lie' ? Math.sin(t * 1.7) * .022 : pose === 'kneel' ? Math.sin(t * 3.4) * .018 : 0;
    return { bob, jump: jump + bounce, lie, squash, zig, dy: dy + breathDy, dx };
  };
  api.pose = (pose, t, bt = 0, prevPose = null) => {
    if (!ready) return { bob: 0, jump: 0, lie: 0, squash: 1, zig: 0, dy: 0, dx: 0 };
    if (!prevPose || prevPose === pose || bt >= .38) return applyPose(pose, t, bt);
    const w = ss(0, .38, bt);
    applyPose(prevPose, t, bt + 1.2);
    const from = {}; for (const n in bones) from[n] = bones[n].quaternion.clone();
    const offB = applyPose(pose, t, bt);
    for (const n in bones) bones[n].quaternion.slerpQuaternions(from[n], bones[n].quaternion, w);
    return offB;
  };
  // place: posisi + skala + rebah; off dari pose()
  api.place = (x, y, faceY, scale, off = {}) => {
    const { bob = 0, jump = 0, lie = 0, squash = 1, zig = 0, dy = 0, dx = 0 } = off;
    group.scale.set(scale / Math.sqrt(squash), scale * squash, scale);
    group.position.set(x + zig + dx, bob + jump + lie * .78 + dy + y, .35);
    group.quaternion.setFromEuler(new THREE.Euler(0, faceY, 0))
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -lie * Math.PI / 2)));
  };
  return api;
}

// ---------- Kamera shot preset (bahasa adegan butir 20) ----------
// ECU peristiwa / CU / medium aksi / wide. z kecil = dekat.
// Zoom out sedikit (perintah deaji 2026-12-18 10:29): camZ +±13%
// dari preset awal (2,15/2,55/3,4/4,6) agar teknisi + properti ECU
// utuh dalam frame, tidak mepet tepi.
export const SHOTS = {
  ecu:    { camY: 1.55, camZ: 2.45, lookY: 1.55, heroScale: 1.15 },
  cu:     { camY: 1.75, camZ: 2.9,  lookY: 1.62, heroScale: 1.1 },
  medium: { camY: 1.5,  camZ: 3.85, lookY: 1.3,  heroScale: 1.0 },
  wide:   { camY: 1.15, camZ: 5.15, lookY: 1.35, heroScale: 1.0 },
};
export function applyShot(camera, shot, t, bt, heroX, opts = {}) {
  const s = typeof shot === 'string' ? SHOTS[shot] : shot;
  const push = 1 - .09 * ss(0, 3, bt); // push-in 9% per beat
  const shake = opts.shake && bt < .6 ? Math.sin(t * 90) * .05 : 0;
  camera.position.set((opts.camX ?? heroX * .4) + Math.sin(t * .3) * .18 + shake,
    opts.camY ?? s.camY, (opts.camZ ?? s.camZ) * push);
  camera.lookAt(heroX * .35, opts.lookY ?? s.lookY, .1);
  if (opts.dutch) camera.rotation.z += opts.dutch;
}

// ---------- Tipografi impact DOM (zona aman 55% teratas) ----------
export const ANIME_CSS = `
.card{position:fixed;left:28px;right:96px;top:52px;z-index:5;color:#fff;
 font-family:Arial,sans-serif;font-weight:900;pointer-events:none}
#series{left:28px;right:auto;top:18px;background:#FF2E63;padding:7px 16px;
 border:3px solid #14102a;border-radius:999px;font-size:19px;transform:rotate(-2deg);
 box-shadow:3px 3px 0 #14102a}
#big{font-size:58px;font-weight:900;line-height:1.02;color:#fff;
 -webkit-text-stroke:2px #14102a;letter-spacing:.01em;transform-origin:left top}`;
// Angka kunci >=40% lebar frame; pill catatan aksi DILARANG di render final.
export function setBigText(el, text, shadow = PALETTE.pink, bt = 0) {
  el.innerText = text;
  el.style.textShadow = `5px 5px 0 ${shadow},-2px -2px 0 #14102a,2px -2px 0 #14102a,-2px 2px 0 #14102a`;
  const pop = 1 + .18 * Math.exp(-bt * 7);
  el.style.transform = `scale(${pop}) rotate(${-1.5 * Math.exp(-bt * 5)}deg)`;
}

// ---------- Aturan kit (gerbang still) ----------
export const KIT_RULES = [
  'Impor kit dulu; builder baru masuk kembali ke kit + katalog.',
  'Frame 0 ECU peristiwa, teknisi 45-60% tinggi frame, mute test = taruhan judul.',
  'Minimal 3 ECU/CU + 3 medium aksi + 1 wide; presenter full-body maks 2 beat.',
  'Pandangan baru tiap 1,5-3 detik, kamera selalu bergerak, pose tidak berulang.',
  'Properti ECU diinteraksikan teknisi, bukan dekorasi; utuh dalam frame.',
  'Pill/teks tidak menutup helm/wajah; lengan tidak terpotong tepi frame.',
  'Satu beat impact speed lines; beat lain lebih pelan. Akhir loop ke frame 0.',
  'Render penuh 720x1280, bukan upscale. Deterministik terhadap t.',
];
