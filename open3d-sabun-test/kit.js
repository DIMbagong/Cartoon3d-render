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
// makeHero juga memuat LAPISAN FISIKA KARAKTER (physics-informed motion):
// pegas teredam per sendi, bandul bahu, lokomosi momentum, sistem beban
// carry/pickUp/putDown, squash pendaratan — aktif malas (lazy) saat API
// fisika pertama dipanggil; API lama tidak berubah. Lihat README.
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
  // Auto-fit (diangkat dari salinan kit produksi Uang #1, 2026-12-10):
  // teks plat panjang menyusut agar tidak meluber keluar plat.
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
    // ANKLE (rangka v5.1, 2026-12-12): pivot pergelangan kaki di pusat
    // sepatu — heel-strike/toe-off gait + telapak rata saat jongkok.
    const ankle = new THREE.Group(); ankle.position.set(0, -0.295, 0);
    ankle.add(mesh(roundedBox(0.14, 0.09, 0.23, 0.03), shoeM, 0, 0, 0.035));
    knee.add(ankle);
    hip.add(knee); root.add(hip);
    parts[side < 0 ? 'hipL' : 'hipR'] = hip;
    parts[side < 0 ? 'kneeL' : 'kneeR'] = knee;
    parts[side < 0 ? 'ankleL' : 'ankleR'] = ankle;
  }

  // --- badan atas (pivot pinggul y=0,68 agar bisa membungkuk)
  const upper = new THREE.Group(); upper.position.set(0, 0.68, 0); root.add(upper);
  upper.rotation.order = 'YXZ';
  parts.upper = upper;
  // SPINE 2 SEGMEN (rangka v5.1): upper = pelvis/lumbar, chest = dada.
  // Counter-rotation dada-vs-pinggul saat jalan, arch dada saat kaget,
  // contrapposto idle — tanpa mengubah posisi dunia bagian mana pun.
  const chest = new THREE.Group(); chest.position.set(0, 0.26, 0);
  chest.rotation.order = 'YXZ';
  upper.add(chest);
  parts.chest = chest;
  const torso = mesh(new THREE.CapsuleGeometry(0.18, 0.30, 12, 24), shirt, 0, 0.02, 0);
  torso.scale.set(1.05, 1.0, 0.78);
  chest.add(torso);
  // LEHER (rangka v5.1): pivot di pangkal kepala, kepala anak leher.
  const neck = new THREE.Group(); neck.position.set(0, 0.48, 0);
  neck.rotation.order = 'YXZ';
  chest.add(neck);
  parts.neck = neck;
  neck.add(mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 20), skin, 0, -0.16, 0));

  // --- kepala (pusat lokal upper y=0,80 -> dunia 1,48)
  const headG = new THREE.Group(); headG.position.set(0, 0.06, 0);
  headG.rotation.order = 'YXZ';
  neck.add(headG);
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
    // CLAVICLE (rangka v5.1): pangkal di dada, bahu anak clavicle —
    // elevasi otomatis saat lengan naik >90° (tidak patah di ketiak).
    const clav = new THREE.Group(); clav.position.set(0.07 * side, 0.24, 0);
    clav.rotation.order = 'YXZ';
    const clavMesh = mesh(new THREE.CapsuleGeometry(0.038, 0.09, 6, 12), shirt, 0.072 * side, -0.012, 0);
    clavMesh.rotation.z = Math.PI / 2;
    clav.add(clavMesh);
    const sh = new THREE.Group(); sh.position.set(0.145 * side, -0.03, 0);
    sh.rotation.order = 'YXZ'; // twist Y sebelum pitch X: anti-gimbal
    sh.add(mesh(new THREE.SphereGeometry(0.068, 20, 16), shirt));
    sh.add(mesh(new THREE.CapsuleGeometry(0.052, 0.20, 8, 16), shirt, 0, -0.13, 0));
    const elbow = new THREE.Group(); elbow.position.set(0, -0.28, 0);
    elbow.rotation.order = 'YXZ'; // Y = pronasi/supinasi lengan bawah
    elbow.add(mesh(new THREE.CapsuleGeometry(0.047, 0.16, 8, 16), skin, 0, -0.105, 0));
    // PERGELANGAN + JARI (rangka v5.1): tangan anak wrist; 3 jari kapsul
    // kecil di muka tangan, menekuk saat menggenggam (grip channel).
    const wrist = new THREE.Group(); wrist.position.set(0, -0.25, 0);
    wrist.rotation.order = 'YXZ';
    wrist.add(mesh(new THREE.SphereGeometry(0.056, 20, 16), skin, 0, 0, 0));
    const fingers = new THREE.Group(); fingers.position.set(0, -0.035, 0.038);
    for (let fi = -1; fi <= 1; fi++) {
      const fg = mesh(new THREE.CapsuleGeometry(0.013, 0.035, 6, 10), skin, fi * 0.028, -0.02, 0.008);
      fg.rotation.x = 0.5;
      fingers.add(fg);
    }
    wrist.add(fingers);
    elbow.add(wrist);
    sh.add(elbow); clav.add(sh); chest.add(clav);
    parts[side < 0 ? 'clavicleL' : 'clavicleR'] = clav;
    parts[side < 0 ? 'shoulderL' : 'shoulderR'] = sh;
    parts[side < 0 ? 'elbowL' : 'elbowR'] = elbow;
    parts[side < 0 ? 'wristL' : 'wristR'] = wrist;
    parts[side < 0 ? 'fingersL' : 'fingersR'] = fingers;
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
    // Fisika karakter: majukan simulasi fixed-step ke t (no-op bila belum
    // diaktifkan lewat API fisika mana pun).
    if (phys.enabled) {
      if (phys.prevT === null || t < phys.prevT) { phys.prevT = t; phys.acc = 0; }
      phys.acc += Math.min(4, t - phys.prevT);
      phys.prevT = t;
      while (phys.acc >= PHYS_DT) { stepPhysics(PHYS_DT); phys.acc -= PHYS_DT; }
      writePhysics();
    }
  }

  function setBlink(on) { blinkOn = !!on; if (!blinkOn) { blinkStart = -1; applyPose(1); } }
  function setBreathing(on) { breathOn = !!on; if (!breathOn) upper.position.y = UPPER_Y; }

  // ============================================================ FISIKA =====
  // PHYSICS-INFORMED MOTION / PHYSICS-BASED CHARACTER (ditambahkan
  // 2026-12-10 atas penunjukan deaji: fisika lama hanya mengatur PROPERTI —
  // bandul timbangan, kelapa jatuh — sedangkan HERO bergerak kinematik murni
  // tanpa berat/momentum/reaksi beban). Lapisan ini menutup celah itu:
  //
  //   1. Pose dikejar PEGAS TEREDAM (spring-damper) per sendi → overshoot +
  //      settle natural, bukan lerp linier mentah.
  //   2. Lengan bebas = BANDUL bahu (periode dari panjang lengan,
  //      omega0 = sqrt(g/L)) yang ter-entrain oleh fase gait + bereaksi
  //      terhadap akselerasi tubuh (inersia).
  //   3. Lokomosi bermomentum: kecepatan dikejar dengan batas akselerasi;
  //      fase gait maju SEBANDING JARAK (theta' = v / (L_kaki * A)) sehingga
  //      kaki stance diam terhadap tanah di tengah langkah (anti foot-skate
  //      di titik berat); bob vertikal 2x frekuensi langkah lewat pegas;
  //      torso miring mengikuti akselerasi dan tegak kembali saat berhenti
  //      (follow-through); kepala tertinggal pegas (head lag).
  //   4. Beban carry(massa): postur dihitung dari massa — torso miring ke
  //      belakang, lengan melorot ke ekuilibrium pegas di bawah torsi beban
  //      (sag), lutut menekuk (geometri kaki terlipat), gait melambat.
  //      Benda yang ditaruh jatuh gravitasi + pantul/settle sesuai massa.
  //   5. Squash pendaratan pegas setelah lompatan (hop) + serap lutut.
  //
  // Integrasi: semi-implicit Euler FIXED-STEP dt = 1/240 di dalam update(t)
  // (akumulator; tanpa Math.random — deterministik, render frame-demi-frame
  // di GitHub reproduksibel). State tinggal di closure hero ini; properti
  // bebas yang jatuh dikelola registri per-hero yang sama.
  // AKTIVASI MALAS: fisika menyala saat API fisika pertama dipanggil
  // (setPose/walkTo/faceTo/pickUp/putDown/setCarry/hop). Sebelum itu hero
  // berperilaku persis seperti sebelumnya (parts boleh diatur langsung).
  // SETELAH aktif, pose diatur lewat setPose — gait/beban memiliki prioritas
  // atas saluran yang sedang mereka kendalikan (kaki saat berjalan, lengan
  // saat memegang). Ekspresi/kedip/napas tetap berjalan bersamaan.
  // BATASAN yang disadari: tanpa IK penuh — penanaman kaki adalah
  // pencocokan kecepatan di tengah stance, bukan penanaman eksak; jongkok
  // memakai geometri lipatan kaki analitik, bukan solver dua-tulang.
  const PHYS_DT = 1 / 240;
  const GRAV = 9.81;
  const L_LEG = 0.68;  // pivot pinggul (y=0,68) ke tapak sepatu
  const L_ARM = 0.53;  // pivot bahu ke tangan (0,28 + 0,25)

  const smooth01 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function mkSpring(x0, omega, zeta) { return { x: x0, v: 0, target: x0, omega, zeta }; }
  function stepSpring(s, dt) {
    const k = s.omega * s.omega, c = 2 * s.zeta * s.omega;
    s.v += (-k * (s.x - s.target) - c * s.v) * dt;
    s.x += s.v * dt;
  }
  // Bandul lengan: theta'' = -(g/L) sin(theta) - redaman + pegas ekuilibrium
  // (kEq * (eq - theta): 0 = bandul bebas; besar = terkunci ke pose genggam)
  // + drive eksternal (entrainment gait / inersia).
  function stepArm(arm, drive, dt) {
    const w0 = Math.sqrt(GRAV / L_ARM);
    const acc = -(GRAV / L_ARM) * Math.sin(arm.th) - 2 * 0.14 * w0 * arm.w
      + arm.kEq * (arm.eq - arm.th) + drive;
    arm.w += acc * dt;
    arm.th += arm.w * dt;
  }

  const phys = {
    enabled: false, prevT: null, acc: 0,
    ch: null, pose: {}, neutral: {}, neutralArmL: 0, neutralArmR: 0,
    armL: null, armR: null,
    px: 0, pz: 0, baseY: 0, vx: 0, vz: 0, ax: 0, az: 0,
    rotY: 0, rotYVel: 0, walk: null, faceTarget: null,
    gaitTheta: 0, gaitAmp: null, rootY: null, squash: null, crouch: null,
    jumpY: 0, jumpVY: 0,
    time: 0,
    carry: {
      mass: 0, obj: null, attached: false, phase: 'none', t: 0, dur: 0, hand: 'both',
      sag: null, blend: 0, grip: { y: 0.2, z: 0.4 }, spread: 0.12,
      attachPos: null, attachRot: null,
    },
    props: [],
  };

  function enablePhysics() {
    if (phys.enabled) return;
    phys.enabled = true;
    phys.baseY = root.position.y;
    phys.px = root.position.x; phys.pz = root.position.z;
    phys.rotY = root.rotation.y;
    const P = parts;
    const cs = (part, key, omega, zeta) => mkSpring(part.rotation[key], omega, zeta);
    // Kekakuan menurun pusat->ujung (overlap/follow-through bertingkat):
    // pelvis/dada kaku, pergelangan & kepala paling lentur (overshoot).
    phys.ch = {
      upperX: cs(P.upper, 'x', 8.5, 0.55), upperZ: cs(P.upper, 'z', 8.5, 0.55),
      upperY: cs(P.upper, 'y', 8.5, 0.6),
      chestX: cs(P.chest, 'x', 8, 0.55), chestZ: cs(P.chest, 'z', 8, 0.55),
      chestY: cs(P.chest, 'y', 8, 0.6),
      neckX: cs(P.neck, 'x', 6.5, 0.5), neckZ: cs(P.neck, 'z', 6.5, 0.5),
      neckY: cs(P.neck, 'y', 6.5, 0.55),
      headX: cs(P.head, 'x', 6.0, 0.50), headZ: cs(P.head, 'z', 6.0, 0.50),
      headY: cs(P.head, 'y', 6.0, 0.55),
      clavicleLZ: cs(P.clavicleL, 'z', 9, 0.6), clavicleRZ: cs(P.clavicleR, 'z', 9, 0.6),
      clavicleLY: cs(P.clavicleL, 'y', 9, 0.6), clavicleRY: cs(P.clavicleR, 'y', 9, 0.6),
      shoulderLZ: cs(P.shoulderL, 'z', 10, 0.6), shoulderRZ: cs(P.shoulderR, 'z', 10, 0.6),
      shoulderLY: cs(P.shoulderL, 'y', 10, 0.6), shoulderRY: cs(P.shoulderR, 'y', 10, 0.6),
      elbowLX: cs(P.elbowL, 'x', 11, 0.62), elbowRX: cs(P.elbowR, 'x', 11, 0.62),
      elbowLY: cs(P.elbowL, 'y', 11, 0.62), elbowRY: cs(P.elbowR, 'y', 11, 0.62),
      wristLX: cs(P.wristL, 'x', 7, 0.5), wristRX: cs(P.wristR, 'x', 7, 0.5),
      wristLZ: cs(P.wristL, 'z', 7, 0.5), wristRZ: cs(P.wristR, 'z', 7, 0.5),
      gripL: mkSpring(0, 9, 0.6), gripR: mkSpring(0, 9, 0.6),
      hipLX: cs(P.hipL, 'x', 13, 0.8), hipRX: cs(P.hipR, 'x', 13, 0.8),
      hipLZ: cs(P.hipL, 'z', 13, 0.8), hipRZ: cs(P.hipR, 'z', 13, 0.8),
      kneeLX: cs(P.kneeL, 'x', 14, 0.75), kneeRX: cs(P.kneeR, 'x', 14, 0.75),
      ankleLX: cs(P.ankleL, 'x', 13, 0.7), ankleRX: cs(P.ankleR, 'x', 13, 0.7),
    };
    for (const key of Object.keys(phys.ch)) phys.neutral[key] = phys.ch[key].x;
    phys.armL = { th: P.shoulderL.rotation.x, w: 0, eq: P.shoulderL.rotation.x, kEq: 0 };
    phys.armR = { th: P.shoulderR.rotation.x, w: 0, eq: P.shoulderR.rotation.x, kEq: 0 };
    phys.neutralArmL = phys.armL.th; phys.neutralArmR = phys.armR.th;
    phys.neutral.shoulderLX = phys.neutralArmL; phys.neutral.shoulderRX = phys.neutralArmR;
    phys.gaitAmp = mkSpring(0, 6, 0.9);
    phys.rootY = mkSpring(0, 11, 0.6);
    phys.squash = mkSpring(1, 12, 0.35);
    phys.crouch = mkSpring(0, 7, 0.75);
    phys.carry.sag = mkSpring(0, 5, 0.7);
  }

  // ------------------------------------------------------------- attach ----
  function attachObj() {
    const cy = phys.carry, obj = cy.obj;
    if (!obj) { cy.attached = false; return; }
    parts.upper.attach(obj); // pertahankan transform dunia, indukkan ke torso
    cy.attachPos = obj.position.clone();
    cy.attachRot = obj.rotation.clone();
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    cy.grip = { y: 0.34 - size.y * 0.30, z: 0.13 + size.z / 2 + 0.07 };
    cy.spread = THREE.MathUtils.clamp((size.x / 2 + 0.02 - 0.215) / 0.53, -0.30, 0.35);
    cy.attached = true; cy.blend = 0;
  }

  function releaseObj() {
    const cy = phys.carry, obj = cy.obj;
    if (!obj) return;
    const parent = root.parent; // grup hero harus anak scene (lihat README)
    if (parent) parent.attach(obj);
    obj.rotation.x = 0; obj.rotation.z = 0; // mendarat rata, yaw dipertahankan
    const box = new THREE.Box3().setFromObject(obj);
    phys.props.push({
      obj, y: obj.position.y, vy: 0,
      restY: obj.position.y - box.min.y, // posisi y saat dasar menyentuh lantai
      sizeY: Math.max(0.05, box.max.y - box.min.y),
      restitution: Math.max(0.08, 0.30 - cy.mass * 0.0022), // makin berat makin tak memantul
      squash: mkSpring(1, 15, 0.4), settled: false,
    });
    cy.obj = null; cy.attached = false; cy.mass = 0;
  }

  // --------------------------------------------------------- langkah sim ---
  function stepPhysics(dt) {
    phys.time += dt;
    const c = phys.ch, cy = phys.carry;
    const eFull = Math.min(1, Math.max(0, cy.mass) / 70);
    const e = Math.pow(eFull, 1.15); // usaha ternormalisasi 0..1

    // --- mesin fase beban: crouch (antisipasi) -> lift -> hold -> lower
    if (cy.phase === 'crouch' || cy.phase === 'lift' || cy.phase === 'lower' || cy.phase === 'recover') {
      cy.t += dt;
      if (cy.t >= cy.dur) {
        if (cy.phase === 'crouch') { attachObj(); cy.phase = 'lift'; cy.t = 0; cy.dur = 0.40 + 0.35 * eFull; }
        else if (cy.phase === 'lift') { cy.phase = 'hold'; cy.t = 0; cy.dur = 0; }
        else if (cy.phase === 'lower') { releaseObj(); cy.phase = 'recover'; cy.t = 0; cy.dur = 0.45; }
        else { cy.phase = 'none'; cy.t = 0; cy.dur = 0; }
      }
    }
    const holding = cy.phase === 'lift' || cy.phase === 'hold';
    const reaching = cy.phase === 'crouch' || cy.phase === 'lower';
    const residual = 0.15 + 0.35 * e;
    phys.crouch.target = cy.phase === 'crouch' ? 1 : cy.phase === 'lower' ? 0.85 : holding ? residual : 0;
    stepSpring(phys.crouch, dt);
    cy.sag.target = holding ? 0.34 * e : 0; // lengan melorot di bawah torsi beban
    stepSpring(cy.sag, dt);
    cy.blend = cy.phase === 'lift' ? smooth01(cy.t / Math.max(0.01, cy.dur))
      : cy.phase === 'hold' ? 1
      : cy.phase === 'lower' ? 1 - 0.85 * smooth01(cy.t / Math.max(0.01, cy.dur))
      : cy.blend;

    // --- lokomosi: kecepatan dikejar dengan batas akselerasi (momentum)
    const speedScale = cy.phase === 'hold' ? 1 / (1 + cy.mass / 34) : 1;
    let desVx = 0, desVz = 0;
    const speedNow = Math.hypot(phys.vx, phys.vz);
    if (phys.walk) {
      const dx = phys.walk.tx - phys.px, dz = phys.walk.tz - phys.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05 && speedNow < 0.15) phys.walk = null;
      else if (dist > 1e-4) {
        const top = phys.walk.speed * speedScale;
        const brake = (speedNow * speedNow) / (2 * 2.2) + 0.05;
        const want = dist < brake ? top * Math.max(0.12, dist / brake) : top;
        desVx = dx / dist * want; desVz = dz / dist * want;
      }
    }
    const accelMax = 2.4 * (0.65 + 0.35 * speedScale);
    let dvx = desVx - phys.vx, dvz = desVz - phys.vz;
    const dvMag = Math.hypot(dvx, dvz), dvCap = accelMax * dt;
    if (dvMag > dvCap) { dvx *= dvCap / dvMag; dvz *= dvCap / dvMag; }
    phys.vx += dvx; phys.vz += dvz;
    const aSm = Math.min(1, dt * 9); // akselerasi terhalus untuk lean/inersia
    phys.ax += (dvx / dt - phys.ax) * aSm;
    phys.az += (dvz / dt - phys.az) * aSm;
    phys.px += phys.vx * dt; phys.pz += phys.vz * dt;
    const speed = Math.hypot(phys.vx, phys.vz);

    // --- hadap: pegas sudut ke arah gerak (atau faceTarget saat diam)
    let targetRot = null;
    if (speed > 0.08) targetRot = Math.atan2(phys.vx, phys.vz);
    else if (phys.faceTarget !== null) targetRot = phys.faceTarget;
    if (targetRot !== null) {
      let d = targetRot - phys.rotY;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      phys.rotYVel += (55 * d - 10.5 * phys.rotYVel) * dt;
      phys.rotY += phys.rotYVel * dt;
    } else phys.rotYVel = 0;

    // --- gait: fase maju sebanding jarak tempuh (anti foot-skate)
    const strideScale = cy.phase === 'hold' ? 1 - 0.35 * e : 1;
    phys.gaitAmp.target = speed > 0.04
      ? Math.min(0.60, Math.max(0.10, (0.16 + 0.30 * speed) * strideScale)) : 0;
    stepSpring(phys.gaitAmp, dt);
    const A = phys.gaitAmp.x;
    if (A > 0.02 && speed > 0.02) phys.gaitTheta += speed / (L_LEG * Math.max(0.10, A)) * dt;
    const th = phys.gaitTheta, gf = Math.min(1, A / 0.40);
    const crouchLeg = 1 - Math.min(1, A / 0.30); // lipatan beban surut saat gait penuh
    const eHold = holding ? e : 0;

    // target dasar semua saluran: pose produksi (setPose) atau netral
    for (const key of Object.keys(c)) c[key].target = phys.pose[key] ?? phys.neutral[key];

    // gait menimpa kaki: ayunan bandul kaki + tekuk lutut pada fase swing
    if (A > 0.005) {
      c.hipLX.target = -A * Math.sin(th);
      c.hipRX.target = -A * Math.sin(th + Math.PI);
      const kneeAmp = 0.55 * Math.min(1, A / 0.45);
      c.kneeLX.target = kneeAmp * Math.pow(Math.max(0, Math.cos(th - 0.45)), 2);
      c.kneeRX.target = kneeAmp * Math.pow(Math.max(0, Math.cos(th + Math.PI - 0.45)), 2);
      c.upperZ.target = (phys.pose.upperZ ?? phys.neutral.upperZ) + 0.035 * Math.sin(th) * gf;
      // ANKLE gait: dorsifleksi heel-strike (kaki depan) -> plantar
      // toe-off (kaki belakang); anti kaki datar meluncur.
      c.ankleLX.target = -0.42 * Math.sin(th) * gf - 0.25 * phys.crouch.x;
      c.ankleRX.target = -0.42 * Math.sin(th + Math.PI) * gf - 0.25 * phys.crouch.x;
      // COUNTER-ROTATION: pelvis yaw searah kaki depan, dada berlawanan,
      // kepala menstabilkan horizon (leher mengompensasi dada).
      c.upperY.target = (phys.pose.upperY ?? 0) + 0.13 * Math.sin(th) * gf;
      c.chestY.target = (phys.pose.chestY ?? 0) - 0.20 * Math.sin(th) * gf;
      c.neckY.target = (phys.pose.neckY ?? 0) + 0.12 * Math.sin(th) * gf;
      c.chestZ.target = (phys.pose.chestZ ?? 0) - 0.03 * Math.sin(th) * gf;
    } else {
      // IDLE hidup: napas dada + sway pelvis halus + contrapposto ringan
      // (deterministik dari phys.time, bukan Math.random).
      const br = Math.sin(phys.time * Math.PI * 2 / 3.4);
      const sw = Math.sin(phys.time * Math.PI * 2 / 7.0);
      c.chestX.target = (phys.pose.chestX ?? 0) + 0.018 * br;
      c.upperZ.target = (phys.pose.upperZ ?? phys.neutral.upperZ) + 0.016 * sw;
      c.chestZ.target = (phys.pose.chestZ ?? 0) - 0.012 * sw;
      c.upperY.target = phys.pose.upperY ?? 0;
      c.chestY.target = phys.pose.chestY ?? 0;
      c.neckY.target = phys.pose.neckY ?? 0;
      c.ankleLX.target = phys.pose.ankleLX ?? -0.25 * phys.crouch.x;
      c.ankleRX.target = phys.pose.ankleRX ?? -0.25 * phys.crouch.x;
    }
    // jongkok antisipasi + tekuk menahan beban (lipatan kaki analitik:
    // paha mundur -0,70 / lutut lipat +0,90 per satuan jongkok)
    const hipAdd = (-0.70 * phys.crouch.x - 0.30 * eHold) * crouchLeg;
    const kneeAdd = (0.90 * phys.crouch.x + 0.42 * eHold) * crouchLeg;
    c.hipLX.target += hipAdd; c.hipRX.target += hipAdd;
    c.kneeLX.target += kneeAdd; c.kneeRX.target += kneeAdd;

    // lean torso: momentum akselerasi + bungkuk jongkok - miring beban
    const fwdX = Math.sin(phys.rotY), fwdZ = Math.cos(phys.rotY);
    const aF = phys.ax * fwdX + phys.az * fwdZ;
    c.upperX.target = (phys.pose.upperX ?? phys.neutral.upperX)
      + THREE.MathUtils.clamp(0.10 * aF, -0.10, 0.15)
      + 0.05 * Math.min(1, speed / 0.9)
      + 0.38 * phys.crouch.x
      - (holding ? 0.38 * e : 0);
    // kepala: tertinggal pegas dari torso (head lag) + kompensasi beban
    c.headX.target = (phys.pose.headX ?? phys.neutral.headX)
      - 0.55 * (c.upperX.x - (phys.pose.upperX ?? phys.neutral.upperX))
      + 0.028 * Math.sin(2 * th + 1.1) * gf
      + (holding ? 0.16 * e : 0);
    c.headZ.target = (phys.pose.headZ ?? phys.neutral.headZ)
      - 0.40 * c.upperZ.x + 0.02 * Math.sin(th) * gf;
    // DADA: arch mundur saat dua lengan terangkat tinggi (counter-balance
    // angkat tangan), condong menahan beban saat memegang, napas idle.
    const raiseAvg = Math.min(1, Math.max(0,
      ((-phys.armL.th - 0.9) + (-phys.armR.th - 0.9)) / 2.2));
    c.chestX.target = (phys.pose.chestX ?? 0)
      - 0.14 * raiseAvg
      + (holding ? -0.10 * e - 0.04 : 0)
      + (A > 0.005 ? 0.03 : 0.018 * Math.sin(phys.time * Math.PI * 2 / 3.4));
    c.neckX.target = (phys.pose.neckX ?? 0) - 0.35 * (c.chestX.x - (phys.pose.chestX ?? 0));

    // root Y: bob pegas di 2x frekuensi langkah + penurunan jongkok/beban
    const bobAmp = (0.016 + 0.014 * Math.min(1, speed)) * (1 + 0.5 * eHold);
    phys.rootY.target = (A > 0.005 ? -bobAmp * (0.5 - 0.5 * Math.cos(2 * th)) : 0)
      - 0.085 * phys.crouch.x - 0.038 * eHold;
    stepSpring(phys.rootY, dt);

    // --- lengan: bandul bahu bebas / menjangkau / memegang beban
    const driveBase = 6.5 * gf + (aF / L_ARM) * 0.85;
    for (const side of [0, 1]) {
      const arm = side === 0 ? phys.armL : phys.armR;
      const S = side === 0 ? 'L' : 'R';
      const poseKey = 'shoulder' + S + 'X';
      const elbKey = 'elbow' + S + 'X';
      const shZKey = 'shoulder' + S + 'Z';
      const sgn = side === 0 ? -1 : 1;
      // tangan yang memegang: 'both' (keranjang) atau satu sisi (gelas)
      const isHand = cy.hand === 'both' || cy.hand === S;
      let drive = 0;
      if (holding && isHand) {
        arm.eq = -0.98 + cy.sag.x + (A > 0.005 ? 0.04 * Math.sin(2 * th) * e : 0);
        arm.kEq = 22;
        c[elbKey].target = -0.45 - 0.28 * e;
        c[shZKey].target = sgn * cy.spread;
        // rantai genggam: bahu twist ke dalam, pronasi siku, pergelangan
        // menyangga dari bawah, jari menekuk — tangan benar-benar memegang.
        c['shoulder' + S + 'Y'].target = -sgn * 0.35;
        c['elbow' + S + 'Y'].target = -sgn * 0.45;
        c['wrist' + S + 'X'].target = -0.42;
        c['wrist' + S + 'Z'].target = sgn * 0.15;
        c['grip' + S].target = 1;
      } else if (reaching && isHand) {
        arm.eq = -0.75; arm.kEq = 20;
        c[elbKey].target = -0.25;
        c['shoulder' + S + 'Y'].target = -sgn * 0.25;
        c['wrist' + S + 'X'].target = -0.30;
        c['grip' + S].target = 0.55;
      } else if (phys.pose[poseKey] !== undefined && !(holding && !isHand && phys.pose[poseKey] === undefined)) {
        // Pose sukarela (menunjuk/melambai) harus menang melawan gravitasi
        // bandul (GRAV/L_ARM ≈ 18,5): kEq 16 membuat lengan angkat penuh
        // melorot ke horizontal. 60 = otot sukarela kuat, tetap berpegas.
        arm.eq = phys.pose[poseKey]; arm.kEq = 60;
        c[elbKey].target = phys.pose[elbKey] ?? phys.neutral[elbKey];
        c['shoulder' + S + 'Y'].target = phys.pose['shoulder' + S + 'Y'] ?? 0;
        c['elbow' + S + 'Y'].target = phys.pose['elbow' + S + 'Y'] ?? 0;
        // pergelangan tertinggal alami bila pose tidak menyebutnya
        c['wrist' + S + 'X'].target = phys.pose['wrist' + S + 'X'] ?? -0.22;
        c['wrist' + S + 'Z'].target = phys.pose['wrist' + S + 'Z'] ?? sgn * 0.10;
        c['grip' + S].target = phys.pose['grip' + S] ?? 0.15;
      } else {
        arm.kEq = 0; // bandul bebas: ter-entrain gait, berlawanan kaki se-sisi
        drive = driveBase * Math.sin(th + (side === 0 ? 0 : Math.PI));
        c[elbKey].target = (phys.pose[elbKey] ?? phys.neutral[elbKey]) - 0.30 * Math.max(0, arm.th);
        c['shoulder' + S + 'Y'].target = phys.pose['shoulder' + S + 'Y'] ?? 0;
        c['elbow' + S + 'Y'].target = phys.pose['elbow' + S + 'Y'] ?? 0;
        c['wrist' + S + 'X'].target = phys.pose['wrist' + S + 'X'] ?? -0.18;
        c['wrist' + S + 'Z'].target = phys.pose['wrist' + S + 'Z'] ?? 0;
        c['grip' + S].target = phys.pose['grip' + S] ?? 0.1;
      }
      // CLAVICLE elevasi otomatis mengikuti angkatan lengan (>~50° mulai
      // naik, penuh di atas kepala) + napas halus; pose bisa menimpa.
      const raise = Math.min(1, Math.max(0, (-arm.th - 0.85) / 1.1));
      c['clavicle' + S + 'Z'].target = (phys.pose['clavicle' + S + 'Z'] ?? 0)
        + sgn * 0.30 * raise + sgn * 0.012 * Math.sin(phys.time * Math.PI * 2 / 3.4);
      c['clavicle' + S + 'Y'].target = phys.pose['clavicle' + S + 'Y'] ?? -sgn * 0.18 * raise;
      stepArm(arm, drive, dt);
    }

    // majukan semua saluran pegas
    for (const key of Object.keys(c)) stepSpring(c[key], dt);

    // --- lompatan balistik + squash pendaratan
    if (phys.jumpVY !== 0 || phys.jumpY > 0) {
      phys.jumpVY -= GRAV * dt;
      phys.jumpY += phys.jumpVY * dt;
      if (phys.jumpY <= 0) {
        const impact = -phys.jumpVY;
        phys.jumpY = 0; phys.jumpVY = 0;
        phys.squash.v -= impact * 0.50; // impuls squash sebanding tumbukan
        phys.crouch.v += impact * 0.45;  // lutut menyerap lewat pegas jongkok
      }
    }
    stepSpring(phys.squash, dt);

    // --- properti bebas: jatuh gravitasi + pantulan/settle sesuai material
    for (const pr of phys.props) {
      if (!pr.settled) {
        pr.vy -= GRAV * dt;
        pr.y += pr.vy * dt;
        if (pr.y <= pr.restY) {
          pr.y = pr.restY;
          const impact = -pr.vy;
          if (impact > 0.6) { pr.vy = impact * pr.restitution; pr.squash.v -= impact * 0.32; }
          else { pr.vy = 0; pr.settled = true; pr.squash.v -= impact * 0.22; }
        }
      }
      stepSpring(pr.squash, dt);
    }
  }

  function writePhysics() {
    const P = parts, c = phys.ch, cy = phys.carry;
    P.upper.rotation.x = c.upperX.x; P.upper.rotation.z = c.upperZ.x;
    P.upper.rotation.y = c.upperY.x;
    P.chest.rotation.x = c.chestX.x; P.chest.rotation.z = c.chestZ.x;
    P.chest.rotation.y = c.chestY.x;
    P.neck.rotation.x = c.neckX.x; P.neck.rotation.z = c.neckZ.x;
    P.neck.rotation.y = c.neckY.x;
    P.head.rotation.x = c.headX.x; P.head.rotation.z = c.headZ.x;
    P.head.rotation.y = c.headY.x;
    P.clavicleL.rotation.z = c.clavicleLZ.x; P.clavicleR.rotation.z = c.clavicleRZ.x;
    P.clavicleL.rotation.y = c.clavicleLY.x; P.clavicleR.rotation.y = c.clavicleRY.x;
    P.shoulderL.rotation.x = phys.armL.th; P.shoulderR.rotation.x = phys.armR.th;
    P.shoulderL.rotation.z = c.shoulderLZ.x; P.shoulderR.rotation.z = c.shoulderRZ.x;
    P.shoulderL.rotation.y = c.shoulderLY.x; P.shoulderR.rotation.y = c.shoulderRY.x;
    P.elbowL.rotation.x = c.elbowLX.x; P.elbowR.rotation.x = c.elbowRX.x;
    P.elbowL.rotation.y = c.elbowLY.x; P.elbowR.rotation.y = c.elbowRY.x;
    P.wristL.rotation.x = c.wristLX.x; P.wristR.rotation.x = c.wristRX.x;
    P.wristL.rotation.z = c.wristLZ.x; P.wristR.rotation.z = c.wristRZ.x;
    P.fingersL.rotation.x = -1.15 * c.gripL.x;
    P.fingersR.rotation.x = -1.15 * c.gripR.x;
    P.hipL.rotation.x = c.hipLX.x; P.hipR.rotation.x = c.hipRX.x;
    P.hipL.rotation.z = c.hipLZ.x; P.hipR.rotation.z = c.hipRZ.x;
    P.kneeL.rotation.x = c.kneeLX.x; P.kneeR.rotation.x = c.kneeRX.x;
    P.ankleL.rotation.x = c.ankleLX.x; P.ankleR.rotation.x = c.ankleRX.x;
    root.position.x = phys.px; root.position.z = phys.pz;
    root.position.y = phys.baseY + phys.rootY.x + phys.jumpY;
    root.rotation.y = phys.rotY;
    const s = phys.squash.x, sxz = 1 / Math.sqrt(Math.max(0.5, s));
    root.scale.set(sxz, s, sxz); // squash bervolume tetap, berpangkal di tapak
    if (cy.obj && cy.attached && cy.attachPos) {
      const b = cy.blend;
      const gripX = cy.hand === 'L' ? -0.20 : cy.hand === 'R' ? 0.20 : 0;
      cy.obj.position.set(
        cy.attachPos.x + (gripX - cy.attachPos.x) * b,
        cy.attachPos.y + (cy.grip.y - cy.attachPos.y) * b,
        cy.attachPos.z + (cy.grip.z - cy.attachPos.z) * b);
      cy.obj.rotation.set(
        cy.attachRot.x * (1 - b), cy.attachRot.y * (1 - b), cy.attachRot.z * (1 - b));
    }
    for (const pr of phys.props) {
      const ps = pr.squash.x, pxz = 1 / Math.sqrt(Math.max(0.5, ps));
      pr.obj.position.y = pr.y + (1 - ps) * pr.sizeY * 0.5; // kompensasi pangkal squash
      pr.obj.scale.set(pxz, ps, pxz);
    }
  }

  // ------------------------------------------------------------ API fisika -
  const POSE_MAP = {
    upper: ['upperX', 'upperY', 'upperZ'], chest: ['chestX', 'chestY', 'chestZ'],
    neck: ['neckX', 'neckY', 'neckZ'], head: ['headX', 'headY', 'headZ'],
    clavicleL: [null, 'clavicleLY', 'clavicleLZ'], clavicleR: [null, 'clavicleRY', 'clavicleRZ'],
    shoulderL: ['shoulderLX', 'shoulderLY', 'shoulderLZ'],
    shoulderR: ['shoulderRX', 'shoulderRY', 'shoulderRZ'],
    elbowL: ['elbowLX', 'elbowLY', null], elbowR: ['elbowRX', 'elbowRY', null],
    wristL: ['wristLX', null, 'wristLZ'], wristR: ['wristRX', null, 'wristRZ'],
    hipL: ['hipLX', null, 'hipLZ'], hipR: ['hipRX', null, 'hipRZ'],
    kneeL: ['kneeLX', null, null], kneeR: ['kneeRX', null, null],
    ankleL: ['ankleLX', null, null], ankleR: ['ankleRX', null, null],
  };
  // setPose(pose, opts?) — target pose dikejar pegas teredam (overshoot +
  // settle), bukan lerp. Bentuk datar: { upperX: 0.3, kneeLX: 0.5, ... }
  // atau bersarang: { upper: {x, z}, shoulderL: {x, z}, ... }.
  // opts { omega, zeta } menimpa kekakuan saluran yang disentuh.
  function setPose(pose = {}, opts = {}) {
    enablePhysics();
    const put = (chKey, val) => {
      phys.pose[chKey] = val;
      const s = phys.ch[chKey];
      if (s) { if (opts.omega) s.omega = opts.omega; if (opts.zeta) s.zeta = opts.zeta; }
    };
    for (const [key, val] of Object.entries(pose)) {
      if (typeof val === 'number') put(key, val);
      else if (val && typeof val === 'object' && POSE_MAP[key]) {
        const [cx, cy, cz] = POSE_MAP[key];
        if (typeof val.x === 'number' && cx) put(cx, val.x);
        if (typeof val.y === 'number' && cy) put(cy, val.y);
        if (typeof val.z === 'number' && cz) put(cz, val.z);
      }
    }
  }

  // walkTo(x | {x, z}, { speed }) — berjalan bermomentum ke titik; berhenti
  // dengan deselerasi + settle pegas. Kecepatan efektif diskala massa beban.
  function walkTo(target, opts = {}) {
    enablePhysics();
    const tx = typeof target === 'number' ? target : (target?.x ?? phys.px);
    const tz = typeof target === 'number' ? phys.pz : (target?.z ?? phys.pz);
    phys.walk = { tx, tz, speed: Math.max(0.05, opts.speed ?? 0.9) };
    phys.faceTarget = null;
  }
  function stopWalk() { phys.walk = null; }
  // faceTo(x, z) / faceTo({x, z}) — memutar badan (pegas) menghadap titik.
  function faceTo(a, b) {
    enablePhysics();
    const tx = typeof a === 'object' ? a.x : a;
    const tz = typeof a === 'object' ? a.z : b;
    phys.faceTarget = Math.atan2(tx - phys.px, tz - phys.pz);
  }
  // pickUp(obj3d, massKg) — jongkok antisipasi (durasi/kedalaman ~ massa),
  // objek diindukkan ke torso dan dibaur ke titik genggam, lalu postur
  // beban berlaku. Grup hero harus sudah anak scene. Kembali false bila
  // sedang sibuk membawa.
  function pickUp(obj, massKg = 10, opts = {}) {
    enablePhysics();
    const cy = phys.carry;
    if (!obj || cy.phase !== 'none') return false;
    cy.obj = obj; cy.mass = Math.max(0, massKg); cy.attached = false;
    cy.hand = (opts.hand === 'L' || opts.hand === 'R') ? opts.hand : 'both';
    cy.phase = 'crouch'; cy.t = 0;
    cy.dur = 0.32 + 0.30 * Math.min(1, cy.mass / 70);
    return true;
  }
  // putDown() — menurunkan beban; objek lepas menjadi properti fisik bebas
  // (jatuh gravitasi + pantul/settle), tubuh pulih lewat pegas (recovery).
  function putDown() {
    const cy = phys.carry;
    if (cy.phase !== 'hold') return false;
    cy.phase = 'lower'; cy.t = 0; cy.dur = 0.38;
    return true;
  }
  // setCarry(massKg | null) — efek postur/kecepatan beban TANPA objek
  // (mis. beban sudah menempel lewat cara lain). null/0 = lepas postur.
  function setCarry(massKg) {
    enablePhysics();
    const cy = phys.carry;
    if (massKg === null || massKg === undefined || massKg <= 0) {
      if (cy.phase === 'hold' && !cy.obj) { cy.phase = 'recover'; cy.t = 0; cy.dur = 0.45; cy.mass = 0; }
      return;
    }
    cy.mass = massKg;
    if (cy.phase === 'none') cy.phase = 'hold';
  }
  // hop(heightMeter) — lompatan balistik kecil; mendarat memicu squash.
  function hop(height = 0.16) {
    enablePhysics();
    if (phys.jumpY === 0 && phys.jumpVY === 0) {
      phys.jumpVY = Math.sqrt(2 * GRAV * Math.max(0.02, height));
    }
  }
  // physicsState() — diagnostik terukur untuk QA (sudut dalam derajat).
  function physicsState() {
    if (!phys.enabled) return { enabled: false };
    return {
      enabled: true,
      speed: +Math.hypot(phys.vx, phys.vz).toFixed(3),
      leanDeg: +(phys.ch.upperX.x * 180 / Math.PI).toFixed(2),
      sagDeg: +(phys.carry.sag.x * 180 / Math.PI).toFixed(2),
      gaitAmpDeg: +(phys.gaitAmp.x * 180 / Math.PI).toFixed(2),
      carrying: (phys.carry.phase === 'hold' || phys.carry.phase === 'lift') ? phys.carry.mass : 0,
      phase: phys.carry.phase,
      pos: [+phys.px.toFixed(3), +phys.pz.toFixed(3)],
    };
  }

  // teleport(x, y, z, rotY?) — pindah seketika antar-set (produksi multi-set:
  // set di x=0/120/240/360). Fisika MEMILIKI root.position setelah aktif
  // (px/pz/baseY), jadi mengubah group.position langsung akan tertimpa
  // update berikutnya — selalu pakai teleport. Argumen null = pertahankan
  // nilai sekarang (mis. teleport(null, 0.46, null) untuk duduk di bangku).
  // Kecepatan + target jalan dibatalkan; pose/ekspresi tidak berubah.
  function teleport(x, y, z, rotY) {
    enablePhysics();
    if (x !== null && x !== undefined) phys.px = x;
    if (y !== null && y !== undefined) phys.baseY = y;
    if (z !== null && z !== undefined) phys.pz = z;
    if (rotY !== null && rotY !== undefined) phys.rotY = rotY;
    phys.vx = 0; phys.vz = 0; phys.walk = null; phys.faceTarget = null;
    phys.jumpY = 0; phys.jumpVY = 0;
    root.position.set(phys.px, phys.baseY + phys.rootY.x, phys.pz);
    root.rotation.y = phys.rotY;
  }

  setExpression('normal');

  return {
    group: root, parts, setExpression, update, setBlink, setBreathing,
    setPose, walkTo, stopWalk, faceTo, pickUp, putDown, setCarry, hop, physicsState,
    teleport,
  };
}
