// True-3D stylized character + plaza environment, ported from deaji's pasted
// StylizedCharacterScene (2026-11-29): real three.js geometry (sphere head,
// capsule limbs on arm pivots, sculpted hair, heterochromia eyes) instead of
// the bridge engine's 2D billboard cards. Builders are plain three.js — no
// DOM container, no OrbitControls, no window listeners — so they drop into
// any Remotion composition. Proportions/colours were reworked 2026-11-29
// toward deaji's Pixar-chibi reference render: big tapered head (~40% of
// total height), layered swept hair strands, bigger eyes with lash arcs,
// blush, folded collar + stitching.
import * as THREE from "three";

export type StylizedOpts = {
  hairCol?: number;
  jacketCol?: number;
  skinCol?: number;
  /** character's right eye (screen-left) — his default red 0xc81d11 */
  eyeR?: number;
  /** character's left eye (screen-right) — his default green 0x4ca626 */
  eyeL?: number;
};

export type StylizedChar = {
  group: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
};

// ---- canvas textures (his createSkyTexture / createPlazaGroundTexture) ----

export const createSkyTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Gradasi langit biru cerah ke horizon hangat
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#3b8eea");
  grad.addColorStop(0.55, "#8ec5fc");
  grad.addColorStop(1, "#e8f3ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Awan lembut bergaya Pixar/3D stylized
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  const drawCloud = (x: number, y: number, scale: number) => {
    ctx.beginPath();
    ctx.arc(x, y, 30 * scale, 0, Math.PI * 2);
    ctx.arc(x + 25 * scale, y - 10 * scale, 35 * scale, 0, Math.PI * 2);
    ctx.arc(x + 55 * scale, y, 28 * scale, 0, Math.PI * 2);
    ctx.arc(x - 22 * scale, y + 5 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(110, 120, 1.1);
  drawCloud(360, 95, 1.4);
  drawCloud(250, 175, 0.8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export const createPlazaGroundTexture = (): THREE.CanvasTexture => {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  // Warna dasar beton paving
  ctx.fillStyle = "#cfc7bc";
  ctx.fillRect(0, 0, size, size);

  // Garis nat ubin
  ctx.strokeStyle = "rgba(90, 80, 70, 0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Lingkaran luar cokelat tua
  ctx.beginPath();
  ctx.arc(cx, cy, 440, 0, Math.PI * 2);
  ctx.fillStyle = "#5c3d2e";
  ctx.fill();

  // Latar merah lingkaran
  ctx.beginPath();
  ctx.arc(cx, cy, 405, 0, Math.PI * 2);
  ctx.fillStyle = "#c83e32";
  ctx.fill();

  // Pola bintang/segitiga putih & cokelat (12 sudut)
  const spikes = 12;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 405 : 250;
    const angle = (i * Math.PI) / spikes;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "#f5f1e8";
  ctx.fill();

  // Cincin tengah cokelat
  ctx.beginPath();
  ctx.arc(cx, cy, 200, 0, Math.PI * 2);
  ctx.fillStyle = "#6b4937";
  ctx.fill();

  // Inti lingkaran krem-putih
  ctx.beginPath();
  ctx.arc(cx, cy, 130, 0, Math.PI * 2);
  ctx.fillStyle = "#efe9de";
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

// ---- environment (his buildEnvironment) ----

export const buildPlazaEnv = (): THREE.Group => {
  const env = new THREE.Group();

  // Pelataran Alun-Alun
  const groundGeo = new THREE.CircleGeometry(18, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    map: createPlazaGroundTexture(),
    roughness: 0.85,
    metalness: 0.05,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  env.add(ground);

  // Rumput latar belakang
  const grassGeo = new THREE.RingGeometry(17.8, 60, 64);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x5c8d3e,
    roughness: 0.9,
  });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.01;
  env.add(grass);

  // Pepohonan stylized di latar belakang
  const treePositions: [number, number][] = [
    [-6.5, -9],
    [-9.5, -7.5],
    [-4.0, -11.5],
    [6.5, -8.5],
    [9.5, -6.5],
    [4.2, -12],
  ];

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3e2b, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x4f8a36, roughness: 0.75 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x6ca644, roughness: 0.75 });

  const makeTree = (x: number, z: number, scale: number) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 12), trunkMat);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    tree.add(trunk);

    const foliage1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 2), leafMat1);
    foliage1.position.set(0, 2.2, 0);
    foliage1.castShadow = true;
    tree.add(foliage1);

    const foliage2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 2), leafMat2);
    foliage2.position.set(0.55, 2.6, 0.3);
    foliage2.castShadow = true;
    tree.add(foliage2);

    tree.scale.setScalar(scale);
    tree.position.set(x, 0, z);
    env.add(tree);
  };

  treePositions.forEach(([x, z], idx) => makeTree(x, z, 0.9 + (idx % 3) * 0.2));

  // Pohon tambahan lebih kecil, lebih ke belakang (lapisan kedalaman)
  const backTreePositions: [number, number, number][] = [
    [-13.5, -13, 0.6],
    [13.5, -12, 0.65],
    [-16.5, -6, 0.55],
    [16.5, -9.5, 0.6],
  ];
  backTreePositions.forEach(([x, z, s]) => makeTree(x, z, s));

  // Bukit hijau jauh di cakrawala (z −35..−45), lembut terkena kabut
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x6fa055, roughness: 0.95 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x7fae5e, roughness: 0.95 });
  const hills: [number, number, number, number, THREE.MeshStandardMaterial][] = [
    [-19, -40, 15, 0.3, hillMat1],
    [11, -45, 19, 0.26, hillMat2],
    [27, -37, 10, 0.34, hillMat1],
  ];
  hills.forEach(([x, z, r, sy, mat]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat);
    hill.scale.set(1, sy, 0.6);
    hill.position.set(x, -r * sy * 0.25, z);
    env.add(hill);
  });

  return env;
};

// ---- the character (his buildCharacter, faithfully) ----

export const buildStylizedCharacter = (opts: StylizedOpts = {}): StylizedChar => {
  const hairCol = opts.hairCol ?? 0x1668d6;
  const jacketCol = opts.jacketCol ?? 0x1d4486;
  const skinCol = opts.skinCol ?? 0xffd5bc;
  const eyeR = opts.eyeR ?? 0xc81d11;
  const eyeL = opts.eyeL ?? 0x4ca626;

  const characterGroup = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const headGroup = new THREE.Group();

  // Material Utama
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinCol,
    roughness: 0.55,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairCol,
    roughness: 0.35,
    metalness: 0.1,
  });
  // Varian helai rambut: helai selang-seling sedikit lebih gelap / lebih terang
  // agar tiap helai terbaca sendiri-sendiri (bukan satu kubah mulus).
  const hairShade = (k: number) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairCol).multiplyScalar(k),
      roughness: 0.35,
      metalness: 0.1,
    });
  const hairMatDark = hairShade(0.92);
  const hairMatLight = hairShade(1.06);
  const hairMatBase = hairShade(0.78); // pengisi di bawah helai
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0x7fa3d8, roughness: 0.7 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketCol,
    roughness: 0.65,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.25,
    metalness: 0.8,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.75,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x333336,
    roughness: 0.45,
  });

  // --- 1. KAKI & SEPATU ---
  const createLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0, 0);

    // Sepatu bulat
    const shoeBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 8, 16), shoeMat);
    shoeBase.rotation.x = Math.PI / 2;
    shoeBase.position.set(0, 0.09, 0.06);
    shoeBase.scale.set(1.05, 1.0, 0.85);
    shoeBase.castShadow = true;
    legGroup.add(shoeBase);

    // Sol sepatu
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.165, 8, 16), pantsMat);
    sole.rotation.x = Math.PI / 2;
    sole.position.set(0, 0.04, 0.06);
    sole.scale.set(1.05, 1.0, 0.4);
    legGroup.add(sole);

    // Celana panjang (lebih pendek — proporsi chibi)
    const pantLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.62, 20), pantsMat);
    pantLeg.position.set(0, 0.44, 0);
    pantLeg.castShadow = true;
    legGroup.add(pantLeg);

    // Lipatan ujung celana (cuff)
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.018, 10, 24), pantsMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.16, 0);
    legGroup.add(cuff);

    return legGroup;
  };

  characterGroup.add(createLeg(-0.17));
  characterGroup.add(createLeg(0.17));

  // --- 2. BADAN / JAKET BIRU TUA ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.08, 0);

  // Badan jaket (tapered cylinder, lebih pendek & lebar — chibi)
  const jacketBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.35, 0.58, 32),
    jacketMat
  );
  jacketBody.scale.set(1.12, 1, 0.8);
  jacketBody.castShadow = true;
  torsoGroup.add(jacketBody);

  // Bahu membulat
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 16), jacketMat);
  shoulders.position.set(0, 0.26, 0);
  shoulders.scale.set(1.14, 0.45, 0.8);
  shoulders.castShadow = true;
  torsoGroup.add(shoulders);

  // Kerah kemeja lipat: pita leher + dua flap segitiga miring di depan
  const collarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.17, 0.07, 24),
    jacketMat
  );
  collarBand.position.set(0, 0.32, 0.01);
  torsoGroup.add(collarBand);
  [-1, 1].forEach((s) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.11), jacketMat);
    flap.position.set(s * 0.078, 0.315, 0.19);
    flap.rotation.set(-0.35, s * -0.5, s * 0.18);
    flap.castShadow = true;
    torsoGroup.add(flap);
  });

  // Jahitan depan: dua garis tipis terang mengapit deretan kancing
  [-1, 1].forEach((s) => {
    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.46, 0.004), stitchMat);
    stitch.position.set(s * 0.055, -0.01, 0.258);
    stitch.rotation.x = 0.087; // mengikuti taper badan jaket
    torsoGroup.add(stitch);
  });

  // 4 Kancing Emas di bagian depan
  const buttonYPositions = [0.22, 0.08, -0.06, -0.2];
  buttonYPositions.forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 16), goldMat);
    btn.scale.set(1, 1, 0.55);
    btn.position.set(0, by, 0.252 - by * 0.035);
    btn.castShadow = true;
    torsoGroup.add(btn);
  });

  // Kantong samping kecil
  [-0.19, 0.19].forEach((px) => {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.02), jacketMat);
    pocket.position.set(px, -0.13, 0.235);
    pocket.rotation.z = px < 0 ? 0.2 : -0.2;
    pocket.rotation.y = px < 0 ? -0.35 : 0.35;
    torsoGroup.add(pocket);
  });

  characterGroup.add(torsoGroup);

  // --- 3. LENGAN KANAN (DI SAMPING BADAN) ---
  rightArmPivot.position.set(-0.34, 1.3, 0);
  const rightSleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.38, 8, 16),
    jacketMat
  );
  rightSleeve.position.set(-0.04, -0.21, 0.02);
  rightSleeve.rotation.z = -0.14;
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);

  // Jahitan melingkar di ujung lengan kanan
  const rightCuffStitch = new THREE.Mesh(new THREE.TorusGeometry(0.077, 0.006, 8, 24), stitchMat);
  rightCuffStitch.position.set(-0.068, -0.4, 0.026);
  rightCuffStitch.rotation.x = Math.PI / 2;
  rightCuffStitch.rotation.y = -0.14;
  rightArmPivot.add(rightCuffStitch);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), skinMat);
  rightHand.position.set(-0.08, -0.47, 0.03);
  rightHand.scale.set(0.9, 1.15, 0.8);
  rightHand.castShadow = true;
  rightArmPivot.add(rightHand);

  characterGroup.add(rightArmPivot);

  // --- 4. LENGAN KIRI (TERANGKAT MELAMBAI) ---
  leftArmPivot.position.set(0.34, 1.3, 0);

  // Lengan atas (ke samping & sedikit ke atas)
  const upperLeftArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.2, 8, 16),
    jacketMat
  );
  upperLeftArm.position.set(0.13, 0.03, 0.02);
  upperLeftArm.rotation.z = -1.15;
  upperLeftArm.castShadow = true;
  leftArmPivot.add(upperLeftArm);

  // Lengan bawah (menekuk ke atas untuk melambai)
  const foreLeftArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.072, 0.2, 8, 16),
    jacketMat
  );
  foreLeftArm.position.set(0.28, 0.2, 0.04);
  foreLeftArm.rotation.z = -0.38;
  foreLeftArm.castShadow = true;
  leftArmPivot.add(foreLeftArm);

  // Jahitan melingkar di ujung lengan bawah kiri
  const leftCuffStitch = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.006, 8, 24), stitchMat);
  leftCuffStitch.position.set(0.315, 0.29, 0.045);
  leftCuffStitch.rotation.x = Math.PI / 2;
  leftCuffStitch.rotation.z = -0.38;
  leftArmPivot.add(leftCuffStitch);

  // Telapak tangan & 5 jari melambai
  const handGroup = new THREE.Group();
  handGroup.position.set(0.35, 0.37, 0.05);
  handGroup.rotation.z = -0.35;

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), skinMat);
  palm.scale.set(1.05, 1.1, 0.55);
  palm.castShadow = true;
  handGroup.add(palm);

  const fingerConfigs = [
    { x: -0.075, y: 0.01, rot: 0.75, len: 0.065 },  // Jempol
    { x: -0.045, y: 0.09, rot: 0.22, len: 0.085 },  // Telunjuk
    { x: -0.012, y: 0.10, rot: 0.05, len: 0.095 },  // Tengah
    { x: 0.022, y: 0.095, rot: -0.1, len: 0.085 },  // Manis
    { x: 0.052, y: 0.075, rot: -0.25, len: 0.068 }, // Kelingking
  ];

  fingerConfigs.forEach((f) => {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.016, f.len, 6, 10),
      skinMat
    );
    finger.position.set(f.x, f.y, 0);
    finger.rotation.z = f.rot;
    finger.castShadow = true;
    handGroup.add(finger);
  });

  leftArmPivot.add(handGroup);
  characterGroup.add(leftArmPivot);

  // --- 5. KEPALA & WAJAH CHIBI ---
  headGroup.position.set(0, 1.76, 0.02);

  // Kepala BESAR: bola lebar berpipi penuh, dagu lebih sempit (bola dagu halus)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.51, 36, 36), skinMat);
  headMesh.scale.set(1.08, 0.94, 0.98);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), skinMat);
  chin.scale.set(0.8, 0.72, 0.78);
  chin.position.set(0, -0.3, 0.05);
  chin.castShadow = true;
  headGroup.add(chin);

  // Telinga kiri & kanan
  [-0.545, 0.545].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), skinMat);
    ear.position.set(ex, -0.06, -0.02);
    ear.scale.set(0.5, 1.05, 0.8);
    ear.castShadow = true;
    headGroup.add(ear);
  });

  // Hidung mungil (lebih kecil)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), skinMat);
  nose.position.set(0, -0.09, 0.475);
  nose.scale.set(1.15, 0.85, 0.9);
  headGroup.add(nose);

  // Rona pipi lembut (cakram datar semi-transparan di kedua pipi)
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xf2a18e,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  [-1, 1].forEach((s) => {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), blushMat);
    blush.position.set(s * 0.315, -0.13, 0.395);
    blush.rotation.set(-0.05, s * 0.6, 0);
    blush.renderOrder = 2;
    headGroup.add(blush);
  });

  // Senyum ramah, sedikit lebih lebar (TubeGeometry melengkung)
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.14, -0.2, 0.44),
    new THREE.Vector3(0, -0.27, 0.465),
    new THREE.Vector3(0.14, -0.2, 0.44)
  );
  const smileGeo = new THREE.TubeGeometry(smileCurve, 20, 0.013, 8, false);
  const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x4a2518, roughness: 0.6 });
  const smileMesh = new THREE.Mesh(smileGeo, darkBrownMat);
  headGroup.add(smileMesh);

  // --- 6. MATA BESAR HETEROCHROMIA (KANAN MERAH, KIRI HIJAU) ---
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.55 });
  const createEye = (xPos: number, irisHex: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xPos, -0.02, 0.415);
    eyeGroup.rotation.y = xPos < 0 ? -0.2 : 0.2;

    // Bola mata putih (Sclera) — lebih besar
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 })
    );
    sclera.scale.set(1, 1.08, 0.6);
    eyeGroup.add(sclera);

    // Iris berwarna (Merah / Hijau) — lebih besar
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 24, 24),
      new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.2 })
    );
    iris.position.set(0, 0, 0.055);
    iris.scale.set(1, 1.05, 0.45);
    eyeGroup.add(iris);

    // Pupil hitam
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x0d0d10 })
    );
    pupil.position.set(0, 0, 0.075);
    pupil.scale.set(1, 1.05, 0.3);
    eyeGroup.add(pupil);

    // Kilau cahaya mata (Catchlight) — utama + kedua yang lebih kecil
    const highlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    highlight.position.set(-0.028, 0.03, 0.095);
    eyeGroup.add(highlight);

    const highlight2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    highlight2.position.set(0.026, -0.022, 0.098);
    eyeGroup.add(highlight2);

    // Garis kelopak atas gelap (busur torus tipis di atas mata)
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.013, 8, 24, Math.PI * 0.7), lidMat);
    lid.position.set(0, 0.045, 0.045);
    lid.rotation.set(-0.1, 0, Math.PI * 0.15);
    eyeGroup.add(lid);

    return eyeGroup;
  };

  // Mata kanan karakter (sisi kiri layar) = Merah, Mata kiri karakter (sisi kanan layar) = Hijau
  // Posisi sedikit lebih rendah & lebih renggang
  headGroup.add(createEye(-0.2, eyeR));
  headGroup.add(createEye(0.2, eyeL));

  // Alis biru tua ekspresif
  [-0.205, 0.205].forEach((bx) => {
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.14, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x102a54, roughness: 0.5 })
    );
    brow.position.set(bx, 0.215, 0.42);
    brow.rotation.z = bx < 0 ? 1.42 : -1.42;
    brow.rotation.y = bx < 0 ? -0.2 : 0.2;
    headGroup.add(brow);
  });

  // --- 7. RAMBUT BIRU BERLAPIS (HELAIAN MENYAPU) ---
  // Bukan lagi satu kubah mulus: 9 helaian memanjang yang tumpang-tindih,
  // menyapu dari belahan di kanan-atas menuju kiri, dengan variasi warna
  // antarhelai (×0.92 / ×1.06) agar tiap helai terbaca sendiri-sendiri.
  const hairGroup = new THREE.Group();

  // Pengisi rendah di bawah helai (warna lebih gelap, hanya menutup celah)
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMatBase
  );
  hairBase.scale.set(1.06, 0.96, 1.0);
  hairBase.rotation.x = -0.3;
  hairBase.position.set(0, 0.05, -0.03);
  hairBase.castShadow = true;
  hairGroup.add(hairBase);

  // Helaian: bola satuan yang diskalakan panjang-tipis, diputar mengikuti sapuan
  const strandGeo = new THREE.SphereGeometry(0.5, 24, 18);
  type Strand = {
    p: [number, number, number];
    s: [number, number, number];
    r: [number, number, number];
    m: THREE.Material;
  };
  const strands: Strand[] = [
    // sapuan utama depan — besar, menuju kiri (terang)
    { p: [-0.2, 0.4, 0.16], s: [0.95, 0.3, 0.42], r: [0, -0.15, 0.35], m: hairMatLight },
    // tengah-atas dari belahan (dasar)
    { p: [0.02, 0.47, 0.1], s: [0.8, 0.28, 0.4], r: [0, 0, 0.12], m: hairMat },
    // kanan-atas, lebih pendek (gelap)
    { p: [0.28, 0.42, 0.12], s: [0.66, 0.28, 0.38], r: [0, 0.1, -0.3], m: hairMatDark },
    // sisi kanan melengkung turun (dasar)
    { p: [0.44, 0.24, 0.1], s: [0.42, 0.3, 0.34], r: [0, 0.25, -0.75], m: hairMat },
    // poni depan kiri-pusat, menempel dahi (gelap)
    { p: [-0.16, 0.3, 0.38], s: [0.55, 0.24, 0.26], r: [0.25, 0, 0.45], m: hairMatDark },
    // poni depan kanan-pusat (terang)
    { p: [0.14, 0.33, 0.38], s: [0.5, 0.23, 0.25], r: [0.25, 0, -0.2], m: hairMatLight },
    // belakang-atas, menutup mahkota belakang (gelap)
    { p: [-0.05, 0.44, -0.18], s: [0.85, 0.3, 0.4], r: [0, 0, 0.2], m: hairMatDark },
    // kiri-tengah di bawah sapuan utama (dasar)
    { p: [-0.4, 0.36, 0.02], s: [0.6, 0.27, 0.36], r: [0, -0.2, 0.55], m: hairMat },
    // helai tipis penutup belahan di kanan-atas (terang)
    { p: [0.3, 0.48, 0.02], s: [0.55, 0.22, 0.34], r: [0, 0.15, -0.5], m: hairMatLight },
  ];
  strands.forEach((st) => {
    const mesh = new THREE.Mesh(strandGeo, st.m);
    mesh.position.set(...st.p);
    mesh.scale.set(...st.s);
    mesh.rotation.set(...st.r);
    mesh.castShadow = true;
    hairGroup.add(mesh);
  });

  // Ujung lancip sapuan kiri (kerucut meruncing, agak pipih)
  const leftTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 16), hairMatLight);
  leftTip.scale.set(1, 1, 0.75);
  leftTip.position.set(-0.56, 0.31, 0.14);
  leftTip.rotation.z = 1.3;
  leftTip.rotation.y = -0.2;
  leftTip.castShadow = true;
  hairGroup.add(leftTip);

  // Jambul kecil (cowlick) di puncak — kerucut tipis melengkung ke atas-belakang
  const cowlick = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 10), hairMat);
  cowlick.position.set(0.1, 0.62, -0.04);
  cowlick.rotation.z = -0.5;
  cowlick.rotation.x = -0.35;
  cowlick.castShadow = true;
  hairGroup.add(cowlick);
  const cowlick2 = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 10), hairMatDark);
  cowlick2.position.set(0.17, 0.72, -0.1);
  cowlick2.rotation.z = -0.95;
  cowlick2.rotation.x = -0.5;
  hairGroup.add(cowlick2);

  // Helai poni tengah kecil yang turun di dahi
  const centerBang = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 12), hairMat);
  centerBang.position.set(0.0, 0.27, 0.44);
  centerBang.rotation.x = 2.75;
  centerBang.rotation.z = -0.3;
  hairGroup.add(centerBang);

  // Potongan rambut samping di depan telinga
  [-1, 1].forEach((s) => {
    const sidePiece = new THREE.Mesh(strandGeo, s < 0 ? hairMatDark : hairMat);
    sidePiece.position.set(s * 0.5, 0.02, 0.1);
    sidePiece.scale.set(0.16, 0.44, 0.22);
    sidePiece.rotation.z = s * -0.1;
    sidePiece.castShadow = true;
    hairGroup.add(sidePiece);
  });

  headGroup.add(hairGroup);
  characterGroup.add(headGroup);

  return { group: characterGroup, leftArmPivot, rightArmPivot, headGroup };
};

// ---- pose (his animate() loop, as a pure function of time) ----

export const poseStylized = (ch: StylizedChar, t: number): void => {
  // Animasi lambai tangan kiri yang natural
  ch.leftArmPivot.rotation.z = Math.sin(t * 4.2) * 0.14;
  // Gerakan bernapas halus pada tubuh & kepala
  ch.group.position.y = Math.sin(t * 2.0) * 0.015;
  ch.headGroup.rotation.z = Math.sin(t * 1.5) * 0.03;
  ch.headGroup.rotation.y = Math.sin(t * 1.1) * 0.04;
};
