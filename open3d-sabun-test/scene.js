import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

const TOTAL = 56.9;
const FPS = 30;
const SEG = { B: 15.16, C: 34.70, D: 46.57 };
const SET_OFFSET = { A: 0, B: 120, C: 240, D: 360 };

const TOFF = (() => {
  try {
    const p = new URLSearchParams(location.search);
    const v = parseFloat(p.get('toff'));
    return Number.isFinite(v) ? v : 0;
  } catch (e) {
    return 0;
  }
})();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const samp = (arr, t) => {
  if (!arr || arr.length === 0) return 0;
  const f = clamp(t, 0, TOTAL) * FPS;
  const i0 = Math.floor(f);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  return lerp(arr[i0], arr[i1], f - i0);
};
const fmtID = (n, dec = 0) => {
  const neg = n < 0 ? '-' : '';
  const abs = Math.abs(n).toFixed(dec);
  const parts = abs.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return neg + (parts.length > 1 ? parts[0] + ',' + parts[1] : parts[0]);
};

function makeMat(color, rough = 0.72, metal = 0.06, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    ...extra
  });
}

function makeFigure(warnaKulit, warnaBaju, warnaCelana) {
  const g = new THREE.Group();
  const matSkin = makeMat(warnaKulit, 0.65, 0.02);
  const matShirt = makeMat(warnaBaju, 0.78, 0.04);
  const matPants = makeMat(warnaCelana, 0.82, 0.04);
  const matShoe = makeMat(0x23262e, 0.7, 0.1);

  const legGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12);
  const legL = new THREE.Mesh(legGeo, matPants);
  legL.position.set(-0.095, 0.43, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, matPants);
  legR.position.set(0.095, 0.43, 0);
  legR.castShadow = true;
  g.add(legL, legR);

  const shoeGeo = new THREE.BoxGeometry(0.11, 0.06, 0.21);
  const shoeL = new THREE.Mesh(shoeGeo, matShoe);
  shoeL.position.set(-0.095, 0.03, 0.035);
  const shoeR = new THREE.Mesh(shoeGeo, matShoe);
  shoeR.position.set(0.095, 0.03, 0.035);
  g.add(shoeL, shoeR);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 8, 16), matShirt);
  torso.scale.set(1.06, 1.0, 0.74);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  g.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10), matSkin);
  neck.position.set(0, 1.42, 0);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), matSkin);
  head.position.set(0, 1.56, 0);
  head.castShadow = true;
  g.add(head);

  const armGeo = new THREE.CylinderGeometry(0.048, 0.04, 0.56, 10);
  const armL = new THREE.Group();
  armL.position.set(-0.215, 1.33, 0);
  const armLMesh = new THREE.Mesh(armGeo, matShirt);
  armLMesh.position.set(0, -0.25, 0);
  armLMesh.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), matSkin);
  handL.position.set(0, -0.54, 0);
  armL.add(armLMesh, handL);

  const armR = new THREE.Group();
  armR.position.set(0.215, 1.33, 0);
  const armRMesh = new THREE.Mesh(armGeo, matShirt);
  armRMesh.position.set(0, -0.25, 0);
  armRMesh.castShadow = true;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), matSkin);
  handR.position.set(0, -0.54, 0);
  armR.add(armRMesh, handR);

  g.add(armL, armR);
  g.userData = { head, armL, armR, legL, legR };
  return g;
}

function makeHero() {
  const g = makeFigure(0xe8b08a, 0x0e7c86, 0x2b3245);
  const head = g.userData.head;

  const matAmber = new THREE.MeshStandardMaterial({
    color: 0xf4a928,
    emissive: 0x995808,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.05
  });
  const matIrisDark = makeMat(0x4a2505, 0.3, 0.05);
  const matPupil = new THREE.MeshBasicMaterial({ color: 0x08080a });
  const matSpec = new THREE.MeshBasicMaterial({ color: 0xffffff });

  [-0.052, 0.052].forEach((ex) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.015, 0.088);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 18), matAmber);
    eyeGroup.add(ball);

    const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 20), matIrisDark);
    iris.rotation.x = Math.PI / 2;
    iris.position.set(0, 0, 0.047);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 18), matPupil);
    pupil.rotation.x = Math.PI / 2;
    pupil.position.set(0, 0, 0.05);
    eyeGroup.add(pupil);

    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 10), matSpec);
    hi.position.set(0.013, 0.014, 0.055);
    eyeGroup.add(hi);

    head.add(eyeGroup);
  });

  return g;
}

function irisTexture() {
  const r = rng(104729);
  return canvasTex(512, 512, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = w * 0.48;
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.18, cx, cy, rad);
    grad.addColorStop(0.0, '#ffd452');
    grad.addColorStop(0.45, '#e89b1e');
    grad.addColorStop(0.82, '#a85b08');
    grad.addColorStop(1.0, '#3d1c02');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2 + (r() - 0.5) * 0.03;
      const r0 = rad * (0.24 + r() * 0.12);
      const r1 = rad * (0.76 + r() * 0.2);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(65, 28, 3, 0.42)' : 'rgba(255, 224, 115, 0.35)';
      ctx.lineWidth = 1.5 + r() * 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    ctx.strokeStyle = '#291101';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, rad - 7, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function makeGiantEye(r) {
  const g = new THREE.Group();
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 28),
    makeMat(0xf7f8fa, 0.25, 0.04)
  );
  sclera.castShadow = true;
  g.add(sclera);

  const irisTex = irisTexture();
  const irisHolder = new THREE.Group();
  const irisDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.56, r * 0.56, r * 0.12, 32),
    new THREE.MeshStandardMaterial({
      map: irisTex,
      emissive: 0x804605,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.05
    })
  );
  irisDisc.rotation.x = Math.PI / 2;
  irisDisc.position.set(0, 0, r * 0.97);
  irisHolder.add(irisDisc);

  const pupil = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.25, r * 0.25, r * 0.14, 28),
    new THREE.MeshBasicMaterial({ color: 0x07080a })
  );
  pupil.rotation.x = Math.PI / 2;
  pupil.position.set(0, 0, r * 1.0);
  irisHolder.add(pupil);

  const hi1 = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.05, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  hi1.position.set(r * 0.16, r * 0.3, r * 1.03);
  irisHolder.add(hi1);

  const hi2 = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.042, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  hi2.position.set(-r * 0.14, -r * 0.15, r * 1.03);
  irisHolder.add(hi2);

  g.add(irisHolder);
  g.userData = { iris: irisHolder };
  return g;
}

function makeTree(scale = 1, seed = 11) {
  const r = rng(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.8 * scale, 10),
    makeMat(0x7a4e2b, 0.88, 0.02)
  );
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = [0x3b8c2a, 0x4ca336, 0x2f7521, 0x5ab541];
  const count = 4;
  const offsets = [
    [0, 2.35, 0, 0.95],
    [-0.55, 2.0, 0.35, 0.72],
    [0.58, 2.05, -0.25, 0.75],
    [0.08, 2.1, -0.52, 0.68]
  ];
  for (let i = 0; i < count; i++) {
    const [ox, oy, oz, rad] = offsets[i];
    const c = new THREE.Mesh(
      new THREE.SphereGeometry(rad * scale, 14, 12),
      makeMat(greens[Math.floor(r() * greens.length)], 0.82, 0.02)
    );
    c.position.set(ox * scale, oy * scale, oz * scale);
    c.castShadow = true;
    g.add(c);
  }
  return g;
}

function makeRabbit() {
  const g = new THREE.Group();
  const matFur = makeMat(0xf7f5f0, 0.75, 0.02);
  const matInner = makeMat(0xf2b6b6, 0.7, 0.02);
  const matEye = new THREE.MeshBasicMaterial({ color: 0x161418 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), matFur);
  body.scale.set(0.95, 0.9, 1.35);
  body.position.set(0, 0.095, 0);
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), matFur);
  head.position.set(0, 0.175, 0.075);
  head.castShadow = true;
  g.add(head);

  [-0.026, 0.026].forEach((ex, idx) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.095, 6, 10), matFur);
    ear.position.set(ex, 0.265, 0.06);
    ear.rotation.z = idx === 0 ? 0.12 : -0.12;
    ear.rotation.x = -0.1;
    g.add(ear);

    const earIn = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.07, 4, 8), matInner);
    earIn.position.set(ex, 0.265, 0.068);
    earIn.rotation.z = ear.rotation.z;
    earIn.rotation.x = ear.rotation.x;
    g.add(earIn);
  });

  [-0.042, 0.042].forEach((eyex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), matEye);
    eye.position.set(eyex, 0.185, 0.118);
    g.add(eye);
  });

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matFur);
  tail.position.set(0, 0.105, -0.115);
  g.add(tail);

  return g;
}

function makeBlockE(height, depth, color = 0x111318) {
  const g = new THREE.Group();
  const mat = makeMat(color, 0.55, 0.05);
  const w = height * 0.82;
  const t = height * 0.2;

  const spine = new THREE.Mesh(new THREE.BoxGeometry(t, height, depth), mat);
  spine.position.set(-w * 0.5 + t * 0.5, 0, 0);
  g.add(spine);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w - t, t, depth), mat);
  topBar.position.set(t * 0.5, height * 0.5 - t * 0.5, 0);
  g.add(topBar);

  const midBar = new THREE.Mesh(new THREE.BoxGeometry((w - t) * 0.78, t, depth), mat);
  midBar.position.set(t * 0.5 - (w - t) * 0.11, 0, 0);
  g.add(midBar);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(w - t, t, depth), mat);
  botBar.position.set(t * 0.5, -height * 0.5 + t * 0.5, 0);
  g.add(botBar);

  return g;
}

function grassTexture() {
  const r = rng(33421);
  const tex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4f9e38';
    ctx.fillRect(0, 0, w, h);
    const shades = ['#448c2f', '#5cb043', '#3e802b', '#68bd4d'];
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      const x = r() * w;
      const y = r() * h;
      ctx.fillRect(x, y, 3 + r() * 4, 5 + r() * 7);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 8);
  return tex;
}

function tileTexture() {
  const tex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dfe9f2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c4d2df';
    ctx.lineWidth = 4;
    const step = 128;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  return tex;
}

function backdropTexture() {
  const r = rng(77819);
  return canvasTex(1024, 512, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#78bde8');
    sky.addColorStop(1, '#cbe8fa');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    ctx.fillStyle = '#9ec4d9';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.58);
    ctx.lineTo(w * 0.22, h * 0.42);
    ctx.lineTo(w * 0.48, h * 0.54);
    ctx.lineTo(w * 0.76, h * 0.39);
    ctx.lineTo(w, h * 0.56);
    ctx.lineTo(w, h * 0.58);
    ctx.closePath();
    ctx.fill();

    const field = ctx.createLinearGradient(0, h * 0.56, 0, h);
    field.addColorStop(0, '#6bb84f');
    field.addColorStop(1, '#479430');
    ctx.fillStyle = field;
    ctx.fillRect(0, h * 0.56, w, h * 0.44);

    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(60, 130, 40, 0.25)' : 'rgba(135, 210, 100, 0.22)';
      ctx.fillRect(r() * w, h * 0.57 + r() * h * 0.41, 6, 3);
    }

    const rx = w * 0.54;
    const ry = h * 0.79;
    ctx.fillStyle = 'rgba(20, 55, 18, 0.35)';
    ctx.beginPath();
    ctx.ellipse(rx, ry + 11, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx + 9, ry - 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rx + 8, ry - 16, 2.2, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rx + 11, ry - 16, 2.2, 7, 0.15, 0, Math.PI * 2);
    ctx.fill();
  });
}

function precomputePhysics() {
  const nFrames = Math.ceil(TOTAL * FPS) + 1;
  const RAB_Y = new Float32Array(nFrames);
  const RAB_X = new Float32Array(nFrames);

  const g = 9.81;
  const dt = 1 / 240;
  const hopH = 0.35;
  const airDur = 0.55;
  const pauseDur = 0.55;
  const period = airDur + pauseDur;
  const vy0 = Math.sqrt(2 * g * hopH);

  let y = 0;
  let vy = 0;
  let inAir = false;
  let prevCycle = -1;

  const subSteps = Math.round(TOTAL / dt);
  let nextSampleFrame = 0;

  for (let s = 0; s <= subSteps; s++) {
    const t = s * dt;
    const cycle = Math.floor(t / period);
    const phase = t - cycle * period;

    if (cycle !== prevCycle && t <= SEG.B) {
      y = 0;
      vy = vy0;
      inAir = true;
      prevCycle = cycle;
    }

    if (inAir) {
      vy -= g * dt;
      y += vy * dt;
      if (y <= 0 && vy < 0) {
        y = 0;
        vy = 0;
        inAir = false;
      }
    } else if (phase >= airDur) {
      y = 0;
      vy = 0;
    }

    const sampleT = nextSampleFrame / FPS;
    if (nextSampleFrame < nFrames && t >= sampleT) {
      RAB_Y[nextSampleFrame] = y;
      RAB_X[nextSampleFrame] = 0.5 + Math.sin(sampleT * 1.9) * 0.08;
      nextSampleFrame++;
    }
  }

  while (nextSampleFrame < nFrames) {
    RAB_Y[nextSampleFrame] = 0;
    RAB_X[nextSampleFrame] = 0.5;
    nextSampleFrame++;
  }

  const REPORT = {
    rabbit: { hopH: 0.35, period: 1.1 }
  };
  if (typeof window !== 'undefined') {
    window.__physicsReport = Object.assign(window.__physicsReport || {}, REPORT);
  }
  return { RAB_Y, RAB_X, REPORT };
}

function buildSetA(gA) {
  const r = rng(9001);
  const stateA = { clouds: [] };

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 26),
    new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.9, metalness: 0.0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -4);
  ground.receiveShadow = true;
  gA.add(ground);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 17.5),
    makeMat(0xd9c298, 0.92, 0.0)
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, -4.5);
  path.receiveShadow = true;
  gA.add(path);

  const giantEye = makeGiantEye(0.55);
  giantEye.position.set(0, 1.5, 0.9);
  gA.add(giantEye);
  stateA.giantEye = giantEye;

  const hero = makeHero();
  hero.position.set(1.7, 0, 2.9);
  hero.rotation.y = Math.PI + 0.13;
  gA.add(hero);
  stateA.hero = hero;

  const rabbit = makeRabbit();
  rabbit.position.set(0.5, 0, -6);
  rabbit.rotation.y = -0.35;
  gA.add(rabbit);
  stateA.rabbit = rabbit;

  const tower = new THREE.Group();
  tower.position.set(0, 0, -13);
  const matWood = makeMat(0x8a5a33, 0.85, 0.03);
  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10);
  [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, matWood);
    post.position.set(px, 1.55, pz);
    post.castShadow = true;
    tower.add(post);
  });

  const platform = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 2.1), matWood);
  platform.position.set(0, 3.0, 0);
  platform.castShadow = true;
  tower.add(platform);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.65, 0.75, 4),
    makeMat(0x6e4322, 0.85, 0.04)
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 5.1, 0);
  tower.add(roof);

  [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([px, pz]) => {
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 8), matWood);
    up.position.set(px, 3.95, pz);
    tower.add(up);
  });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 0.1),
    makeMat(0xfcfdfe, 0.45, 0.02)
  );
  board.position.set(0, 3.9, 0.72);
  tower.add(board);

  const eBig = makeBlockE(1.1, 0.08, 0x101216);
  eBig.position.set(0, 4.12, 0.79);
  tower.add(eBig);

  const eMed = makeBlockE(0.55, 0.07, 0x101216);
  eMed.position.set(-0.34, 3.35, 0.79);
  tower.add(eMed);

  const eSmall = makeBlockE(0.28, 0.06, 0x101216);
  eSmall.position.set(0.38, 3.35, 0.79);
  tower.add(eSmall);

  gA.add(tower);

  [-6, 6].forEach((fx) => {
    for (let z = 4; z >= -12; z -= 2.0) {
      const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), matWood);
      fPost.position.set(fx, 0.475, z);
      fPost.castShadow = true;
      gA.add(fPost);
    }
    [0.35, 0.75].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 16.2), matWood);
      rail.position.set(fx, ry, -4);
      gA.add(rail);
    });
  });

  const treeCoords = [[-4.4, -8.5, 1.15, 21], [4.6, -5.2, 1.05, 34], [5.8, 3.6, 0.95, 47], [-3.2, -16, 1.35, 71], [3.6, -15.6, 1.25, 88]];
  treeCoords.forEach(([tx, tz, sc, sd]) => {
    const tr = makeTree(sc, sd);
    tr.position.set(tx, 0, tz);
    gA.add(tr);
  });

  [[-2.5, 0.6, Math.PI * 0.45], [2.7, -3.5, -Math.PI * 0.45]].forEach(([bx, bz, rotY]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.44), matWood);
    seat.position.y = 0.44;
    bench.add(seat);
    [-0.5, 0.5].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.4), matWood);
      leg.position.set(lx, 0.22, 0);
      bench.add(leg);
    });
    gA.add(bench);
  });

  const tent = new THREE.Group();
  tent.position.set(-4.5, 0, -2);
  tent.rotation.y = 0.32;
  const tentBody = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 1.55, 4),
    makeMat(0xff8c42, 0.78, 0.02)
  );
  tentBody.rotation.y = Math.PI / 4;
  tentBody.position.y = 0.775;
  tentBody.castShadow = true;
  tent.add(tentBody);
  gA.add(tent);

  const obs1 = makeFigure(0xd99e77, 0xf2c14e, 0x384359);
  obs1.position.set(-1.65, 0, 1.7);
  obs1.rotation.y = Math.PI - 0.14;
  obs1.userData.armR.rotation.x = -2.35;
  obs1.userData.armR.rotation.z = -0.35;
  gA.add(obs1);

  const obs2 = makeFigure(0xc6865c, 0x5c7cfa, 0x2c3342);
  obs2.position.set(1.85, 0, 2.0);
  obs2.rotation.y = Math.PI + 0.18;
  gA.add(obs2);

  const flowerGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 40);
  const dummy = new THREE.Object3D();
  const fColors = [0xffe047, 0xff6b6b, 0xffffff, 0xff9f43, 0x70a1ff];
  const col = new THREE.Color();
  for (let i = 0; i < 40; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const fx = side * (1.4 + r() * 4.2);
    const fz = 3.5 - r() * 14.5;
    dummy.position.set(fx, 0.055, fz);
    const sc = 0.75 + r() * 0.6;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    col.setHex(fColors[i % fColors.length]);
    flowers.setColorAt(i, col);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  gA.add(flowers);

  const matCloud = makeMat(0xffffff, 0.95, 0.0);
  const cloudPos = [
    [-7.5, 7.2, -14],
    [-1.8, 8.1, -17],
    [4.8, 7.5, -15],
    [9.2, 6.9, -12]
  ];
  cloudPos.forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    [[0, 0, 0, 0.95], [-0.75, -0.12, 0.1, 0.7], [0.78, -0.1, -0.08, 0.74], [0.15, 0.35, 0.1, 0.68]].forEach(
      ([bx, by, bz, br]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), matCloud);
        puff.position.set(bx, by, bz);
        cg.add(puff);
      }
    );
    gA.add(cg);
    stateA.clouds.push({ group: cg, baseX: cx, speed: 0.12 + idx * 0.03 });
  });

  return stateA;
}

function buildSetB(gB) {
  const stateB = {};

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 9),
    new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.55, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0);
  floor.receiveShadow = true;
  gB.add(floor);

  const matWall = makeMat(0xeef4f9, 0.82, 0.03);
  const matTrim = makeMat(0xcbd8e4, 0.65, 0.08);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 9), matWall);
  leftWall.position.set(-5.58, 1.6, 0);
  gB.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 9), matWall);
  rightWall.position.set(5.58, 1.6, 0);
  gB.add(rightWall);

  const backTop = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.75, 0.16), matWall);
  backTop.position.set(0, 2.825, -4.5);
  gB.add(backTop);

  const backBot = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.55, 0.16), matWall);
  backBot.position.set(0, 0.275, -4.5);
  gB.add(backBot);

  const backLeft = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.9, 0.16), matWall);
  backLeft.position.set(-3.925, 1.5, -4.5);
  gB.add(backLeft);

  const backRight = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.9, 0.16), matWall);
  backRight.position.set(3.925, 1.5, -4.5);
  gB.add(backRight);

  const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.1, 0.22), matTrim);
  winFrameTop.position.set(0, 2.45, -4.5);
  const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.12, 0.26), matTrim);
  winFrameBot.position.set(0, 0.55, -4.5);
  const winFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.22), matTrim);
  winFrameL.position.set(-2.23, 1.5, -4.5);
  const winFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.22), matTrim);
  winFrameR.position.set(2.23, 1.5, -4.5);
  gB.add(winFrameTop, winFrameBot, winFrameL, winFrameR);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.9),
    new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      transparent: true,
      opacity: 0.15,
      roughness: 0.1,
      metalness: 0.1
    })
  );
  glass.position.set(0, 1.5, -4.48);
  gB.add(glass);

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 3.4),
    new THREE.MeshBasicMaterial({ map: backdropTexture() })
  );
  backdrop.position.set(0, 1.55, -5.4);
  gB.add(backdrop);

  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(3.8, 0, -3.2);
  scopeGroup.rotation.y = 0.62;
  const matTripod = makeMat(0x2f3742, 0.45, 0.6);
  [0, 2.094, 4.188].forEach((ang) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.25, 8), matTripod);
    leg.position.set(Math.sin(ang) * 0.24, 0.58, Math.cos(ang) * 0.24);
    leg.rotation.z = -Math.sin(ang) * 0.34;
    leg.rotation.x = Math.cos(ang) * 0.34;
    scopeGroup.add(leg);
  });
  const scopeTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.06, 0.95, 16),
    makeMat(0xf4f7fa, 0.35, 0.3)
  );
  scopeTube.rotation.x = Math.PI / 2 - 0.08;
  scopeTube.position.set(0, 1.24, -0.05);
  scopeGroup.add(scopeTube);
  gB.add(scopeGroup);

  const table = new THREE.Group();
  table.position.set(0.5, 0, -0.5);
  const matTop = makeMat(0xf8fbfd, 0.4, 0.08);
  const matLeg = makeMat(0x526173, 0.5, 0.45);
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 1.0), matTop);
  tTop.position.y = 0.72;
  tTop.castShadow = true;
  tTop.receiveShadow = true;
  table.add(tTop);
  [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 10), matLeg);
    leg.position.set(lx, 0.36, lz);
    table.add(leg);
  });
  gB.add(table);

  const standBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.06, 20),
    makeMat(0x364152, 0.4, 0.5)
  );
  standBase.position.set(0.8, 0.785, -0.5);
  const standStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 0.26, 16),
    makeMat(0x4b586e, 0.4, 0.5)
  );
  standStem.position.set(0.8, 0.92, -0.5);
  gB.add(standBase, standStem);

  const giantEyeB = makeGiantEye(0.45);
  giantEyeB.position.set(0.8, 1.15, -0.5);
  giantEyeB.rotation.y = Math.PI;
  gB.add(giantEyeB);
  stateB.giantEye = giantEyeB;

  const panelGroup = new THREE.Group();
  panelGroup.position.set(-3.4, 0, -3.6);

  const makePanelFrame = (px, colorBack) => {
    const pg = new THREE.Group();
    pg.position.set(px, 1.35, 0);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.18, 0.08),
      makeMat(0x283240, 0.5, 0.3)
    );
    pg.add(frame);
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.08, 0.09),
      makeMat(colorBack, 0.75, 0.05)
    );
    pg.add(face);
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), matLeg);
    postL.position.set(-0.42, -0.92, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), matLeg);
    postR.position.set(0.42, -0.92, 0);
    pg.add(postL, postR);
    return pg;
  };

  const eaglePanel = makePanelFrame(-0.68, 0x161d26);
  const retinaMat = new THREE.MeshStandardMaterial({
    color: 0xffb838,
    emissive: 0xe89417,
    emissiveIntensity: 1.25,
    roughness: 0.25,
    metalness: 0.05
  });
  stateB.retinaMat = retinaMat;
  const dotGeoE = new THREE.SphereGeometry(0.019, 10, 8);
  const eagleDots = new THREE.InstancedMesh(dotGeoE, retinaMat, 18 * 18);
  const dObj = new THREE.Object3D();
  let idxE = 0;
  for (let iy = 0; iy < 18; iy++) {
    for (let ix = 0; ix < 18; ix++) {
      dObj.position.set(-0.46 + (ix / 17) * 0.92, -0.46 + (iy / 17) * 0.92, 0.055);
      dObj.updateMatrix();
      eagleDots.setMatrixAt(idxE++, dObj.matrix);
    }
  }
  eagleDots.instanceMatrix.needsUpdate = true;
  eaglePanel.add(eagleDots);
  panelGroup.add(eaglePanel);

  const humanPanel = makePanelFrame(0.68, 0x1d2530);
  const humanDotMat = new THREE.MeshStandardMaterial({
    color: 0x7d8a99,
    emissive: 0x3b4654,
    emissiveIntensity: 0.45,
    roughness: 0.5
  });
  const dotGeoH = new THREE.SphereGeometry(0.022, 10, 8);
  const humanDots = new THREE.InstancedMesh(dotGeoH, humanDotMat, 8 * 8);
  let idxH = 0;
  for (let iy = 0; iy < 8; iy++) {
    for (let ix = 0; ix < 8; ix++) {
      dObj.position.set(-0.42 + (ix / 7) * 0.84, -0.42 + (iy / 7) * 0.84, 0.055);
      dObj.updateMatrix();
      humanDots.setMatrixAt(idxH++, dObj.matrix);
    }
  }
  humanDots.instanceMatrix.needsUpdate = true;
  humanPanel.add(humanDots);
  panelGroup.add(humanPanel);
  gB.add(panelGroup);

  const chartGroup = new THREE.Group();
  chartGroup.position.set(-5.45, 1.5, -1.0);
  chartGroup.rotation.y = Math.PI / 2;
  const chartBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.9, 0.06),
    makeMat(0xffffff, 0.4, 0.02)
  );
  chartGroup.add(chartBoard);

  const cE1 = makeBlockE(0.5, 0.04, 0x111318);
  cE1.position.set(0, 0.55, 0.04);
  const cE2 = makeBlockE(0.3, 0.04, 0x111318);
  cE2.position.set(0, -0.02, 0.04);
  const cE3 = makeBlockE(0.17, 0.04, 0x111318);
  cE3.position.set(0, -0.48, 0.04);
  chartGroup.add(cE1, cE2, cE3);
  gB.add(chartGroup);

  const sideTable = new THREE.Group();
  sideTable.position.set(2.2, 0, 0.9);
  const stTop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.75), matTop);
  stTop.position.y = 0.755;
  sideTable.add(stTop);
  const stPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.75, 12), matLeg);
  stPole.position.y = 0.375;
  sideTable.add(stPole);
  const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), matLeg);
  stBase.position.y = 0.02;
  sideTable.add(stBase);
  gB.add(sideTable);

  const miniRabbit = makeRabbit();
  miniRabbit.scale.setScalar(0.85);
  miniRabbit.position.set(2.2, 0.78, 0.9);
  miniRabbit.rotation.y = -0.8;
  gB.add(miniRabbit);

  const makeFoveaCone = (fromVec, toVec, rad) => {
    const dir = new THREE.Vector3().subVectors(toVec, fromVec);
    const len = dir.length();
    const geom = new THREE.ConeGeometry(rad, len, 28, 1, true);
    geom.translate(0, -len * 0.5, 0);
    geom.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffbe3b,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(fromVec);
    mesh.lookAt(toVec);
    gB.add(mesh);
    return mesh;
  };

  const eyeCenterB = new THREE.Vector3(0.8, 1.15, -0.5);
  stateB.coneF = makeFoveaCone(eyeCenterB, new THREE.Vector3(0.8, 1.15, -4.45), 0.42);
  stateB.coneS = makeFoveaCone(eyeCenterB, new THREE.Vector3(2.2, 0.88, 0.9), 0.34);

  const heroB = makeHero();
  heroB.position.set(2.4, 0, 0.9);
  heroB.rotation.y = -Math.PI * 0.62;
  heroB.userData.armR.rotation.x = -1.25;
  heroB.userData.armR.rotation.z = -0.25;
  gB.add(heroB);
  stateB.hero = heroB;

  [[-0.35, -1.25], [1.45, -1.3]].forEach(([sx, sz]) => {
    const stool = new THREE.Group();
    stool.position.set(sx, 0, sz);
    const seat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.06, 16),
      makeMat(0x2e3b4e, 0.6, 0.1)
    );
    seat.position.y = 0.52;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.5, 10), matLeg);
    stem.position.y = 0.25;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), matLeg);
    foot.position.y = 0.015;
    stool.add(seat, stem, foot);
    gB.add(stool);
  });

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.6), matTrim);
  shelf.position.set(5.38, 1.65, -1.8);
  gB.add(shelf);
  const bottleCols = [0x3b82f6, 0x10b981, 0xf59e0b, 0xef4444, 0x8b5cf6, 0x06b6d4];
  bottleCols.forEach((bc, bi) => {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.042, 0.19, 10),
      makeMat(bc, 0.25, 0.1)
    );
    b.position.set(5.38, 1.765, -2.42 + bi * 0.24);
    gB.add(b);
  });

  const desk2 = new THREE.Group();
  desk2.position.set(4.5, 0, 1.2);
  const d2Top = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 1.6), matTop);
  d2Top.position.y = 0.72;
  desk2.add(d2Top);
  [[-0.35, -0.7], [0.35, -0.7], [-0.35, 0.7], [0.35, 0.7]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), matLeg);
    l.position.set(lx, 0.36, lz);
    desk2.add(l);
  });
  gB.add(desk2);

  const scopeMicro = new THREE.Group();
  scopeMicro.position.set(4.45, 0.75, 0.9);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.22), makeMat(0x28303d, 0.4, 0.5));
  mBase.position.y = 0.02;
  const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.05), makeMat(0xf0f4f8, 0.35, 0.2));
  mArm.position.set(0, 0.14, -0.06);
  const mTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.2, 10), makeMat(0x1f2733, 0.3, 0.6));
  mTube.position.set(0, 0.22, 0.01);
  mTube.rotation.x = 0.35;
  scopeMicro.add(mBase, mArm, mTube);
  gB.add(scopeMicro);

  const lamp = new THREE.Group();
  lamp.position.set(4.55, 0.75, 1.65);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 12), matLeg);
  lBase.position.y = 0.015;
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 8), matLeg);
  lStem.position.y = 0.2;
  const lShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.14, 14),
    makeMat(0x0e7c86, 0.4, 0.2)
  );
  lShade.position.set(-0.06, 0.38, 0);
  lShade.rotation.z = 0.55;
  lamp.add(lBase, lStem, lShade);
  gB.add(lamp);

  const potGroup = new THREE.Group();
  potGroup.position.set(-4.7, 0, 3.2);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.36, 14),
    makeMat(0xc46d45, 0.8, 0.02)
  );
  pot.position.y = 0.18;
  const plant = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    makeMat(0x3f8f38, 0.78, 0.02)
  );
  plant.scale.set(0.9, 1.25, 0.9);
  plant.position.y = 0.58;
  potGroup.add(pot, plant);
  gB.add(potGroup);

  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.45, 0.9),
    makeMat(0xb8c7d6, 0.5, 0.35)
  );
  cabinet.position.set(-5.05, 0.725, 1.7);
  gB.add(cabinet);

  const clock = new THREE.Group();
  clock.position.set(3.4, 2.35, -4.4);
  const cRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24),
    makeMat(0x283240, 0.4, 0.4)
  );
  cRim.rotation.x = Math.PI / 2;
  const cFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 0.055, 24),
    makeMat(0xffffff, 0.4, 0.0)
  );
  cFace.rotation.x = Math.PI / 2;
  const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.02), makeMat(0x111318));
  hHand.position.set(0.03, 0.03, 0.032);
  hHand.rotation.z = -0.7;
  const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.15, 0.02), makeMat(0x111318));
  mHand.position.set(-0.02, 0.06, 0.034);
  mHand.rotation.z = 0.35;
  clock.add(cRim, cFace, hHand, mHand);
  gB.add(clock);

  const boardB = new THREE.Group();
  boardB.position.set(5.46, 1.55, 0.2);
  boardB.rotation.y = -Math.PI / 2;
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.05), makeMat(0x8a5a33, 0.7));
  const bSurface = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 0.06), makeMat(0x23593a, 0.85));
  boardB.add(bFrame, bSurface);
  gB.add(boardB);

  const posterCols = [0x3b82f6, 0xf59e0b, 0x10b981];
  posterCols.forEach((pc, pi) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(-5.47, 1.65, -3.15 + pi * 0.72);
    pGroup.rotation.y = Math.PI / 2;
    const pBorder = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.02), makeMat(0x2d3748, 0.6));
    const pInner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.026), makeMat(pc, 0.65));
    pGroup.add(pBorder, pInner);
    gB.add(pGroup);
  });

  const bin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.34, 14),
    makeMat(0x64748b, 0.55, 0.3)
  );
  bin.position.set(3.8, 0.17, 2.2);
  gB.add(bin);

  return stateB;
}

function asphaltTexture() {
  const r = rng(51203);
  const tex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4a4a52';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
    ctx.fillStyle = '#f2f4f8';
    const dashW = 14;
    const dashH = 110;
    for (let y = 24; y < h; y += 256) {
      ctx.fillRect(w * 0.5 - dashW * 0.5, y, dashW, dashH);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function facadeTexture(baseHex, winHex, cols, rows, stripeOrange = false) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    if (stripeOrange) {
      ctx.fillStyle = 'rgba(130, 50, 20, 0.14)';
      for (let y = 0; y < h; y += 24) {
        ctx.fillRect(0, y, w, 4);
      }
    }
    const padX = w / (cols + 1);
    const padY = h / (rows + 1.2);
    const ww = padX * 0.52;
    const wh = padY * 0.56;
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const wx = padX * (cx + 1) - ww * 0.5;
        const wy = padY * (ry + 0.85) - wh * 0.5;
        ctx.fillStyle = '#d9dfe6';
        ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        ctx.fillStyle = winHex;
        ctx.fillRect(wx, wy, ww, wh);
      }
    }
  });
}

function awningTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const stripes = 8;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f47a2a' : '#fff9f2';
      ctx.fillRect(i * sw, 0, sw + 1, h);
    }
  });
}

function signArrowTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.fillStyle = '#1b6ec2';
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 18, cy - 10, 36, 68);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 68);
    ctx.lineTo(cx + 46, cy - 8);
    ctx.lineTo(cx - 46, cy - 8);
    ctx.closePath();
    ctx.fill();
  });
}

function chatBubbleTexture() {
  return canvasTex(256, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const x = 18;
    const y = 14;
    const bw = w - 36;
    const bh = h - 54;
    const rad = 28;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + bw - rad, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + rad);
    ctx.lineTo(x + bw, y + bh - rad);
    ctx.quadraticCurveTo(x + bw, y + bh, x + bw - rad, y + bh);
    ctx.lineTo(x + bw * 0.42, y + bh);
    ctx.lineTo(x + bw * 0.28, y + bh + 30);
    ctx.lineTo(x + bw * 0.30, y + bh);
    ctx.lineTo(x + rad, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1b74d1';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.fillStyle = '#1b74d1';
    [-42, 0, 42].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(w * 0.5 + dx, y + bh * 0.5, 13, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

function precomputeBalloonPhysics() {
  const nFrames = Math.ceil(TOTAL * FPS) + 1;
  const BAL_X = new Float32Array(nFrames);
  const BAL_Y = new Float32Array(nFrames);
  const BAL_Z = new Float32Array(nFrames);

  const startX = 6.2;
  const startY = 2.02;
  const startZ = 0.85;

  const tStart = 44.0;
  const tEnd = SEG.C;
  const dt = 1 / 240;
  const aBuoy = 1.2;
  const vTerm = 2.2;

  let y = startY;
  let vy = 0.4;

  const subSteps = Math.round(TOTAL / dt);
  let nextSampleFrame = 0;

  for (let s = 0; s <= subSteps; s++) {
    const t = s * dt;
    if (t >= tStart && t <= tEnd) {
      vy = Math.min(vTerm, vy + aBuoy * dt);
      y += vy * dt;
    }

    const sampleT = nextSampleFrame / FPS;
    if (nextSampleFrame < nFrames && t >= sampleT) {
      if (sampleT < tStart) {
        BAL_X[nextSampleFrame] = startX;
        BAL_Y[nextSampleFrame] = startY;
        BAL_Z[nextSampleFrame] = startZ;
      } else {
        const el = clamp(sampleT - tStart, 0, tEnd - tStart);
        const amp = 0.08 + el * 0.14;
        BAL_X[nextSampleFrame] = startX + Math.sin(el * 3.6) * amp;
        BAL_Y[nextSampleFrame] = y;
        BAL_Z[nextSampleFrame] = startZ + Math.cos(el * 2.9) * amp * 0.85;
      }
      nextSampleFrame++;
    }
  }

  while (nextSampleFrame < nFrames) {
    BAL_X[nextSampleFrame] = startX;
    BAL_Y[nextSampleFrame] = y;
    BAL_Z[nextSampleFrame] = startZ;
    nextSampleFrame++;
  }

  if (typeof window !== 'undefined') {
    window.__physicsReport = Object.assign(window.__physicsReport || {}, {
      balloon: { riseTerminal: 2.2 }
    });
  }
  return { BAL_X, BAL_Y, BAL_Z };
}

function buildSetC(gC) {
  const cState = {};

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 28),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.85, metalness: 0.05 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(6.25, 0, -5);
  road.receiveShadow = true;
  gC.add(road);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.14, 28),
    makeMat(0xcbbfa8, 0.88, 0.02)
  );
  sidewalk.position.set(0.25, 0.07, -5);
  sidewalk.receiveShadow = true;
  gC.add(sidewalk);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.16, 28),
    makeMat(0xe6dcc8, 0.8, 0.03)
  );
  curb.position.set(3.45, 0.08, -5);
  gC.add(curb);

  const groundBack = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 28),
    makeMat(0x889960, 0.92, 0.0)
  );
  groundBack.rotation.x = -Math.PI / 2;
  groundBack.position.set(3, -0.01, -5);
  gC.add(groundBack);

  const bSpecs = [
    { x: -0.5, z: -11.5, w: 4.8, h: 8.6, d: 4.2, tex: facadeTexture('#e8dcc6', '#263140', 4, 5, false) },
    { x: 4.9, z: -11.8, w: 4.6, h: 10.0, d: 4.4, tex: facadeTexture('#2c7a8c', '#73c6d9', 4, 6, false) },
    { x: 10.2, z: -11.4, w: 4.8, h: 7.4, d: 4.2, tex: facadeTexture('#c96b43', '#232833', 4, 4, true) }
  ];
  bSpecs.forEach((b) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshStandardMaterial({ map: b.tex, roughness: 0.72, metalness: 0.08 })
    );
    mesh.position.set(b.x, b.h * 0.5, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gC.add(mesh);
  });

  const shop = new THREE.Group();
  shop.position.set(6.5, 0, -1.0);
  const shopWall = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.8, 3.6),
    makeMat(0xf5ead6, 0.78, 0.03)
  );
  shopWall.position.set(1.5, 1.9, 0);
  shopWall.castShadow = true;
  shop.add(shopWall);

  const shopDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.2, 1.3),
    new THREE.MeshStandardMaterial({
      color: 0x99d9f2,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
      metalness: 0.2
    })
  );
  shopDoor.position.set(-0.21, 1.1, -0.35);
  shop.add(shopDoor);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.14, 3.4),
    new THREE.MeshStandardMaterial({ map: awningTexture(), roughness: 0.75 })
  );
  awning.position.set(-0.68, 2.48, 0);
  awning.rotation.z = 0.24;
  shop.add(awning);
  gC.add(shop);

  const signGroup = new THREE.Group();
  signGroup.position.set(1.2, 0.14, -14.0);
  const signPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.045, 2.6, 10),
    makeMat(0x9aa5b4, 0.45, 0.65)
  );
  signPole.position.y = 1.3;
  const signDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.04, 24),
    new THREE.MeshStandardMaterial({ map: signArrowTexture(), roughness: 0.45 })
  );
  signDisc.rotation.x = Math.PI / 2;
  signDisc.position.set(0, 2.42, 0);
  signGroup.add(signPole, signDisc);
  gC.add(signGroup);

  const heroC = makeHero();
  heroC.position.set(-4.0, 0.14, 1.5);
  heroC.rotation.y = Math.PI * 0.5;
  gC.add(heroC);
  cState.hero = heroC;

  const f1 = makeFigure(0xdba27e, 0xe05a47, 0x2f3b4e);
  f1.position.set(3.5, 0.14, -4.5);
  f1.rotation.y = -Math.PI * 0.42;
  f1.userData.armR.rotation.x = -1.05;
  f1.userData.armR.rotation.z = 0.22;
  gC.add(f1);
  cState.phoneFig = f1;

  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0, -0.52, 0.12);
  phoneGroup.rotation.x = 0.65;
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.16, 0.014),
    makeMat(0x1b2029, 0.35, 0.5)
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.076, 0.142),
    new THREE.MeshStandardMaterial({
      color: 0x8be0ff,
      emissive: 0x3ab8f5,
      emissiveIntensity: 1.3
    })
  );
  phoneScreen.position.z = 0.008;
  phoneGroup.add(phoneBody, phoneScreen);
  f1.userData.armR.add(phoneGroup);
  cState.phone = phoneGroup;

  const bubble = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.6),
    new THREE.MeshBasicMaterial({
      map: chatBubbleTexture(),
      transparent: true,
      side: THREE.DoubleSide
    })
  );
  bubble.position.set(3.5, 1.95, -4.5);
  bubble.rotation.y = -Math.PI * 0.35;
  bubble.scale.setScalar(0.001);
  gC.add(bubble);
  cState.bubble = bubble;

  const f2 = makeFigure(0xc68863, 0x3b82f6, 0x293241);
  f2.position.set(0.4, 0.14, -6.2);
  f2.rotation.y = 0.1;
  f2.userData.legL.rotation.x = 0.32;
  f2.userData.legR.rotation.x = -0.32;
  f2.userData.armL.rotation.x = -0.28;
  f2.userData.armR.rotation.x = 0.28;
  gC.add(f2);

  const f3 = makeFigure(0xe3b18d, 0xf2b84b, 0x374151);
  f3.position.set(-1.35, 0.14, -2.6);
  f3.rotation.y = Math.PI * 0.45;
  gC.add(f3);

  const f4 = makeFigure(0xb87a56, 0x10b981, 0x262d3a);
  f4.position.set(5.4, 0.0, -2.5);
  f4.rotation.y = -Math.PI * 0.5;
  gC.add(f4);

  const partyGroup = new THREE.Group();
  partyGroup.position.set(0, 0, 0);

  const pf1 = makeFigure(0xe5b18c, 0xf97316, 0x2f3847);
  pf1.position.set(5.55, 0, 0.85);
  pf1.rotation.y = -Math.PI * 0.55;
  pf1.userData.armR.rotation.x = -2.1;

  const pf2 = makeFigure(0xc98a63, 0x8b5cf6, 0x2b3242);
  pf2.position.set(5.95, 0, 1.45);
  pf2.rotation.y = -Math.PI * 0.5;
  pf2.userData.armL.rotation.x = -2.35;

  const pf3 = makeFigure(0xdfa782, 0xec4899, 0x323b4d);
  pf3.position.set(6.75, 0, 0.35);
  pf3.rotation.y = -Math.PI * 0.48;

  partyGroup.add(pf1, pf2, pf3);

  const balloonsGroup = new THREE.Group();
  balloonsGroup.position.set(5.85, 1.95, 1.15);
  const bCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xa855f7];
  const bOffsets = [
    [-0.18, 0.12, -0.06],
    [0.16, 0.16, 0.05],
    [0.0, 0.28, -0.08],
    [-0.12, -0.02, 0.12],
    [0.14, 0.0, -0.11]
  ];
  const matString = makeMat(0xf8fafc, 0.6, 0.1);
  bCols.forEach((colHex, bi) => {
    const [bx, by, bz] = bOffsets[bi];
    const bal = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 14),
      makeMat(colHex, 0.28, 0.06)
    );
    bal.scale.set(0.95, 1.15, 0.95);
    bal.position.set(bx, by, bz);
    balloonsGroup.add(bal);

    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.55, 6), matString);
    str.position.set(bx * 0.5, by - 0.34, bz * 0.5);
    str.rotation.z = bx * 0.45;
    balloonsGroup.add(str);
  });
  partyGroup.add(balloonsGroup);
  cState.balloons = balloonsGroup;

  const cakeBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.42),
    makeMat(0xffffff, 0.45, 0.02)
  );
  cakeBox.position.set(5.9, 0.12, 1.25);
  const cakeRibbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.05, 0.08),
    makeMat(0xef4444, 0.4)
  );
  cakeRibbon.position.set(5.9, 0.245, 1.25);
  partyGroup.add(cakeBox, cakeRibbon);

  gC.add(partyGroup);
  cState.party = partyGroup;

  const looseBalloon = new THREE.Group();
  const lbSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 14),
    makeMat(0xef4444, 0.25, 0.06)
  );
  lbSphere.scale.set(0.95, 1.15, 0.95);
  const lbString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.52, 6),
    matString
  );
  lbString.position.y = -0.38;
  looseBalloon.add(lbSphere, lbString);
  looseBalloon.position.set(6.2, 2.02, 0.85);
  looseBalloon.visible = false;
  gC.add(looseBalloon);
  cState.looseBalloon = looseBalloon;

  const shelter = new THREE.Group();
  shelter.position.set(-1.8, 0.14, -2.5);
  const matMetal = makeMat(0x475569, 0.4, 0.65);
  [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), matMetal);
    p.position.set(px, 1.15, pz);
    shelter.add(p);
  });
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.4), makeMat(0x1e293b, 0.5, 0.4));
  sRoof.position.y = 2.32;
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.42), makeMat(0x9a643b, 0.75));
  sBench.position.set(0, 0.46, -0.15);
  const adBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.95), makeMat(0xf59e0b, 0.55));
  adBoard.position.set(0.92, 1.05, 0);
  shelter.add(sRoof, sBench, adBoard);
  gC.add(shelter);

  [-6.5, 3.2].forEach((lz) => {
    const lamp = new THREE.Group();
    lamp.position.set(3.05, 0.14, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.4, 10), matMetal);
    pole.position.y = 1.7;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 0.05), matMetal);
    arm.position.set(0.28, 3.38, 0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffe4a3,
        emissive: 0xffb347,
        emissiveIntensity: 1.5
      })
    );
    bulb.position.set(0.55, 3.3, 0);
    lamp.add(pole, arm, bulb);
    gC.add(lamp);
  });

  [-9.5, -7.0, 4.2].forEach((tz, ti) => {
    const tr = makeTree(0.85, 60 + ti * 7);
    tr.position.set(2.55, 0.14, tz);
    gC.add(tr);
  });

  [[-2.4, 0.4], [-2.4, -5.2], [2.4, 2.2], [2.4, -7.8]].forEach(([px, pz], pi) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.34, 12),
      makeMat(0xb85d38, 0.8)
    );
    pot.position.set(px, 0.31, pz);
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 8),
      makeMat(pi % 2 === 0 ? 0x4da33e : 0x5da34a, 0.85)
    );
    bush.position.set(px, 0.54, pz);
    gC.add(pot, bush);
  });

  const bike = new THREE.Group();
  bike.position.set(2.1, 0.14, 0.3);
  bike.rotation.y = 0.25;
  const matTire = makeMat(0x1e2229, 0.8);
  const matFrame = makeMat(0x0ea5e9, 0.35, 0.5);
  [-0.48, 0.48].forEach((wz) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), matTire);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, 0.3, wz);
    bike.add(wheel);
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 8), matFrame);
  bar.rotation.x = Math.PI / 2 - 0.15;
  bar.position.set(0, 0.52, 0);
  bike.add(bar);
  gC.add(bike);

  const trash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 0.55, 12),
    makeMat(0x334155, 0.55, 0.4)
  );
  trash.position.set(-0.6, 0.415, -2.5);
  gC.add(trash);

  return cState;
}

function buildSetD(gD) {
  const r = rng(8821);
  const dState = { clouds: [] };

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 26),
    makeMat(0xdcc396, 0.9, 0.0)
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, -4);
  path.receiveShadow = true;
  gD.add(path);

  [-11, 11].forEach((gx) => {
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 26),
      makeMat(0x8fae4c, 0.92, 0.0)
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(gx, 0, -4);
    grass.receiveShadow = true;
    gD.add(grass);
  });

  const matStone = makeMat(0x9ca3af, 0.85, 0.05);
  for (let z = 6; z >= -14; z -= 0.75) {
    [-3.05, 3.05].forEach((sx, si) => {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), matStone);
      st.scale.set(1.1, 0.65, 1.2);
      st.position.set(sx + (r() - 0.5) * 0.08, 0.06, z + si * 0.2);
      gD.add(st);
    });
  }

  const hillSpecs = [
    [-12, -26, 13, 0x76997a],
    [1, -28, 16, 0x6a8e72],
    [14, -25, 12, 0x7d9e7e]
  ];
  hillSpecs.forEach(([hx, hz, hr, hcol]) => {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(hr, 22, 16),
      makeMat(hcol, 0.95, 0.0)
    );
    hill.scale.set(1.5, 0.58, 0.9);
    hill.position.set(hx, -1.2, hz);
    gD.add(hill);
  });

  for (let i = 0; i < 12; i++) {
    const dt = makeTree(1.25 + r() * 0.45, 200 + i);
    dt.position.set(-15 + i * 2.75, 0, -17.5 - (i % 3) * 1.4);
    gD.add(dt);
  }

  const heroD = makeHero();
  heroD.position.set(0.7, 0, 0.8);
  heroD.rotation.y = 0;
  gD.add(heroD);
  dState.hero = heroD;

  const heroEyes = [];
  heroD.userData.head.traverse((child) => {
    if (child.isMesh && child.material && child.material.emissive && child.material.emissive.getHex() === 0x995808) {
      heroEyes.push(child);
    }
  });
  dState.heroEyes = heroEyes;

  const gateGroup = new THREE.Group();
  gateGroup.position.set(-1.15, 0, -0.6);
  const matGateWood = makeMat(0x7c4d2b, 0.82, 0.04);
  const postH = 2.15;
  [-0.63, 0.63].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, postH, 0.16), matGateWood);
    p.position.set(px, postH * 0.5, 0);
    p.castShadow = true;
    gateGroup.add(p);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.2), matGateWood);
  lintel.position.set(0, 2.05 + 0.08, 0);
  lintel.castShadow = true;
  gateGroup.add(lintel);

  [-2.6, 2.6].forEach((fx) => {
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), matGateWood);
    railTop.position.set(fx, 0.85, 0);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), matGateWood);
    railBot.position.set(fx, 0.42, 0);
    gateGroup.add(railTop, railBot);
    for (let px = -1.6; px <= 1.6; px += 0.8) {
      const fp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), matGateWood);
      fp.position.set(fx + px, 0.5, 0);
      gateGroup.add(fp);
    }
  });
  gD.add(gateGroup);

  const giant = makeFigure(0xe0a580, 0x8f1d2c, 0x242936);
  const gScale = 2.0 / 1.72;
  giant.scale.setScalar(gScale);
  giant.position.set(-1.15, 0, -3.6);
  giant.rotation.y = 0;

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.82, 0);
  const toMove = giant.children.filter((ch) => ch.position.y > 0.8);
  toMove.forEach((ch) => {
    ch.position.y -= 0.82;
    bodyPivot.add(ch);
  });
  giant.add(bodyPivot);
  giant.userData.bodyPivot = bodyPivot;
  gD.add(giant);
  dState.giant = giant;

  const bigTree = new THREE.Group();
  bigTree.position.set(4.2, 0, -2.2);
  const bTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.8, 12),
    makeMat(0x6e4323, 0.88)
  );
  bTrunk.position.y = 1.4;
  bTrunk.castShadow = true;
  bigTree.add(bTrunk);

  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x4b8f32,
    emissive: 0xd99b26,
    emissiveIntensity: 0.24,
    roughness: 0.78
  });
  [
    [0, 3.6, 0, 1.55],
    [-0.95, 3.15, 0.45, 1.15],
    [0.98, 3.2, -0.35, 1.2],
    [0.15, 3.3, -0.85, 1.1],
    [-0.1, 3.25, 0.85, 1.05]
  ].forEach(([cx, cy, cz, cr]) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(cr, 16, 14), crownMat);
    sp.position.set(cx, cy, cz);
    sp.castShadow = true;
    bigTree.add(sp);
  });
  gD.add(bigTree);

  [[-3.6, 2.4], [3.5, 2.1]].forEach(([lx, lz]) => {
    const gl = new THREE.Group();
    gl.position.set(lx, 0, lz);
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.065, 2.2, 10),
      makeMat(0x363d4a, 0.5, 0.5)
    );
    gp.position.y = 1.1;
    const gb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffeed1,
        emissive: 0xffd9a0,
        emissiveIntensity: 1.6
      })
    );
    gb.position.y = 2.28;
    gl.add(gp, gb);
    gD.add(gl);
  });

  const shrubCoords = [
    [-4.8, 1.2], [-5.5, -2.2], [-4.2, -4.5], [-6.2, 3.5],
    [4.6, 0.5], [5.4, -0.8], [3.8, -4.4], [5.8, 3.1]
  ];
  shrubCoords.forEach(([sx, sz], si) => {
    const sh = new THREE.Mesh(
      new THREE.SphereGeometry(0.38 + (si % 3) * 0.08, 10, 8),
      makeMat(0x5b8c36, 0.85)
    );
    sh.scale.set(1.15, 0.82, 1.15);
    sh.position.set(sx, 0.26, sz);
    gD.add(sh);
  });

  const dFlowerGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const dFlowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const dFlowers = new THREE.InstancedMesh(dFlowerGeo, dFlowerMat, 60);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < 60; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const fx = side * (3.4 + r() * 5.2);
    const fz = 4.5 - r() * 14.0;
    dummy.position.set(fx, 0.05, fz);
    const sc = 0.7 + r() * 0.55;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    dFlowers.setMatrixAt(i, dummy.matrix);
    col.setHex(i % 2 === 0 ? 0xffd43b : 0xf783ac);
    dFlowers.setColorAt(i, col);
  }
  dFlowers.instanceMatrix.needsUpdate = true;
  if (dFlowers.instanceColor) dFlowers.instanceColor.needsUpdate = true;
  gD.add(dFlowers);

  const benchD = new THREE.Group();
  benchD.position.set(3.8, 0, 0.4);
  benchD.rotation.y = -Math.PI * 0.42;
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.46), matGateWood);
  bSeat.position.y = 0.45;
  benchD.add(bSeat);
  [-0.55, 0.55].forEach((lx) => {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.42), matGateWood);
    bl.position.set(lx, 0.225, 0);
    benchD.add(bl);
  });
  gD.add(benchD);

  const sunsetCloudMat = new THREE.MeshStandardMaterial({
    color: 0xf7cfc0,
    emissive: 0xd9866c,
    emissiveIntensity: 0.32,
    roughness: 0.92
  });
  const dCloudPos = [
    [-8.5, 8.2, -18],
    [0.5, 9.0, -21],
    [9.0, 7.8, -17]
  ];
  dCloudPos.forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    [[0, 0, 0, 1.35], [-1.05, -0.15, 0.1, 0.95], [1.1, -0.12, -0.1, 1.0], [0.2, 0.45, 0.15, 0.9]].forEach(
      ([bx, by, bz, br]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 14, 12), sunsetCloudMat);
        puff.position.set(bx, by, bz);
        cg.add(puff);
      }
    );
    gD.add(cg);
    dState.clouds.push({ group: cg, baseX: cx, speed: 0.1 + idx * 0.025 });
  });

  return dState;
}

const balloonPhysics = precomputeBalloonPhysics();

function makeSetsCD(stateC, stateD) {
  return {
    C: {
      ...stateC,
      BAL_X: balloonPhysics.BAL_X,
      BAL_Y: balloonPhysics.BAL_Y,
      BAL_Z: balloonPhysics.BAL_Z
    },
    D: {
      ...stateD
    }
  };
}

export function buildScene() {
  const group = new THREE.Group();
  const gA = new THREE.Group();
  const gB = new THREE.Group();
  const gC = new THREE.Group();
  const gD = new THREE.Group();

  gA.position.x = SET_OFFSET.A;
  gB.position.x = SET_OFFSET.B;
  gC.position.x = SET_OFFSET.C;
  gD.position.x = SET_OFFSET.D;

  group.add(gA, gB, gC, gD);

  const physics = precomputePhysics();
  const stateA = buildSetA(gA);
  const stateB = buildSetB(gB);
  const stateC = buildSetC(gC);
  const stateD = buildSetD(gD);
  const SETS_CD = makeSetsCD(stateC, stateD);

  const camPos = new THREE.Vector3();
  const camTgt = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function setCard(id, t, start, end) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    if (!el) return;
    if (t < start || t > end) {
      el.style.opacity = '0';
      el.style.transform = 'scale(0.6)';
      return;
    }
    const dt = t - start;
    el.style.opacity = '1';
    let sc = 1.0;
    if (dt < 0.16) {
      sc = lerp(0.6, 1.08, ss(dt / 0.16));
    } else if (dt < 0.25) {
      sc = lerp(1.08, 1.0, ss((dt - 0.16) / 0.09));
    }
    el.style.transform = `scale(${sc.toFixed(4)})`;
  }

  const ssRange = (a, b, v) => ss((v - a) / (b - a));

  const CAM_SEGS = [
    { t0: 0.0, t1: 3.5, mode: 'ss', p0: [0, 1.55, 2.15], p1: [0, 1.5, 3.1], l0: [0, 1.5, 0.9], l1: [0, 1.5, 0.9] },
    { t0: 3.5, t1: 7.06, mode: 'ss', p0: [0, 1.5, 3.1], p1: [2.6, 1.8, 5.2], l0: [0, 1.5, 0.9], l1: [1.7, 1.45, 2.9] },
    { t0: 7.06, t1: 11.0, mode: 'lin', p0: [2.6, 1.8, 5.2], p1: [0.4, 0.6, -3.6], l0: [1.7, 1.45, 2.9], l1: [0.5, 0.35, -6] },
    { t0: 11.0, t1: 15.16, mode: 'ss', p0: [0.4, 0.6, -3.6], p1: [0.2, 4.3, -5.2], l0: [0.5, 0.35, -6], l1: [0, 3.9, -12.3] },
    { t0: 15.16, t1: 17.5, mode: 'ss', p0: [126.5, 2.4, 7.5], p1: [124.6, 2.0, 5.2], l0: [120, 1.4, -4.5], l1: [120, 1.4, -4.5] },
    { t0: 17.5, t1: 19.82, mode: 'ss', p0: [124.6, 2.0, 5.2], p1: [122.8, 1.5, 2.6], l0: [120, 1.4, -4.5], l1: [120.5, 0.8, -4.5] },
    { t0: 19.82, t1: 24.0, mode: 'arcB', p0: [122.8, 1.5, 2.6], l0: [120.8, 1.15, -0.5], l1: [120.8, 1.15, -0.5] },
    { t0: 24.0, t1: 28.36, mode: 'ss', p0: [119.81, 1.5, -3.23], p1: [118.6, 1.6, -0.9], l0: [116.6, 1.3, -3.6], l1: [116.6, 1.3, -3.6] },
    { t0: 28.36, t1: 31.5, mode: 'ss', p0: [123.3, 1.7, -2.6], p1: [122.4, 1.5, -2.9], l0: [120.8, 1.15, -0.5], l1: [120.8, 1.15, -0.5] },
    { t0: 31.5, t1: 34.70, mode: 'ss', p0: [122.4, 1.5, -2.9], p1: [125.2, 1.9, 4.6], l0: [120.8, 1.15, -0.5], l1: [114.55, 1.5, -1.0] },
    { t0: 34.70, t1: 38.6, mode: 'c1', p0: [234.5, 1.6, 4.6], p1: [240.5, 1.6, 4.8] },
    { t0: 38.6, t1: 41.89, mode: 'ss', p0: [241.8, 1.5, 4.2], p1: [242.2, 1.45, 4.6], l0: [243.5, 1.2, -4.5], l1: [243.5, 1.2, -4.5] },
    { t0: 41.89, t1: 44.2, mode: 'lin', p0: [242.2, 1.45, 4.6], p1: [247.2, 1.7, 5.6], l0: [243.5, 1.2, -4.5], l1: [245.6, 1.0, 0.6] },
    { t0: 44.2, t1: 46.57, mode: 'ss', p0: [247.2, 1.7, 5.6], p1: [246.6, 1.5, 3.2], l0: [245.6, 1.0, 0.6], l1: [245.6, 1.1, 0.6] },
    { t0: 46.57, t1: 49.3, mode: 'ss', p0: [363.4, 1.8, 4.6], p1: [362.4, 1.6, 4.0], l0: [360.7, 1.2, 0.8], l1: [360.7, 1.2, 0.8] },
    { t0: 49.3, t1: 51.85, mode: 'ss', p0: [362.4, 1.6, 4.0], p1: [361.9, 1.5, 3.2], l0: [360.7, 1.2, 0.8], l1: [360.7, 1.25, 0.8] },
    { t0: 51.85, t1: 54.6, mode: 'ss', p0: [361.9, 1.5, 3.2], p1: [360.0, 1.7, 5.7], l0: [360.7, 1.25, 0.8], l1: [359.8, 1.2, 0.3] },
    { t0: 54.6, t1: 56.2, mode: 'ss', p0: [360.0, 1.7, 5.7], p1: [359.9, 1.68, 5.45], l0: [359.8, 1.2, 0.3], l1: [359.8, 1.2, 0.3] },
    { t0: 56.2, t1: 56.9, mode: 'lin', p0: [359.9, 1.68, 5.45], p1: [360.63, 1.55, 1.3], l0: [359.8, 1.2, 0.3], l1: [360.63, 1.55, 0.9] }
  ];

  function camAt(t, heroCx) {
    let seg = CAM_SEGS[0];
    let bestDist = Infinity;
    for (let i = 0; i < CAM_SEGS.length; i++) {
      const s = CAM_SEGS[i];
      if (t >= s.t0 && t <= s.t1) {
        seg = s;
        bestDist = 0;
        break;
      }
      const d = t < s.t0 ? s.t0 - t : t - s.t1;
      if (d < bestDist) {
        bestDist = d;
        seg = s;
      }
    }

    const u = clamp((t - seg.t0) / Math.max(0.0001, seg.t1 - seg.t0), 0, 1);
    const k = seg.mode === 'lin' ? u : ss(u);

    if (seg.mode === 'arcB') {
      const ang = THREE.MathUtils.degToRad(lerp(55, -20, k));
      const rad = 2.9;
      const ax = 120.8 + Math.sin(ang) * rad;
      const az = -0.5 - Math.cos(ang) * rad;
      const blend = ssRange(seg.t0, seg.t0 + 0.65, t);
      camPos.set(lerp(seg.p0[0], ax, blend), 1.5, lerp(seg.p0[2], az, blend));
      camTgt.set(
        lerp(seg.l0[0], seg.l1[0], k),
        lerp(seg.l0[1], seg.l1[1], k),
        lerp(seg.l0[2], seg.l1[2], k)
      );
      return;
    }

    if (seg.mode === 'c1') {
      camPos.set(
        lerp(seg.p0[0], seg.p1[0], k),
        lerp(seg.p0[1], seg.p1[1], k),
        lerp(seg.p0[2], seg.p1[2], k)
      );
      camTgt.set(SET_OFFSET.C + heroCx, 1.1, 1.5);
      return;
    }

    camPos.set(
      lerp(seg.p0[0], seg.p1[0], k),
      lerp(seg.p0[1], seg.p1[1], k),
      lerp(seg.p0[2], seg.p1[2], k)
    );
    camTgt.set(
      lerp(seg.l0[0], seg.l1[0], k),
      lerp(seg.l0[1], seg.l1[1], k),
      lerp(seg.l0[2], seg.l1[2], k)
    );
  }

  function applyFrame(rawT) {
    const t = clamp(rawT, 0, TOTAL);

    setCard('card-series', t, 0, TOTAL);
    setCard('card-hook', t, 0.0, 7.0);
    setCard('card-205', t, 7.6, 15.0);
    setCard('card-kelinci', t, 15.5, 19.7);
    setCard('card-retina', t, 20.6, 28.2);
    setCard('card-fovea', t, 28.7, 34.5);
    setCard('card-privasi', t, 35.4, 41.7);
    setCard('card-kejutan', t, 42.5, 46.4);
    setCard('card-tanya', t, 47.2, 51.7);
    setCard('card-tease', t, 52.0, 56.9);

    stateA.rabbit.position.y = samp(physics.RAB_Y, t);
    stateA.rabbit.position.x = samp(physics.RAB_X, t);
    if (stateA.giantEye && stateA.giantEye.userData.iris) {
      stateA.giantEye.userData.iris.rotation.z = Math.sin(t * 0.4) * 0.06;
    }
    stateA.clouds.forEach((c) => {
      c.group.position.x = c.baseX + Math.sin(t * c.speed) * 1.4;
    });

    if (stateB.retinaMat) {
      stateB.retinaMat.emissiveIntensity = 0.6 + 0.5 * ssRange(20.6, 26.0, t);
    }
    const coneAlpha = 0.16 * ssRange(28.7, 29.6, t) * (1 - ssRange(34.5, 34.7, t));
    if (stateB.coneF) stateB.coneF.material.opacity = coneAlpha;
    if (stateB.coneS) stateB.coneS.material.opacity = coneAlpha;

    const cRef = SETS_CD.C;
    const walkC = ssRange(34.7, 39.5, t);
    const heroCx = lerp(-4, 2, walkC);
    const isWalkingC = t >= 34.7 && t < 39.5;
    cRef.hero.position.x = heroCx;
    cRef.hero.position.y = 0.14 + (isWalkingC ? Math.abs(Math.sin((t - 34.7) * 5.2)) * 0.04 : 0);
    cRef.hero.rotation.y = lerp(Math.PI * 0.5, Math.PI, ssRange(39.5, 40.2, t));
    if (cRef.hero.userData && cRef.hero.userData.legL) {
      const stride = isWalkingC ? Math.sin((t - 34.7) * 5.2) * 0.35 : 0;
      cRef.hero.userData.legL.rotation.x = stride;
      cRef.hero.userData.legR.rotation.x = -stride;
      cRef.hero.userData.armL.rotation.x = -stride * 0.8;
      cRef.hero.userData.armR.rotation.x = stride * 0.8;
    }

    const bIn = ssRange(38.9, 40.5, t);
    const bOut = ssRange(41.3, 41.9, t);
    const bScale = lerp(0.001, 1.0, bIn) * (1 - bOut) + 0.001 * bOut;
    cRef.bubble.scale.setScalar(Math.max(0.001, bScale));

    const turnPhone = ssRange(40.5, 41.9, t);
    cRef.phoneFig.rotation.y = -Math.PI * 0.42 + 0.5 * turnPhone;
    if (cRef.phoneFig.userData && cRef.phoneFig.userData.armR) {
      cRef.phoneFig.userData.armR.rotation.x = lerp(-1.05, -0.15, turnPhone);
    }

    const partyOut = ssRange(44.6, 45.4, t);
    const partyHop = t >= 44.6 && t <= 45.4 ? Math.sin(clamp((t - 44.6) / 0.8, 0, 1) * Math.PI) * 0.18 : 0;
    cRef.party.position.x = lerp(0, -0.9, partyOut);
    cRef.party.position.y = partyHop;
    if (cRef.balloons) {
      cRef.balloons.rotation.z = Math.sin(t * 2.4) * 0.08;
      cRef.balloons.rotation.x = Math.cos(t * 1.9) * 0.06;
    }

    cRef.looseBalloon.visible = t >= 44.0;
    cRef.looseBalloon.position.set(
      samp(cRef.BAL_X, t),
      samp(cRef.BAL_Y, t),
      samp(cRef.BAL_Z, t)
    );

    const dRef = SETS_CD.D;
    dRef.clouds.forEach((c) => {
      c.group.position.x = c.baseX + Math.sin(t * c.speed) * 1.2;
    });

    const walkD = ssRange(53.4, 58.4, t);
    const isWalkingD = t >= 53.4 && t <= 56.9;
    dRef.giant.position.z = lerp(-3.6, 1.9, walkD);
    dRef.giant.position.y = isWalkingD ? Math.abs(Math.sin((t - 53.4) * 4.4)) * 0.05 : 0;
    if (dRef.giant.userData && dRef.giant.userData.bodyPivot) {
      dRef.giant.userData.bodyPivot.rotation.x = 0.42 * (ssRange(55.2, 55.9, t) - ssRange(56.3, 56.85, t));
    }
    if (dRef.giant.userData && dRef.giant.userData.legL) {
      const gStride = isWalkingD ? Math.sin((t - 53.4) * 4.4) * 0.3 : 0;
      dRef.giant.userData.legL.rotation.x = gStride;
      dRef.giant.userData.legR.rotation.x = -gStride;
    }

    const eyeGlow = 0.45 + 0.55 * ssRange(54.6, 56.2, t);
    if (dRef.heroEyes) {
      dRef.heroEyes.forEach((m) => {
        if (m.material) m.material.emissiveIntensity = eyeGlow;
      });
    }

    let fov = 42;
    if (t >= 11.0 && t <= 14.0) {
      fov = lerp(42, 30, ssRange(11.0, 14.0, t));
    } else if (t > 14.0 && t <= 15.16) {
      fov = lerp(30, 42, ssRange(14.0, 15.16, t));
    }

    camAt(t, heroCx);

    const cam = typeof window !== 'undefined' && window.__app && window.__app.camera;
    if (cam) {
      cam.position.copy(camPos);
      cam.lookAt(camTgt);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    }
  }

  function recordFrame(tt) {
    applyFrame(tt + TOFF);
  }

  function update(dt, elapsed) {
    applyFrame((elapsed % TOTAL) + TOFF);
  }

  return { group, recordFrame, update };
}
