// ============================================================================
// KIT PRODUKSI v5 — "Miniature Clay Diorama"
// Standar visual TERKUNCI channel RHYTHMop (keputusan deaji 2026-12-10,
// PENGEMBANGAN v5). Semua produksi open3d berikutnya WAJIB memakai modul ini
// untuk renderer, cahaya, material, dan hero — jangan rakit ulang per produksi.
//
// Sumber angka: spesifikasi final Gemini 4 Neon
// (~/workspace/gemini-analysis-20261210/gemini-style-advice.md bagian 3) +
// uji gaya A (~/workspace/style-trials/A-clay-diorama/style.js) dan preset
// hangat uji C (~/workspace/style-trials/C-cinema/style.js).
//
// Ekspor: PALETTE, ROUGHNESS, makeMat, setupRenderer, setupLighting,
//         roundedBox, contactShadow, makeLabelPlate, makeHero.
// ============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Palet 60-30-10 gaya A: latar saturasi rendah, sekunder menengah, aksen
// hanya baju hero + objek edukasi. TANPA hitam/putih murni (larangan gaya).
export const PALETTE = {
  wall: '#EAE3D5',        // 60% latar — krem hangat
  sky: '#D8E0E8',         // 60% latar — abu-biru lembut (background + fog siang)
  nightSky: '#151B2B',    // latar malam (biru gelap, bukan hitam)
  sage: '#8FA88B',        // 60/30 — hijau sage redam
  floorWood: '#9C6B4E',   // 30% — kayu cokelat hangat
  denim: '#4A6583',       // 30% — biru denim (celana, kubus beban)
  heroShirt: '#D95D39',   // 10% aksen TERKUNCI — Terracotta
  skin: '#E8B89A',        // kulit hangat
  hair: '#4A3428',        // cokelat tua redam
  cream: '#F4F1EA',       // putih hangat (bukan #FFFFFF)
  ink: '#181A20',         // mata (bukan #000000)
  mouth: '#7A4A3A',
  labelInk: '#2E2A26',    // tinta plat label
};

// Tabel material Gemini — stylized matte clay. Metalness 0 kecuali logam
// sungguhan (0,75) dan mata/kaca (0,05 agar catchlight hidup).
export const ROUGHNESS = {
  skin: 0.80,
  cloth: 0.88,   // baju / kain
  organ: 0.88,   // organ biologis (jantung, daun, dll)
  wall: 0.90,
  wood: 0.90,
  floor: 0.90,
  toy: 0.55,     // plastik mainan / properti
  metal: 0.35,
  eye: 0.18,     // mata karakter — butuh catchlight
  glass: 0.18,
};

export function makeMat(kind, color, opts = {}) {
  const metalness = kind === 'metal' ? 0.75 : (kind === 'eye' || kind === 'glass') ? 0.05 : 0.0;
  return new THREE.MeshStandardMaterial({
    color,
    roughness: ROUGHNESS[kind] ?? 0.85,
    metalness,
    ...opts,
  });
}

// Alias kompatibilitas dengan kode uji gaya (S.mat).
export const mat = makeMat;

// ---------------------------------------------------------------- renderer --
// ACES 1,05 + SRGB + PCFSoftShadowMap (terkunci).
export function setupRenderer(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

// ----------------------------------------------------------------- cahaya ---
// Gradasi senja untuk latar preset warm (teal gelap -> oranye horizon ->
// krem hangat), diporting dari uji C.
function duskGradient() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#2E4A5E');
  g.addColorStop(0.45, '#7C6A58');
  g.addColorStop(0.72, '#D98E54');
  g.addColorStop(1.0, '#E8B57E');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// setupLighting(scene, preset, opts)
//   preset: 'day' (bawaan diorama cerah) | 'night' | 'warm' (grade hangat
//           ala uji C untuk outdoor/golden-hour).
//   opts: { bg, fogDensity, shadowBounds=3.4, spillPos (warm: posisi point
//           light pijar), renderer (warm menaikkan exposure ke 1,10) }
// Termasuk IBL RoomEnvironment via PMREM. Mengembalikan { key, hemi, rim, ... }.
export function setupLighting(scene, preset = 'day', opts = {}) {
  // IBL RoomEnvironment butuh renderer untuk PMREM; berikan lewat
  // opts.renderer. Tanpa itu environment dilewati (cahaya tetap jalan).
  if (opts.renderer) {
    const pm = new THREE.PMREMGenerator(opts.renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  const bounds = opts.shadowBounds ?? 3.4;
  const mkKey = (color, intensity, pos, radius) => {
    const key = new THREE.DirectionalLight(color, intensity);
    key.position.set(...pos);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = radius;
    key.shadow.camera.left = -bounds; key.shadow.camera.right = bounds;
    key.shadow.camera.top = bounds; key.shadow.camera.bottom = -bounds;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 20;
    key.target.position.set(0, 0.8, -0.4);
    scene.add(key, key.target);
    return key;
  };
  const mkRim = (color, intensity, pos) => {
    const rim = new THREE.DirectionalLight(color, intensity);
    rim.position.set(...pos);
    rim.target.position.set(0, 1.0, 0);
    scene.add(rim, rim.target);
    return rim;
  };

  if (preset === 'night') {
    scene.environmentIntensity = 0.25;
    const bg = opts.bg ?? PALETTE.nightSky;
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.FogExp2(bg, opts.fogDensity ?? 0.012);
    const key = mkKey('#CFE0FF', 1.2, [3.2, 5.3, 3.7], 4);
    const hemi = new THREE.HemisphereLight('#7E97B8', '#3A3630', 0.35);
    scene.add(hemi);
    const rim = mkRim('#A8CCFF', 0.6, [-2.7, 3.2, -3.2]);
    return { key, hemi, rim };
  }

  if (preset === 'warm') {
    scene.environmentIntensity = 0.25; // IBL ditahan agar drama cahaya tidak terbasuh
    if (opts.renderer) opts.renderer.toneMappingExposure = 1.10;
    scene.background = opts.bg ? new THREE.Color(opts.bg) : duskGradient();
    scene.fog = new THREE.FogExp2(opts.fogColor ?? '#DFA06B', opts.fogDensity ?? 0.045);
    const key = mkKey('#FFA95E', 3.2, [-3.4, 2.0, 3.0], 6); // rendah menyamping, bayangan panjang
    const hemi = new THREE.HemisphereLight('#5E7E8F', '#6B4A33', 0.42); // fill teal
    scene.add(hemi);
    const rim = mkRim('#FFCE8F', 2.0, [-1.6, 2.8, -3.4]); // rim emas dari belakang
    const out = { key, hemi, rim };
    if (opts.spillPos) {
      const spill = new THREE.PointLight('#FF9A4D', 1.1, 5.5, 2);
      spill.position.set(...opts.spillPos);
      scene.add(spill);
      out.spill = spill;
    }
    return out;
  }

  // day (bawaan)
  scene.environmentIntensity = 0.45;
  const bg = opts.bg ?? PALETTE.sky;
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.FogExp2(bg, opts.fogDensity ?? 0.008); // 0,018 untuk outdoor
  const key = mkKey('#FFF3DF', 2.2, [3.2, 5.3, 3.7], 4);
  const hemi = new THREE.HemisphereLight('#D6E8FF', '#DFC5A8', 0.85);
  scene.add(hemi);
  const rim = mkRim('#A8CCFF', 0.85, [-2.7, 3.2, -3.2]);
  return { key, hemi, rim };
}

// ---------------------------------------------------------------- geometri --
// Semua properti utama WAJIB sudut tumpul (larangan gaya: BoxGeometry tajam).
export function roundedBox(w, h, d, r = 0.04, segments = 3) {
  return new RoundedBoxGeometry(w, h, d, segments, r);
}

// Fake contact shadow: plane gradien radial di y=0,004 agar kaki & properti
// terasa menapak (opacity bawaan 0,28 gaya A; 0,40 untuk grade warm).
let contactTex = null;
export function contactShadow(size = 0.65, opacity = 0.28) {
  if (!contactTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(20,16,12,0.85)');
    g.addColorStop(0.6, 'rgba(20,16,12,0.38)');
    g.addColorStop(1, 'rgba(20,16,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    contactTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.renderOrder = 1;
  return m;
}

// ------------------------------------------------------------------- label --
// Plat label CanvasTexture untuk objek edukasi (objek WAJIB berlabel di
// permukaannya, bukan kubus polos). Contoh: makeLabelPlate('70 kg', {title:'BEBAN'}).
export function makeLabelPlate(text, opts = {}) {
  const { title = null, w = 0.42, h = 0.27, bg = PALETTE.cream, ink = PALETTE.labelInk } = opts;
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.max(96, Math.round(512 * h / w));
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = ink; ctx.lineWidth = Math.round(c.height * 0.045);
  const pad = c.height * 0.06;
  ctx.beginPath(); ctx.roundRect(pad, pad, c.width - pad * 2, c.height - pad * 2, c.height * 0.11); ctx.stroke();
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fitFont = (weight, px, str) => {
    let fs = px;
    ctx.font = `${weight} ${fs}px ui-sans-serif, system-ui, sans-serif`;
    const maxW = c.width - pad * 6;
    const tw = ctx.measureText(str).width;
    if (tw > maxW) {
      fs = Math.max(16, Math.floor(fs * maxW / tw));
      ctx.font = `${weight} ${fs}px ui-sans-serif, system-ui, sans-serif`;
    }
  };
  if (title) {
    fitFont(700, Math.round(c.height * 0.19), title);
    ctx.fillText(title, c.width / 2, c.height * 0.30);
    fitFont(800, Math.round(c.height * 0.44), text);
    ctx.fillText(text, c.width / 2, c.height * 0.68);
  } else {
    fitFont(800, Math.round(c.height * 0.52), text);
    ctx.fillText(text, c.width / 2, c.height * 0.54);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const plate = new THREE.Mesh(
    roundedBox(w, h, 0.025, 0.012),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 })
  );
  plate.castShadow = true;
  return plate;
}

// -------------------------------------------------------------------- hero --
// HERO TERKUNCI satu desain untuk seluruh channel (spec Gemini):
// total 1,70 unit, kepala:badan 1:4,25, torso kapsul, rambut wajib dengan
// PONI SAPUAN TUNGGAL, wajah terkunci (mata glossy catchlight + alis kapsul),
// Group pivot bahu + bola bahu, tangan r=0,056 > pergelangan 0,045.
// Mengembalikan { group, parts, setExpression, update, setBlink,
// setBreathing }. setExpression('normal'|'happy'|'surprised'|'worried',
// { duration }) — duration > 0 = transisi mengalir lewat update(t).
// Lapisan hidup bawaan: kedip otomatis + napas halus (opts blink/breathing
// = false untuk mematikan; opts.blinkSeed membuat jadwal kedip deterministik).
export function makeHero(opts = {}) {
  const shirtC = opts.shirt ?? PALETTE.heroShirt;
  const skinC = opts.skin ?? PALETTE.skin;
  const hairC = opts.hair ?? PALETTE.hair;
  const pantsC = opts.pants ?? PALETTE.denim;
  const shoeC = opts.shoe ?? PALETTE.cream;
  const mouthC = opts.mouth ?? PALETTE.mouth;

  const skin = makeMat('skin', skinC);
  const shirt = makeMat('cloth', shirtC);
  const hairM = makeMat('cloth', hairC);
  const denim = makeMat('cloth', pantsC);
  const eyeM = makeMat('eye', PALETTE.ink);
  const shoeM = makeMat('toy', shoeC);

  const mesh = (geo, material, x = 0, y = 0, z = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };

  const root = new THREE.Group();
  const parts = {};

  // --- kaki: hipPivot -> paha -> lutut -> betis -> sepatu menapak y=0
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.095 * side, 0.68, 0);
    hip.add(mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 16), denim, 0, -0.17, 0));
    const knee = new THREE.Group(); knee.position.set(0, -0.34, 0);
    knee.add(mesh(new THREE.CapsuleGeometry(0.056, 0.22, 8, 16), denim, 0, -0.14, 0));
    knee.add(mesh(roundedBox(0.14, 0.09, 0.23, 0.03), shoeM, 0, -0.295, 0.035));
    hip.add(knee); root.add(hip);
    parts[side < 0 ? 'hipL' : 'hipR'] = hip;
    parts[side < 0 ? 'kneeL' : 'kneeR'] = knee;
  }

  // --- badan atas (pivot pinggul y=0,68 agar bisa membungkuk)
  const upper = new THREE.Group(); upper.position.set(0, 0.68, 0); root.add(upper);
  parts.upper = upper;
  const torso = mesh(new THREE.CapsuleGeometry(0.18, 0.30, 12, 24), shirt, 0, 0.28, 0);
  torso.scale.set(1.05, 1.0, 0.78);
  upper.add(torso);
  upper.add(mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 20), skin, 0, 0.58, 0));

  // --- kepala (pusat lokal y=0,80 -> dunia 1,48)
  const headG = new THREE.Group(); headG.position.set(0, 0.80, 0); upper.add(headG);
  parts.head = headG;
  const head = mesh(new THREE.SphereGeometry(0.20, 32, 24), skin);
  head.scale.set(1.0, 1.04, 0.95);
  headG.add(head);
  for (const side of [-1, 1]) {
    headG.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), skin, 0.19 * side, -0.01, 0));
  }

  // --- RAMBUT v5 (desain ulang): poni sapuan tunggal dari tepi cap.
  // Poni BUKAN lagi dua gumpalan oval terpisah (cacat uji A & C) dan bukan
  // gulungan tempelan — garis poni adalah tepi bawah cap itu sendiri.
  // Poni = TEPI CAP ITU SENDIRI: thetaLength dipangkas agar garis rambut
  // depan berhenti di y lokal ±0,10 (di atas alis 0,066, menyisakan dahi
  // kulit), dan cap dimiringkan z 0,06 agar tepinya menyapu diagonal ala
  // side-swept fringe. Satu massa rambut menyatu — tanpa bentuk tempelan.
  const cap = mesh(
    new THREE.SphereGeometry(0.212, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.40),
    hairM, 0, 0.014, -0.006);
  cap.scale.set(1.0, 1.04, 0.95);
  cap.rotation.set(-0.16, 0, 0.06);
  headG.add(cap);
  const backHair = mesh(new THREE.SphereGeometry(0.204, 24, 18), hairM, 0, 0.008, -0.045);
  backHair.scale.set(1.0, 1.0, 0.9);
  headG.add(backHair);
  parts.fringe = cap;

  // --- wajah TERKUNCI: mata bola glossy + catchlight, alis kapsul, mulut torus
  const BROW_Y = 0.066;
  const glintMeshes = []; // catchlight mata — disembunyikan kit saat kedip
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.024, 20, 16), eyeM, 0.068 * side, 0.01, 0.178, false);
    headG.add(eye);
    const glint = mesh(new THREE.SphereGeometry(0.0075, 10, 8),
      new THREE.MeshBasicMaterial({ color: PALETTE.cream }), 0.068 * side + 0.009, 0.020, 0.196, false);
    headG.add(glint);
    glintMeshes.push(glint);
    parts[side < 0 ? 'glintL' : 'glintR'] = glint;
    const browG = new THREE.Group(); browG.position.set(0.068 * side, BROW_Y, 0.180);
    const brow = mesh(new THREE.CapsuleGeometry(0.009, 0.032, 6, 12), hairM, 0, 0, 0, false);
    brow.rotation.z = Math.PI / 2;
    browG.add(brow); headG.add(browG);
    parts[side < 0 ? 'eyeL' : 'eyeR'] = eye;
    parts[side < 0 ? 'browL' : 'browR'] = browG;
  }
  const mouth = mesh(new THREE.TorusGeometry(0.042, 0.0085, 10, 28, Math.PI * 0.85),
    makeMat('cloth', mouthC), 0, -0.062, 0.182, false);
  mouth.rotation.set(0, 0, Math.PI * 1.075); // busur bawah = senyum
  headG.add(mouth);
  parts.mouth = mouth;

  // --- lengan: shoulderPivot Group di pusat bahu + bola bahu + siku.
  // Tangan r=0,056 > pergelangan 0,045: lengan tidak pernah copot/clipping.
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.215 * side, 0.47, 0);
    sh.add(mesh(new THREE.SphereGeometry(0.068, 20, 16), shirt));
    sh.add(mesh(new THREE.CapsuleGeometry(0.052, 0.20, 8, 16), shirt, 0, -0.13, 0));
    const elbow = new THREE.Group(); elbow.position.set(0, -0.28, 0);
    elbow.add(mesh(new THREE.CapsuleGeometry(0.047, 0.16, 8, 16), skin, 0, -0.105, 0));
    elbow.add(mesh(new THREE.SphereGeometry(0.056, 20, 16), skin, 0, -0.25, 0));
    sh.add(elbow); upper.add(sh);
    parts[side < 0 ? 'shoulderL' : 'shoulderR'] = sh;
    parts[side < 0 ? 'elbowL' : 'elbowR'] = elbow;
  }

  // ------------------------------------------------------- API ekspresi ----
  // Wajah digerakkan oleh POSE parameter yang bisa di-lerp:
  //   browDy     geser vertikal kedua alis dari BROW_Y
  //   browLz/Rz  rotasi kapsul alis (ujung dalam naik = worried, dst.)
  //   eyeScale   skala dasar mata (surprised membesar 1,30, worried 0,92)
  //   eyeY       faktor Y ekstra: happy 0,82 = "mata senyum" menyipit;
  //              kedip otomatis mengalikan faktor ini juga
  //   mouthScale skala mulut
  //   mouthArc   0 = senyum (busur bawah), 1 = cemberut (busur atas).
  //              Diwujudkan sebagai rotasi Z mesh mulut: pose senyum
  //              memakai rotasi PI*1,075; cemberut = senyum + PI (lengkung
  //              terbalik penuh). Nilai di antaranya ter-lerp mulus.
  const MOUTH_SMILE_Z = Math.PI * 1.075;
  const EXPRESSIONS = {
    normal:    { browDy: 0,     browLz: 0,     browRz: 0,    eyeScale: 1,    eyeY: 1,    mouthScale: 1,    mouthArc: 0 },
    happy:     { browDy: 0.010, browLz: -0.22, browRz: 0.22, eyeScale: 1,    eyeY: 0.82, mouthScale: 1.18, mouthArc: 0 },
    surprised: { browDy: 0.018, browLz: -0.10, browRz: 0.10, eyeScale: 1.30, eyeY: 1,    mouthScale: 0.55, mouthArc: 0 },
    worried:   { browDy: 0.004, browLz: 0.38,  browRz: -0.38, eyeScale: 0.92, eyeY: 1,   mouthScale: 0.78, mouthArc: 1 },
  };
  const poseFrom = { ...EXPRESSIONS.normal };
  const poseTo = { ...EXPRESSIONS.normal };
  const poseNow = { ...EXPRESSIONS.normal };
  let transStart = 0, transDur = 0, lastT = 0;

  // Kedip otomatis + napas halus (lapisan "hidup", bisa dimatikan per hero).
  // Kedip: interval acak 2–3,5 dtk, menutup 0,12 dtk, faktor Y minimum ±0,08.
  // Acak memakai Math.random bawaan; opts.blinkSeed (angka) menggantinya
  // dengan PRNG mulberry32 agar render frame-demi-frame tetap deterministik.
  let blinkOn = opts.blink !== false;
  let breathOn = opts.breathing !== false;
  let rngState = (opts.blinkSeed ?? 0x9E3779B9) >>> 0;
  const rng = typeof opts.blinkSeed === 'number'
    ? () => { rngState = (rngState + 0x6D2B79F5) >>> 0; let z = rngState; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }
    : Math.random;
  let nextBlink = -1, blinkStart = -1;
  const BLINK_DUR = 0.12, BREATH_PERIOD = 3.4, UPPER_Y = 0.68;

  function applyPose(blinkF) {
    const { browL, browR, eyeL, eyeR } = parts;
    browL.position.y = BROW_Y + poseNow.browDy;
    browR.position.y = BROW_Y + poseNow.browDy;
    browL.rotation.z = poseNow.browLz;
    browR.rotation.z = poseNow.browRz;
    const ey = poseNow.eyeScale * poseNow.eyeY * blinkF;
    eyeL.scale.set(poseNow.eyeScale, ey, poseNow.eyeScale);
    eyeR.scale.set(poseNow.eyeScale, ey, poseNow.eyeScale);
    for (const g of glintMeshes) g.visible = blinkF > 0.4;
    mouth.scale.setScalar(poseNow.mouthScale);
    mouth.rotation.z = MOUTH_SMILE_Z + Math.PI * poseNow.mouthArc;
  }

  // setExpression(name, { duration }) — tanpa duration (atau 0) = berubah
  // seketika (perilaku lama). Dengan duration > 0, pose me-lerp linier dari
  // pose yang SEDANG tampil ke target selama duration detik; kemajuan
  // digerakkan oleh update(t). Memanggil lagi di tengah transisi aman:
  // pose saat ini dibekukan sebagai titik awal baru (tanpa lompatan).
  function setExpression(name = 'normal', exprOpts = {}) {
    const target = EXPRESSIONS[name] ?? EXPRESSIONS.normal;
    const dur = Math.max(0, exprOpts.duration ?? 0);
    Object.assign(poseFrom, poseNow);
    Object.assign(poseTo, target);
    transDur = dur;
    transStart = lastT;
    if (dur === 0) { Object.assign(poseNow, target); applyPose(1); }
  }

  // update(t) — WAJIB dipanggil tiap frame dengan t = detik absolut yang
  // monoton naik. Mengerjakan: transisi ekspresi, kedip otomatis, napas.
  function update(t) {
    if (t < lastT) { // waktu mundur (capture melompat): setel ulang jam hidup
      Object.assign(poseNow, poseTo); transDur = 0; nextBlink = -1; blinkStart = -1;
    }
    lastT = t;
    if (transDur > 0) {
      const k = Math.min(1, Math.max(0, (t - transStart) / transDur));
      for (const key of Object.keys(poseNow)) {
        poseNow[key] = poseFrom[key] + (poseTo[key] - poseFrom[key]) * k;
      }
    }
    let blinkF = 1;
    if (blinkOn) {
      if (nextBlink < 0) nextBlink = t + 2 + rng() * 1.5;
      if (blinkStart < 0 && t >= nextBlink) blinkStart = nextBlink;
      if (blinkStart >= 0) {
        const ph = (t - blinkStart) / BLINK_DUR;
        if (ph >= 1) { blinkStart = -1; nextBlink = t + 2 + rng() * 1.5; }
        else blinkF = 1 - 0.92 * Math.sin(Math.PI * ph);
      }
    }
    applyPose(blinkF);
    // Napas: upper naik-turun ±0,0045 (kepala & lengan terbawa sebagai anak).
    upper.position.y = UPPER_Y + (breathOn ? 0.0045 * Math.sin(t * Math.PI * 2 / BREATH_PERIOD) : 0);
  }

  function setBlink(on) { blinkOn = !!on; if (!blinkOn) { blinkStart = -1; applyPose(1); } }
  function setBreathing(on) { breathOn = !!on; if (!breathOn) upper.position.y = UPPER_Y; }

  setExpression('normal');

  return { group: root, parts, setExpression, update, setBlink, setBreathing };
}
