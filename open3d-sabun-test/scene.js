import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

export const TOTAL = 108.43;
const SEG = { B: 21.54, C: 39.36, D: 57.62, E: 90.17, F: 100.05 };
const SET_OFFSET = { A: 0, B: 120, C: 240, D: 360, E: 480, F: 600 };
const FPS = 30;
const NF = Math.round(TOTAL * FPS) + 1;
const DT = 1 / 240;
const SUB = 8;

const ss = (a, b, x) => {
  const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const r3 = (x) => {
  const y = Math.round(x * 1000) / 1000;
  return Object.is(y, -0) ? 0 : y;
};

function fmtID(n) {
  const parts = String(n).split('.');
  const head = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts.length > 1 ? `${head},${parts[1]}` : head;
}

function samp(arr, t) {
  const f = clamp(t, 0, TOTAL) * FPS;
  const i = Math.floor(f);
  const j = Math.min(i + 1, arr.length - 1);
  const u = f - i;
  return arr[i] * (1 - u) + arr[j] * u;
}

const PHYS = {
  draisZ: new Float32Array(NF),
  draisV: new Float32Array(NF),
  headTheta: new Float32Array(NF),
  headZ: new Float32Array(NF),
  tau: new Float32Array(NF),
  pedalRev: new Float32Array(NF),
  wheelRev: new Float32Array(NF),
  balZ: new Float32Array(NF),
  balLean: new Float32Array(NF),
  cartRock: new Float32Array(NF),
  planeX: new Float32Array(NF),
  planeY: new Float32Array(NF),
  planeZ: new Float32Array(NF),
  planePitch: new Float32Array(NF),
  planeFly: new Float32Array(NF),
  kidZ: new Float32Array(NF),
  kidLean: new Float32Array(NF)
};

const REPORT = {
  draisine: { vMax: 0, jarakFase2: 0 },
  header: { thetaMaxDeg: 0, zTabrak: 12.48, tauAkhir: 0 },
  gear: { rasio: 2.75, pedalRevAkhir: 0, wheelRevAkhir: 0 },
  balance: { puncak: [], leanAkhirDeg: 0 },
  cart: { rockMaxDeg: 0 },
  plane: { waktuTerbang: 0, jarak: 0 },
  kid: { lean1065Deg: 0 }
};

function integratePhysics() {
  let draisZ = -15;
  let draisV = 3.1;
  let draisPhase2 = false;
  let draisVMax = 0;

  let tau = 0;
  let headZ = -12;
  let headTheta = 0;
  let headOmega = 0;
  let headCollided = false;
  let headThetaMax = 0;

  let pedalRev = 0;
  let wheelRev = 0;

  let balZ = -18;
  let balV = 3.6;
  let balTheta = 0.192;
  let balOmega = 0;
  let balPrevOmega = 0;
  let balActive = false;
  const balPeaks = [];

  let cartTheta = 0;
  let cartOmega = 0;
  let cartActive = false;
  let cartRockMax = 0;

  let planeX = 5.5;
  let planeY = 1.6;
  let planeZ = 14;
  let planeVX = 0;
  let planeVY = 0;
  let planeVZ = 0;
  let planePitch = 0;
  let planeFly = 0;
  let planeLaunched = false;
  let planeLanded = false;
  let planeAirTime = 0;
  let planeDist = 0;

  let kidZ = -8;
  let kidV = 2.2;
  let kidTheta = 0;
  let kidOmega = 0;
  let kidActive = false;

  const tauRate = (t) => {
    if (t <= 34.9 || t >= 38.3) return 1;
    const u = (t - 34.9) / (38.3 - 34.9);
    const bump = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
    return 1 - 0.75 * bump;
  };

  const record = (k) => {
    PHYS.draisZ[k] = draisZ;
    PHYS.draisV[k] = draisV;
    PHYS.headTheta[k] = headTheta;
    PHYS.headZ[k] = headZ;
    PHYS.tau[k] = tau;
    PHYS.pedalRev[k] = pedalRev;
    PHYS.wheelRev[k] = wheelRev;
    PHYS.balZ[k] = balZ;
    PHYS.balLean[k] = balTheta;
    PHYS.cartRock[k] = cartTheta;
    PHYS.planeX[k] = planeX;
    PHYS.planeY[k] = planeY;
    PHYS.planeZ[k] = planeZ;
    PHYS.planePitch[k] = planePitch;
    PHYS.planeFly[k] = planeFly;
    PHYS.kidZ[k] = kidZ;
    PHYS.kidLean[k] = kidTheta;
  };

  record(0);

  for (let k = 1; k < NF; k++) {
    for (let s = 0; s < SUB; s++) {
      const t0 = (k - 1) / FPS + s * DT;
      const t1 = t0 + DT;

      if (t1 < 11) {
        draisZ = -15 + 3.1 * t1;
        draisV = 3.1;
      } else if (!draisPhase2) {
        draisZ = -10;
        draisV = 1.2;
        draisPhase2 = true;
      } else {
        const a = t0 < 13 ? 1.6 : -0.35;
        draisV = a > 0 ? Math.min(4.4, draisV + a * DT) : Math.max(0, draisV + a * DT);
        draisZ += draisV * DT;
      }
      draisVMax = Math.max(draisVMax, draisV);

      const rate = tauRate(t1);
      tau += rate * DT;

      if (t1 < 28.4) headZ = -12;
      else if (t1 < 35.6) headZ = -12 + 3.4 * (t1 - 28.4);
      else headZ = 12.48;

      if (!headCollided && t1 >= 35.6) {
        headCollided = true;
        headTheta = 0.07;
        headOmega = 0;
      } else if (headCollided && headTheta < 1.05) {
        const dtTau = rate * DT;
        const alpha = (9.81 / 1.35) * Math.sin(headTheta);
        headOmega += alpha * dtTau;
        headTheta += headOmega * dtTau;
        if (headTheta > 1.05) {
          headTheta = 1.05;
          headOmega = 0;
        }
      }
      headThetaMax = Math.max(headThetaMax, headTheta);

      let pedalRate = 0;
      if (t1 > 41.6 && t1 <= 48.4) pedalRate = 0.9;
      else if (t1 > 48.4 && t1 < 48.8) pedalRate = 0.9 * (1 - (t1 - 48.4) / 0.4);
      pedalRev += pedalRate * DT;
      wheelRev = 2.75 * pedalRev;

      if (t1 < 48.5) {
        balZ = -18;
        balTheta = 0.192;
        balOmega = 0;
        balPrevOmega = 0;
      } else if (!balActive) {
        balActive = true;
        balZ = -18;
        balV = 3.6;
        balTheta = 0.192;
        balOmega = 0;
        balPrevOmega = 0;
      } else {
        if (t1 < 51.6) balZ += balV * DT;
        else if (t1 < 52.6) balZ += 3.6 * Math.exp(-(t1 - 51.6) / 0.02) * DT;

        const alpha = -(3.4 * 3.4) * balTheta - 2 * 0.55 * 3.4 * balOmega;
        balOmega += alpha * DT;
        balTheta += balOmega * DT;

        if (balPeaks.length < 3 && balPrevOmega * balOmega < 0) {
          balPeaks.push(Math.abs(balTheta) * 180 / Math.PI);
        }
        balPrevOmega = balOmega;
      }

      if (t1 > 59.9 && t1 <= 66.0) {
        if (!cartActive) {
          cartActive = true;
          cartTheta = 0;
          cartOmega = 0;
        } else {
          const alpha = -38 * cartTheta - 4.5 * cartOmega;
          cartOmega += alpha * DT;
          cartTheta += cartOmega * DT;
          if (t0 < 60.5 && t1 >= 60.5) cartOmega += 1.4;
          if (t0 < 61.8 && t1 >= 61.8) cartOmega += 1.4;
          cartRockMax = Math.max(cartRockMax, Math.abs(cartTheta));
        }
      } else if (t1 > 66.0) {
        cartTheta = 0;
        cartOmega = 0;
        cartActive = false;
      }

      if (!planeLaunched && t1 >= 76.3) {
        planeLaunched = true;
        planeFly = 1;
        planeX = 5.5;
        planeY = 1.6;
        planeZ = 14;
        planeVX = -0.6;
        planeVY = 1.9;
        planeVZ = -4.08;
        planePitch = Math.atan2(-planeVY, Math.abs(planeVZ));
      } else if (planeLaunched && !planeLanded) {
        planeVY += -9.81 * DT;
        planeX += planeVX * DT;
        planeY += planeVY * DT;
        planeZ += planeVZ * DT;
        planePitch = Math.atan2(-planeVY, Math.abs(planeVZ));

        if (planeY <= 0.06) {
          planeY = 0.06;
          planeLanded = true;
          planeFly = 0;
          planePitch = -0.5;
          planeAirTime = t1 - 76.3;
          planeDist = Math.hypot(planeX - 5.5, planeZ - 14);
        }
      }

      if (t1 < 102.2) {
        kidZ = -8;
        kidTheta = 0;
        kidOmega = 0;
      } else if (!kidActive) {
        kidActive = true;
        kidZ = -8;
        kidV = 2.2;
        kidTheta = 0.244;
        kidOmega = 0;
      } else {
        kidZ += kidV * DT;
        const alpha = -(2.9 * 2.9) * kidTheta - 2 * 0.35 * 2.9 * kidOmega;
        kidOmega += alpha * DT;
        kidTheta += kidOmega * DT;
      }
    }

    record(k);
  }

  REPORT.draisine.vMax = r3(draisVMax);
  REPORT.draisine.jarakFase2 = r3(draisZ + 10);
  REPORT.header.thetaMaxDeg = r3(headThetaMax * 180 / Math.PI);
  REPORT.header.zTabrak = 12.48;
  REPORT.header.tauAkhir = r3(tau);
  REPORT.gear.pedalRevAkhir = r3(pedalRev);
  REPORT.gear.wheelRevAkhir = r3(wheelRev);
  REPORT.balance.puncak = balPeaks.map(r3);
  REPORT.balance.leanAkhirDeg = r3(balTheta * 180 / Math.PI);
  REPORT.cart.rockMaxDeg = r3(cartRockMax * 180 / Math.PI);
  REPORT.plane.waktuTerbang = r3(planeAirTime);
  REPORT.plane.jarak = r3(planeDist);
  REPORT.kid.lean1065Deg = r3(PHYS.kidLean[Math.round(106.5 * FPS)] * 180 / Math.PI);
}

integratePhysics();

function tube(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8, 1, false), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function fig({ shirt, pants, skin = 0xe8b08a, dress = false, scale = 1 }) {
  const g = new THREE.Group();
  const mSkin = new THREE.MeshStandardMaterial({ color: skin, flatShading: true });
  const mShirt = new THREE.MeshStandardMaterial({ color: shirt, flatShading: true });
  const mPants = new THREE.MeshStandardMaterial({ color: pants, flatShading: true });

  const torso = new THREE.Mesh(
    dress
      ? new THREE.CylinderGeometry(0.16, 0.3, 0.62, 6)
      : new THREE.CylinderGeometry(0.17, 0.2, 0.55, 6),
    mShirt
  );
  torso.position.y = 1.12;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mSkin);
  head.position.y = 1.55;
  g.add(head);

  const mkArm = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 1.34, 0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.52, 5), mShirt);
    m.position.y = -0.26;
    p.add(m);
    g.add(p);
    return p;
  };
  const armL = mkArm(0.21);
  const armR = mkArm(-0.21);

  const mkLeg = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 0.85, 0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.75, 5), mPants);
    m.position.y = -0.375;
    p.add(m);
    g.add(p);
    return p;
  };
  const legL = mkLeg(0.1);
  const legR = mkLeg(-0.1);

  g.userData = { head, armL, armR, legL, legR, torso };
  g.scale.setScalar(scale);
  return g;
}

function bike({ frame, wheelR, tire }) {
  const g = new THREE.Group();
  const R = wheelR;
  const mFrame = frame && frame.isMaterial ? frame : new THREE.MeshStandardMaterial({ color: frame, flatShading: true });
  const mTire = tire && tire.isMaterial ? tire : new THREE.MeshStandardMaterial({ color: tire, flatShading: true });
  const mHub = new THREE.MeshStandardMaterial({ color: 0x8d8578, metalness: 0.4, roughness: 0.5 });

  const makeWheel = (z) => {
    const spin = new THREE.Group();
    spin.position.set(0, R, z);

    const tireMesh = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 6, 24), mTire);
    tireMesh.rotation.y = Math.PI / 2;
    spin.add(tireMesh);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), mHub);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);

    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.x = i * Math.PI / 3;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.015, R, 0.015), mHub);
      spoke.position.y = R / 2;
      pivot.add(spoke);
      spin.add(pivot);
    }

    g.add(spin);
    return spin;
  };

  const wheelF = makeWheel(0.62);
  const wheelRGroup = makeWheel(-0.62);

  const rearHub = new THREE.Vector3(0, R, -0.62);
  const frontHub = new THREE.Vector3(0, R, 0.62);
  const bb = new THREE.Vector3(0, 0.34, 0);
  const seat = new THREE.Vector3(0, 0.86, -0.18);
  const head = new THREE.Vector3(0, 0.94, 0.42);

  g.add(tube(rearHub, seat, 0.035, mFrame));
  g.add(tube(seat, bb, 0.035, mFrame));
  g.add(tube(bb, head, 0.035, mFrame));
  g.add(tube(head, frontHub, 0.035, mFrame));
  g.add(tube(seat, head, 0.03, mFrame));
  g.add(tube(rearHub, bb, 0.03, mFrame));

  const crank = new THREE.Group();
  crank.position.copy(bb);
  for (let i = 0; i < 2; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.x = i * Math.PI;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), mFrame);
    arm.position.y = 0.1;
    pivot.add(arm);
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), mHub);
    pedal.position.set(0, 0.2, 0);
    pivot.add(pedal);
    crank.add(pivot);
  }
  g.add(crank);

  return { group: g, wheelF, wheelR: wheelRGroup, crank };
}

export function buildScene() {
  const group = new THREE.Group();
  window.__physicsReport = REPORT;
const D = {};

const texCobble = canvasTex(256, 256, (g) => {
  g.fillStyle = '#7d766a';
  g.fillRect(0, 0, 256, 256);
  const r = rng(11);
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 9; col++) {
      const x = (col * 30 + (row % 2) * 15) % 256;
      const y = row * 24;
      const w = 24 + r() * 6;
      const h = 17 + r() * 5;
      const v = 120 + Math.floor(r() * 45);
      g.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
      g.beginPath();
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(58,52,44,0.55)';
      g.lineWidth = 2;
      g.stroke();
    }
  }
}, { srgb: true, aniso: 4 });
texCobble.wrapS = texCobble.wrapT = THREE.RepeatWrapping;
texCobble.repeat.set(5, 16);

const facadeTex = (seed, style) => canvasTex(256, 256, (g) => {
  g.fillStyle = style === 2 ? '#e7dcc2' : '#efe6d0';
  g.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  g.fillStyle = '#6b5033';
  for (let i = 0; i < 4; i++) g.fillRect(0, 12 + i * 62, 256, 9);
  for (let i = 0; i < 5; i++) g.fillRect(10 + i * 60, 0, 9, 256);
  g.strokeStyle = '#6b5033';
  g.lineWidth = 8;
  if (style === 0) {
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(12 + i * 80, 12);
      g.lineTo(72 + i * 80, 74);
      g.stroke();
      g.beginPath();
      g.moveTo(72 + i * 80, 12);
      g.lineTo(12 + i * 80, 74);
      g.stroke();
    }
  } else if (style === 1) {
    g.beginPath();
    g.moveTo(0, 130);
    g.lineTo(256, 130);
    g.stroke();
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(256, 130);
    g.stroke();
  } else {
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(10 + i * 60, 256);
      g.lineTo(70 + i * 60, 140);
      g.stroke();
    }
  }
  g.fillStyle = 'rgba(60,48,34,0.8)';
  for (let i = 0; i < 2; i++) g.fillRect(34 + i * 100, 150, 62, 52);
  g.fillStyle = 'rgba(255,205,130,0.55)';
  for (let i = 0; i < 2; i++) g.fillRect(38 + i * 100, 154, 54, 44);
  g.fillStyle = 'rgba(90,70,50,0.85)';
  for (let i = 0; i < 2; i++) g.fillRect(64 + i * 100, 150, 4, 52);
}, { srgb: true });
const texFacadeA1 = facadeTex(31, 0);
const texFacadeA2 = facadeTex(32, 1);
const texFacadeA3 = facadeTex(33, 2);

const texBrick = canvasTex(128, 128, (g) => {
  g.fillStyle = '#8a4a2c';
  g.fillRect(0, 0, 128, 128);
  const r = rng(41);
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * 32 + (row % 2) * 16;
      const y = row * 16;
      const v = 125 + Math.floor(r() * 40);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.55)},${Math.floor(v * 0.38)})`;
      g.fillRect(x + 1, y + 1, 30, 14);
    }
  }
}, { srgb: true, aniso: 4 });
texBrick.wrapS = texBrick.wrapT = THREE.RepeatWrapping;
texBrick.repeat.set(6, 2);

const texMud = canvasTex(128, 128, (g) => {
  g.fillStyle = '#6b543c';
  g.fillRect(0, 0, 128, 128);
  const r = rng(51);
  for (let i = 0; i < 140; i++) {
    const v = 70 + Math.floor(r() * 45);
    g.fillStyle = `rgba(${v},${v - 12},${v - 24},0.5)`;
    g.beginPath();
    g.ellipse(r() * 128, r() * 128, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}, { srgb: true });
texMud.wrapS = texMud.wrapT = THREE.RepeatWrapping;
texMud.repeat.set(4, 8);

const texPlank = canvasTex(128, 128, (g) => {
  g.fillStyle = '#8a6844';
  g.fillRect(0, 0, 128, 128);
  const r = rng(61);
  for (let i = 0; i < 6; i++) {
    const y = i * 22;
    g.fillStyle = i % 2 ? '#7a5a3a' : '#94714c';
    g.fillRect(0, y, 128, 20);
    g.strokeStyle = 'rgba(45,30,18,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, y + 20);
    g.lineTo(128, y + 20);
    g.stroke();
    g.strokeStyle = 'rgba(45,30,18,0.35)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(r() * 128, y + 3 + r() * 14);
      g.bezierCurveTo(r() * 128, y + 8, r() * 128, y + 12, r() * 128, y + 16);
      g.stroke();
    }
  }
}, { srgb: true });
texPlank.wrapS = texPlank.wrapT = THREE.RepeatWrapping;
texPlank.repeat.set(2, 2);

const texRoof = canvasTex(512, 128, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#cfe0e8');
  sky.addColorStop(0.55, '#e8dcc4');
  sky.addColorStop(1, '#d9b98a');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 128);
  const r = rng(71);
  for (let layer = 0; layer < 3; layer++) {
    const base = 74 + layer * 18;
    g.fillStyle = ['#a08d78', '#8a7866', '#6f6052'][layer];
    let x = -10;
    while (x < 522) {
      const w = 24 + r() * 34;
      const h = 10 + r() * 20;
      g.fillRect(x, base - h, w, h + 40);
      g.beginPath();
      g.moveTo(x - 3, base - h);
      g.lineTo(x + w / 2, base - h - 12 - r() * 8);
      g.lineTo(x + w + 3, base - h);
      g.closePath();
      g.fill();
      if (r() > 0.6) g.fillRect(x + w * 0.5, base - h - 18, 5, 12);
      x += w + 2;
    }
  }
}, { srgb: true });

const texSign = (text) => canvasTex(256, 64, (g) => {
  g.fillStyle = '#6b4d2e';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#3d2c1a';
  g.lineWidth = 6;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#f2e3c2';
  g.font = 'bold 30px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
}, { srgb: true });
const texSignBengkel = texSign('BENGKEL');

const texSmoke = canvasTex(64, 64, (g) => {
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(240,238,230,0.9)');
  grad.addColorStop(0.55, 'rgba(220,216,206,0.4)');
  grad.addColorStop(1, 'rgba(220,216,206,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
}, { srgb: true });

const texDust = canvasTex(64, 64, (g) => {
  const grad = g.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(180,150,110,0.8)');
  grad.addColorStop(0.6, 'rgba(150,120,85,0.35)');
  grad.addColorStop(1, 'rgba(150,120,85,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
}, { srgb: true });

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.95 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.95 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.6, metalness: 0.4 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb08d3f, roughness: 0.45, metalness: 0.6 }),
  brick: new THREE.MeshStandardMaterial({ color: 0xa5532f, roughness: 0.9 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x7d9a5e, roughness: 0.95, flatShading: true }),
  leafDark: new THREE.MeshStandardMaterial({ color: 0x4f6b3c, roughness: 0.95, flatShading: true }),
  cream: new THREE.MeshStandardMaterial({ color: 0xefe6d0, roughness: 0.9 }),
  sage: new THREE.MeshStandardMaterial({ color: 0x9db38a, roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.7 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x8f9496, roughness: 0.35, metalness: 0.7 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x232323, roughness: 1 }),
  glassPhys: new THREE.MeshPhysicalMaterial({ color: 0xcfe6ea, metalness: 0.1, roughness: 0.08, envMapIntensity: 1.4, transparent: true, opacity: 0.4 }),
  mud: new THREE.MeshStandardMaterial({ color: 0x6b543c, roughness: 1 }),
  pale: new THREE.MeshStandardMaterial({ color: 0xb0a894, roughness: 0.95 }),
  teal: new THREE.MeshStandardMaterial({ color: 0x2e7f86, roughness: 0.75 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.85 })
};
MAT.brick.map = texBrick;
MAT.mud.map = texMud;

const setA = new THREE.Group();
setA.position.x = 0;
group.add(setA);

const roadA = new THREE.Mesh(new THREE.PlaneGeometry(14, 46), new THREE.MeshStandardMaterial({ map: texCobble, roughness: 0.95 }));
roadA.rotation.x = -Math.PI / 2;
setA.add(roadA);

for (const s of [-1, 1]) {
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(3, 46), MAT.cream);
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(s * 8.5, 0.015, 0);
  setA.add(walk);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 46), MAT.sage);
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(s * 11.1, 0.01, 0);
  setA.add(grass);
}

const facadeMats = [texFacadeA1, texFacadeA2, texFacadeA3].map((tx) => new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }));
const winLitMat = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, emissive: 0xffb45a, emissiveIntensity: 1.1 });
const winDarkMat = new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: 0.8 });
const smokeMat = new THREE.MeshBasicMaterial({ map: texSmoke, transparent: true, opacity: 0.35, depthWrite: false });
const dustMat = new THREE.MeshBasicMaterial({ map: texDust, transparent: true, opacity: 0, depthWrite: false });

D.smokeA = new THREE.Group();
setA.add(D.smokeA);

for (const side of [-1, 1]) {
  for (let i = 0; i < 5; i++) {
    const z = -16 + i * 8;
    const h = 5 + (i % 3) * 0.75;
    const w = 6.4;
    const d = 3.4;
    const hx = side * 9;
    const hg = new THREE.Group();
    hg.position.set(hx, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), MAT.cream);
    body.position.y = h / 2;
    hg.add(body);
    const facade = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.5), facadeMats[(i + (side > 0 ? 1 : 0)) % 3]);
    facade.position.set(-side * (d / 2 + 0.02), h / 2, 0);
    facade.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    hg.add(facade);
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2 - 0.35, 0);
    shape.lineTo(d / 2 + 0.35, 0);
    shape.lineTo(0, 1.7);
    shape.closePath();
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }), MAT.brick);
    roof.position.set(0, h, -w / 2);
    hg.add(roof);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), MAT.brick);
    chim.position.set(side * 0.8, h + 1.4, -1.6);
    hg.add(chim);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.7), MAT.woodDark);
    door.position.set(-side * (d / 2 + 0.04), 0.85, 1.6);
    door.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    hg.add(door);
    setA.add(hg);
    const base = new THREE.Vector3(hx + side * 0.8, h + 2.0, z - 1.6);
    for (let s = 0; s < 6; s++) {
      const spr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), smokeMat.clone());
      spr.position.copy(base);
      spr.userData = { base: base.clone(), phase: s / 6 + i * 0.13, speed: 0.35 + s * 0.05, drift: (i % 2 ? 1 : -1) * 0.2 };
      D.smokeA.add(spr);
    }
  }
}

const backMat = new THREE.MeshBasicMaterial({ map: texRoof });
for (const z of [-26, 26]) {
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), backMat);
  bp.position.set(0, 7, z);
  if (z > 0) bp.rotation.y = Math.PI;
  setA.add(bp);
}

const silMat = new THREE.MeshStandardMaterial({ color: 0x6f6052, roughness: 1 });
for (const side of [-1, 1]) {
  for (let i = 0; i < 6; i++) {
    const z = -20 + i * 8;
    const hh = 4 + (i % 3);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3, hh, 5), silMat);
    b.position.set(side * 14, hh / 2, z);
    setA.add(b);
    const p = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2, 4), silMat);
    p.position.set(side * 14, hh + 1, z);
    p.rotation.y = Math.PI / 4;
    setA.add(p);
  }
}

const trunkKit = new Kit().def('trunk', new THREE.CylinderGeometry(0.11, 0.17, 1.8, 6), MAT.woodDark);
const leafKit = new Kit().def('leaf', new THREE.IcosahedronGeometry(0.9, 0), MAT.leaf);
const leafy = rng(81);
for (let i = 0; i < 10; i++) {
  const z = -21 + i * 4.6;
  const x = (i % 2 ? 1 : -1) * (10.4 + leafy() * 0.8);
  trunkKit.add('trunk', place(x, 0.9, z, 0, 1, 1, 1));
  leafKit.add('leaf', place(x, 2.15, z, leafy() * 3, 1 + leafy() * 0.3, 0.9 + leafy() * 0.4, 1 + leafy() * 0.3));
  leafKit.add('leaf', place(x + 0.5, 2.6, z + 0.3, leafy() * 3, 0.8, 0.8, 0.8));
  leafKit.add('leaf', place(x - 0.45, 2.45, z - 0.25, leafy() * 3, 0.7, 0.7, 0.7));
}
trunkKit.build(setA);
leafKit.build(setA);

const fenceA = new THREE.Group();
for (let i = 0; i <= 6; i++) {
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.14), MAT.woodDark);
  p.position.set(-6.5, 0.7, 14 + i);
  fenceA.add(p);
}
for (const y of [0.45, 1.05]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 6.2), MAT.wood);
  rail.position.set(-6.5, y, 17);
  fenceA.add(rail);
}
setA.add(fenceA);

const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc46a, emissiveIntensity: 1.3 });
for (let i = 0; i < 4; i++) {
  const z = -15 + i * 10;
  const side = i % 2 ? 1 : -1;
  const lamp = new THREE.Group();
  lamp.position.set(side * 6.4, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.4, 8), MAT.iron);
  pole.position.y = 1.7;
  lamp.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), MAT.iron);
  arm.position.set(0, 3.35, -0.35 * side);
  lamp.add(arm);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), lanternMat);
  lantern.position.set(0, 3.1, -0.72 * side);
  lamp.add(lantern);
  setA.add(lamp);
}

D.walkersA = [];
const walkerLooks = [
  { shirt: 0x9db38a, pants: 0x4a3b2a },
  { shirt: 0xc23b2a, pants: 0x2f2a24 },
  { shirt: 0x7f9fb8, pants: 0x3d3a33 },
  { shirt: 0xd9a441, pants: 0x4a3b2a },
  { shirt: 0xefe6d0, pants: 0x6b543c }
];
for (let i = 0; i < 5; i++) {
  const w = fig(walkerLooks[i]);
  const side = i % 2 ? 1 : -1;
  const z0 = -18 + i * 7;
  w.position.set(side * (8.1 + (i % 2) * 0.6), -0.1, z0);
  w.rotation.y = side > 0 ? Math.PI : 0;
  w.userData = { ...w.userData, z0, v: 0.9 + i * 0.06, phase: i * 1.3, x: side * 8.4 };
  D.walkersA.push(w);
  setA.add(w);
}

const makeDraisWheel = () => {
  const spin = new THREE.Group();
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 18), MAT.woodDark);
  torus.rotation.y = Math.PI / 2;
  spin.add(torus);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8), MAT.iron);
  hub.rotation.z = Math.PI / 2;
  spin.add(hub);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), MAT.wood);
    sp.rotation.x = (i / 8) * Math.PI * 2;
    spin.add(sp);
  }
  return spin;
};

D.draisine = new THREE.Group();
D.draisine.position.set(0, 0, 0);
group.add(D.draisine);
D.draisWheelF = makeDraisWheel();
D.draisWheelF.position.set(0, 0.44, 0.82);
D.draisWheelR = makeDraisWheel();
D.draisWheelR.position.set(0, 0.44, -0.82);
D.draisine.add(D.draisWheelF, D.draisWheelR);

const draisPath = [
  new THREE.Vector3(0, 0.44, -0.82),
  new THREE.Vector3(0, 0.78, -0.45),
  new THREE.Vector3(0, 0.86, 0.05),
  new THREE.Vector3(0, 0.62, 0.55),
  new THREE.Vector3(0, 0.44, 0.82)
];
for (let i = 0; i < draisPath.length - 1; i++) {
  D.draisine.add(tube(draisPath[i], draisPath[i + 1], 0.05, MAT.wood));
}

const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 6), MAT.iron);
stem.position.set(0, 1.02, 0.62);
D.draisine.add(stem);
const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), MAT.iron);
bar.rotation.z = Math.PI / 2;
bar.position.set(0, 1.2, 0.62);
D.draisine.add(bar);

const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 6), MAT.iron);
post.position.set(0, 0.86, -0.15);
D.draisine.add(post);
const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.42), MAT.red);
saddle.position.set(0, 1.02, -0.15);
D.draisine.add(saddle);

D.riderA = fig({ shirt: 0x9db38a, pants: 0x4a3b2a, skin: 0xe8b08a });
D.riderA.position.set(0, 0.18, -0.15);
D.riderA.rotation.x = -0.08;
D.riderA.userData.legL.rotation.x = -1.15;
D.riderA.userData.legR.rotation.x = -1.05;
D.riderA.userData.armL.rotation.x = -1.0;
D.riderA.userData.armR.rotation.x = -1.0;
D.draisine.add(D.riderA);

D.walkerGauge = fig({ shirt: 0xd9a441, pants: 0x3d3a33 });
D.walkerGauge.position.set(-2.5, -0.1, -2);
D.walkerGauge.rotation.y = Math.PI;
D.walkerGauge.userData = { ...D.walkerGauge.userData, z0: -2, v: 1.05, phase: 0.4 };
setA.add(D.walkerGauge);

const setB = new THREE.Group();
setB.position.x = 120;
group.add(setB);

const yard = new THREE.Mesh(new THREE.PlaneGeometry(20, 36), new THREE.MeshStandardMaterial({ color: 0xcbb489, map: texMud, roughness: 1 }));
yard.rotation.x = -Math.PI / 2;
setB.add(yard);

const wallH = 3;
const wallT = 0.45;
const addWallB = (x, z, w, d) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), MAT.brick);
  m.position.set(x, wallH / 2, z);
  setB.add(m);
};
addWallB(-10, 0, wallT, 36);
addWallB(10, 0, wallT, 36);
addWallB(0, 18, 20, wallT);
addWallB(-6.5, -18, 7, wallT);
addWallB(6.5, -18, 7, wallT);
const lintel = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, wallT), MAT.woodDark);
lintel.position.set(0, 3.25, -18);
setB.add(lintel);

for (const s of [-1, 1]) {
  const postG = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), MAT.woodDark);
  postG.position.set(s * 2.6, 1.7, -18);
  setB.add(postG);
  const door = new THREE.Group();
  door.position.set(s * 2.45, 0, -18);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 0.12), MAT.wood);
  panel.position.set(-s * 1.15, 1.25, 0);
  door.add(panel);
  for (let i = 0; i < 3; i++) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.14), MAT.woodDark);
    brace.position.set(-s * 1.15, 0.45 + i * 0.8, 0.02);
    door.add(brace);
  }
  door.rotation.y = s * 1.15;
  setB.add(door);
}

const backB = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshBasicMaterial({ map: texRoof }));
backB.position.set(0, 6, -20);
setB.add(backB);

const veloBike = bike({ frame: MAT.woodDark, wheelR: 0.45, tire: MAT.rubber });
D.velo = veloBike.group;
D.veloWheelF = veloBike.wheelF;
D.veloWheelR = veloBike.wheelR;
D.veloCrank = veloBike.crank;
D.veloWheelF.scale.setScalar(0.55 / 0.45);
D.velo.position.set(120, 0, -14);
group.add(D.velo);
const veloPedal = new THREE.Group();
for (const s of [-1, 1]) {
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), MAT.iron);
  arm.position.set(0, s * 0.16, 0);
  veloPedal.add(arm);
  const pd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.12), MAT.woodDark);
  pd.position.set(0, s * 0.32, 0.04);
  veloPedal.add(pd);
}
D.veloWheelF.add(veloPedal);

D.pfMove = new THREE.Group();
D.pfMove.position.set(120, 0, -12);
group.add(D.pfMove);
D.pfPivot = new THREE.Group();
D.pfMove.add(D.pfPivot);
D.pfWheelScale = new THREE.Group();
D.pfPivot.add(D.pfWheelScale);
D.pfWheelF = new THREE.Group();
D.pfWheelF.position.set(0, 1, 0);
D.pfWheelScale.add(D.pfWheelF);
const pfRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 40), MAT.iron);
pfRim.rotation.y = Math.PI / 2;
D.pfWheelF.add(pfRim);
const pfHub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), MAT.iron);
pfHub.rotation.z = Math.PI / 2;
D.pfWheelF.add(pfHub);
for (let i = 0; i < 16; i++) {
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2, 0.02), MAT.steel);
  spoke.rotation.x = (i / 16) * Math.PI * 2;
  D.pfWheelF.add(spoke);
}
const pfCrank = new THREE.Group();
for (const s of [-1, 1]) {
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), MAT.iron);
  arm.position.set(0, s * 0.14, 0);
  pfCrank.add(arm);
  const pd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), MAT.woodDark);
  pd.position.set(0, s * 0.28, 0.05);
  pfCrank.add(pd);
}
D.pfWheelF.add(pfCrank);

D.pfWheelR = new THREE.Group();
D.pfWheelR.position.set(0, 0.22, -1.05);
D.pfPivot.add(D.pfWheelR);
const rr = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 20), MAT.rubber);
rr.rotation.y = Math.PI / 2;
D.pfWheelR.add(rr);
const rh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 6), MAT.iron);
rh.rotation.z = Math.PI / 2;
D.pfWheelR.add(rh);
for (let i = 0; i < 8; i++) {
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.42, 0.015), MAT.steel);
  sp.rotation.x = (i / 8) * Math.PI * 2;
  D.pfWheelR.add(sp);
}

const pfFrame = new THREE.Group();
D.pfPivot.add(pfFrame);
pfFrame.add(tube(new THREE.Vector3(0, 0.22, -1.05), new THREE.Vector3(0, 1.35, -0.42), 0.045, MAT.iron));
pfFrame.add(tube(new THREE.Vector3(0, 0.08, 0.02), new THREE.Vector3(0, 1.55, 0.02), 0.04, MAT.iron));
const pfBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), MAT.iron);
pfBar.rotation.z = Math.PI / 2;
pfBar.position.set(0, 1.55, 0.02);
pfFrame.add(pfBar);
const pfSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.38), MAT.red);
pfSaddle.position.set(0, 1.38, -0.42);
pfFrame.add(pfSaddle);

D.riderB = fig({ shirt: 0x7f9fb8, pants: 0x3d3a33, skin: 0xe8b08a });
D.riderB.position.set(0, 0.53, -0.42);
D.riderB.userData.legL.rotation.x = -1.0;
D.riderB.userData.legR.rotation.x = -0.9;
D.riderB.userData.armL.rotation.x = -1.1;
D.riderB.userData.armR.rotation.x = -1.1;
D.pfPivot.add(D.riderB);

const rockB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), MAT.stone);
rockB.scale.set(0.9, 0.42, 0.7);
rockB.position.set(0, 0.18, 13.05);
setB.add(rockB);
for (let i = 0; i < 3; i++) {
  const small = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), MAT.stone);
  small.position.set(-0.7 - i * 0.35, 0.1, 12.3 + i * 0.3);
  setB.add(small);
}

D.dustB = new THREE.Group();
D.dustB.position.set(120, 0.15, 12.48);
group.add(D.dustB);
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), dustMat.clone());
  m.userData = { phase: i / 10, dir: (i % 2 ? 1 : -1), speed: 0.6 + (i % 5) * 0.12, lift: 0.5 + (i % 3) * 0.2 };
  D.dustB.add(m);
}

const balePositions = [[1.8, 0.55, 10.5], [3.0, 0.55, 10.9], [2.4, 1.5, 10.7]];
for (const [bx, by, bz] of balePositions) {
  const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0xd9b84a, roughness: 1 }));
  bale.rotation.z = Math.PI / 2;
  bale.position.set(bx, by, bz);
  setB.add(bale);
}

const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.2, 8), MAT.iron);
flagPole.position.set(-6.5, 2.1, -4);
setB.add(flagPole);
D.flagB = [];
for (let i = 0; i < 5; i++) {
  const seg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.42).translate(0.25, 0, 0),
    new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc23b2a : 0xd9a441, side: THREE.DoubleSide, roughness: 0.9 })
  );
  seg.position.set(-6.5 + i * 0.48, 3.8, -4);
  seg.userData = { phase: i * 0.5 };
  D.flagB.push(seg);
  setB.add(seg);
}

const signB = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: texSignBengkel, roughness: 0.9 }));
signB.position.set(-5.5, 2.1, -17.72);
setB.add(signB);

const crateB = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), MAT.wood);
crateB.position.set(-7.5, 0.4, -12);
setB.add(crateB);
const barrelB = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 10), MAT.woodDark);
barrelB.position.set(-8.2, 0.55, -9.5);
setB.add(barrelB);
for (const y of [0.25, 0.85]) {
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 4, 12), MAT.iron);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(-8.2, y, -9.5);
  setB.add(hoop);
}
const spareWheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 20), MAT.rubber);
spareWheel.position.set(8.8, 0.58, -8);
spareWheel.rotation.y = Math.PI / 2 - 0.3;
setB.add(spareWheel);

D.mechB = fig({ shirt: 0xd9a441, pants: 0x4a3b2a, skin: 0xd8a07a });
D.mechB.position.set(-1.6, -0.1, -7.5);
D.mechB.rotation.y = 0.8;
setB.add(D.mechB);

const rackB = new THREE.Group();
rackB.position.set(-8.5, 0, 8.5);
for (const s of [-1, 1]) {
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), MAT.woodDark);
  postR.position.set(s * 1.1, 1.1, 0);
  rackB.add(postR);
}
const beamR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), MAT.wood);
beamR.position.y = 2.0;
rackB.add(beamR);
for (let i = 0; i < 3; i++) {
  const tool = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0 + i * 0.2, 0.06), MAT.iron);
  tool.position.set(-0.7 + i * 0.7, 1.4, 0);
  tool.rotation.z = 0.1 * (i - 1);
  rackB.add(tool);
}
setB.add(rackB);
// ---- SET C: Coventry workshop 1885 (orchestrator-written fallback) ----
{
  const setC = new THREE.Group();
  setC.position.x = 240;
  group.add(setC);

  const floorC = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: texPlank, roughness: 0.9 }));
  floorC.rotation.x = -Math.PI / 2;
  setC.add(floorC);
  const wallMatC = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.95 });
  const backWallC = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 0.3), wallMatC);
  backWallC.position.set(0, 2.25, 6);
  setC.add(backWallC);
  const rightWallC = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 12), wallMatC);
  rightWallC.position.set(8, 2.25, 0);
  setC.add(rightWallC);
  // left wall with a big window opening (two segments + lintel)
  const lw1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 3.4), wallMatC);
  lw1.position.set(-8, 2.25, -4.3);
  setC.add(lw1);
  const lw2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 3.4), wallMatC);
  lw2.position.set(-8, 2.25, 4.3);
  setC.add(lw2);
  const lwTop = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 5.2), wallMatC);
  lwTop.position.set(-8, 3.95, 0);
  setC.add(lwTop);
  const lwBot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 5.2), wallMatC);
  lwBot.position.set(-8, 0.25, 0);
  setC.add(lwBot);
  const gardenC = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ color: 0x9db38a }));
  gardenC.rotation.y = Math.PI / 2;
  gardenC.position.set(-11, 2.0, 0);
  setC.add(gardenC);
  const gardenTreeC = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), MAT.leaf);
  gardenTreeC.position.set(-10.4, 2.4, -2);
  setC.add(gardenTreeC);
  // roof beams
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.22, 0.3), MAT.woodDark);
    beam.position.set(0, 4.4, -4.5 + i * 3);
    setC.add(beam);
  }
  // dressing (>=12): workbench, wheel rack, hanging chains, stools, crate, sketch board,
  // hanging lamp, ladder, barrel, pump, cloth, half-built bike, ROVER sign
  const benchC = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.1), MAT.wood);
  benchC.position.set(3.4, 0.95, 4.6);
  setC.add(benchC);
  for (const bx of [-1.5, 1.5]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.9), MAT.woodDark);
    leg.position.set(3.4 + bx, 0.45, 4.6);
    setC.add(leg);
  }
  const rackC = new THREE.Group();
  rackC.position.set(6.8, 0, 5.2);
  for (let i = 0; i < 6; i++) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 18), MAT.steel);
    rim.position.set(-1.1 + i * 0.44, 0.36, 0);
    rim.rotation.y = 0.25;
    rackC.add(rim);
  }
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.1), MAT.woodDark);
  rackBar.position.y = 0.75;
  rackC.add(rackBar);
  setC.add(rackC);
  for (let i = 0; i < 3; i++) {
    const chain = new THREE.Group();
    chain.position.set(-3 + i * 1.4, 4.35, 5.4);
    for (let k = 0; k < 7; k++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 4, 8), MAT.iron);
      link.position.y = -0.12 * k;
      link.rotation.y = (k % 2) * Math.PI / 2;
      chain.add(link);
    }
    setC.add(chain);
  }
  for (const sx of [-4.5, 5.6]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.55, 8), MAT.wood);
    stool.position.set(sx, 0.28, 3.4);
    setC.add(stool);
  }
  const crateC = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), MAT.wood);
  crateC.position.set(-5.8, 0.35, 4.8);
  setC.add(crateC);
  const sketchC = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), new THREE.MeshStandardMaterial({ color: 0xf7f3e8, roughness: 0.9 }));
  sketchC.position.set(2.2, 2.2, 5.82);
  sketchC.rotation.y = Math.PI;
  setC.add(sketchC);
  const lampC = new THREE.Group();
  lampC.position.set(0, 4.35, 0);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 10, 1, true), MAT.brass);
  lampShade.position.y = -0.5;
  lampC.add(lampShade);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe2ae, emissive: 0xffc46a, emissiveIntensity: 1.5 }));
  lampBulb.position.y = -0.62;
  lampC.add(lampBulb);
  setC.add(lampC);
  const ladderC = new THREE.Group();
  ladderC.position.set(7.4, 0, -3);
  ladderC.rotation.z = -0.22;
  for (const lx of [-0.25, 0.25]) {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.6, 0.07), MAT.wood);
    railL.position.set(lx, 1.8, 0);
    ladderC.add(railL);
  }
  for (let i = 0; i < 5; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), MAT.wood);
    rung.position.y = 0.4 + i * 0.7;
    ladderC.add(rung);
  }
  setC.add(ladderC);
  const barrelC = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 10), MAT.woodDark);
  barrelC.position.set(-6.6, 0.53, -4.4);
  setC.add(barrelC);
  const pumpC = new THREE.Group();
  pumpC.position.set(4.9, 0, 2.2);
  const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.8, 8), MAT.iron);
  pumpBody.position.y = 0.4;
  pumpC.add(pumpBody);
  const pumpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 10), MAT.iron);
  pumpBase.position.y = 0.05;
  pumpC.add(pumpBase);
  setC.add(pumpC);
  const clothC = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45, 4, 3), MAT.red);
  clothC.position.set(2.6, 1.1, 4.35);
  clothC.rotation.x = -0.4;
  setC.add(clothC);
  const halfBike = bike({ frame: 0x7f9fb8, wheelR: 0.34, tire: 0x232323 });
  halfBike.group.position.set(-6.9, 0.1, 1.8);
  halfBike.group.rotation.y = Math.PI / 2;
  halfBike.group.rotation.z = 0.16;
  setC.add(halfBike.group);
  const roverSign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({ map: texSign('ROVER'), roughness: 0.9 }));
  roverSign.position.set(-2.5, 3.4, 5.82);
  roverSign.rotation.y = Math.PI;
  setC.add(roverSign);

  // safety bicycle on stand, facing -Z (toward the open front)
  const safety = bike({ frame: 0x2e4a66, wheelR: 0.34, tire: 0x232323 });
  D.safetyStand = safety.group;
  D.safetyStand.position.set(0, 0.32, 0);
  D.safetyStand.rotation.y = Math.PI;
  setC.add(D.safetyStand);
  const standC = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 1.5), MAT.woodDark);
  standC.position.set(0, 0.16, 0);
  setC.add(standC);
  D.crankC = safety.crank;
  D.wheelC = safety.wheelR;
  D.chainring = new THREE.Group();
  D.chainring.position.set(0.07, 0.34, 0);
  const ringDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), MAT.brass);
  ringDisc.rotation.z = Math.PI / 2;
  D.chainring.add(ringDisc);
  for (let i = 0; i < 12; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.05), MAT.brass);
    const a = (i / 12) * Math.PI * 2;
    tooth.position.set(0, Math.cos(a) * 0.125, Math.sin(a) * 0.125);
    D.chainring.add(tooth);
  }
  safety.group.add(D.chainring);
  D.cogC = new THREE.Group();
  D.cogC.position.set(0.07, 0.34, -0.62);
  const cogDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), MAT.steel);
  cogDisc.rotation.z = Math.PI / 2;
  D.cogC.add(cogDisc);
  safety.group.add(D.cogC);
  const chainMatC = MAT.iron;
  safety.group.add(tube(new THREE.Vector3(0.07, 0.45, 0), new THREE.Vector3(0.07, 0.385, -0.62), 0.012, chainMatC));
  safety.group.add(tube(new THREE.Vector3(0.07, 0.23, 0), new THREE.Vector3(0.07, 0.295, -0.62), 0.012, chainMatC));

  // tyre press test rig at local (-3, 0, 3) -> world (237, 0, 3)
  const rigC = new THREE.Group();
  rigC.position.set(-3, 0, 3);
  setC.add(rigC);
  const rigBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.8), MAT.woodDark);
  rigBase.position.y = 0.06;
  rigC.add(rigBase);
  const mkTestWheel = (x, r, mat) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 20), mat);
    w.rotation.y = Math.PI / 2;
    w.position.set(x, r + 0.1, 0);
    rigC.add(w);
    return w;
  };
  D.tireSolid = mkTestWheel(-0.6, 0.3, MAT.rubber);
  D.tireAir = mkTestWheel(0.6, 0.3, new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.85 }));
  D.pedalPlate = new THREE.Group();
  D.pedalPlate.position.set(0, 0.85, 0);
  D.pedalPlate.userData = { y0: 0.85 };
  const plateMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.5), MAT.iron);
  D.pedalPlate.add(plateMesh);
  for (const px of [-0.6, 0.6]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), MAT.steel);
    rod.position.set(px, 0.3, 0);
    D.pedalPlate.add(rod);
  }
  rigC.add(D.pedalPlate);
  for (const px of [-1.05, 1.05]) {
    const postT = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.3, 0.09), MAT.woodDark);
    postT.position.set(px, 0.65, 0);
    rigC.add(postT);
  }

  D.starley = fig({ shirt: 0xefe6d0, pants: 0x4a3b2a });
  D.starley.position.set(1.8, -0.1, 1.6);
  D.starley.rotation.y = -2.2;
  setC.add(D.starley);

  // front yard for the balance run (z -6..-20)
  const yardC = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), new THREE.MeshStandardMaterial({ color: 0xa89468, roughness: 1 }));
  yardC.rotation.x = -Math.PI / 2;
  yardC.position.set(0, -0.01, -13.5);
  setC.add(yardC);
  for (let i = 0; i < 6; i++) {
    const fp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), MAT.woodDark);
    fp.position.set(-7.5 + i * 3, 0.5, -19.6);
    setC.add(fp);
  }
  const yardTree = new THREE.Group();
  yardTree.position.set(-6.5, 0, -11);
  const yt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.0, 6), MAT.woodDark);
  yt.position.y = 1.0;
  yardTree.add(yt);
  const yl = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), MAT.leaf);
  yl.position.y = 2.7;
  yardTree.add(yl);
  setC.add(yardTree);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x5f7a48, roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 3.4), hedgeMat);
    hedge.position.set(-9.6, 0.65, -8 - i * 3.2);
    setC.add(hedge);
  }
  const wallYard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 15), MAT.stone);
  wallYard.position.set(9.6, 0.55, -13.5);
  setC.add(wallYard);
  const yardBack = new THREE.Mesh(new THREE.PlaneGeometry(34, 11), new THREE.MeshBasicMaterial({ color: 0xa8b39a }));
  yardBack.position.set(0, 5.5, -24);
  setC.add(yardBack);
  const yardTree2 = yardTree.clone();
  yardTree2.position.set(7.8, 0, -16);
  setC.add(yardTree2);
  const yardTree3 = yardTree.clone();
  yardTree3.scale.setScalar(1.7);
  yardTree3.position.set(-9.2, 0, -6);
  setC.add(yardTree3);
  const yardTree4 = yardTree.clone();
  yardTree4.scale.setScalar(1.5);
  yardTree4.position.set(-9.4, 0, -15);
  setC.add(yardTree4);

  // riderless balance bike: outer group moved by applyFrame, lean subgroup inside
  const balOuter = new THREE.Group();
  balOuter.position.set(0, 0, -18);
  setC.add(balOuter);
  D.balLean = new THREE.Group();
  balOuter.add(D.balLean);
  const balBikeObj = bike({ frame: 0x8a3324, wheelR: 0.34, tire: 0x232323 });
  balBikeObj.group.rotation.y = Math.PI;
  D.balLean.add(balBikeObj.group);
  D.balBike = { group: balOuter, wheelF: balBikeObj.wheelF, wheelR: balBikeObj.wheelR, crank: balBikeObj.crank };
}

// ---- SET D: the world without bicycles (orchestrator-written fallback) ----
{
  const setD = new THREE.Group();
  setD.position.x = 360;
  group.add(setD);

  const baseD = new THREE.Mesh(new THREE.PlaneGeometry(44, 52), MAT.pale);
  baseD.rotation.x = -Math.PI / 2;
  baseD.position.y = -0.02;
  setD.add(baseD);
  const roadD = new THREE.Mesh(new THREE.PlaneGeometry(14, 46), new THREE.MeshStandardMaterial({ map: texMud, color: 0xa89880, roughness: 0.62 }));
  roadD.rotation.x = -Math.PI / 2;
  setD.add(roadD);
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.05, metalness: 0.3 });
  for (const [px, pz, pr] of [[-3, -8, 1.6], [2.5, 3, 2.1], [-1.5, 12, 1.4], [4, -15, 1.2], [-4.5, -1, 1.1]]) {
    const pud = new THREE.Mesh(new THREE.CircleGeometry(pr, 14), puddleMat);
    pud.rotation.x = -Math.PI / 2;
    pud.position.set(px, 0.012, pz);
    setD.add(pud);
  }
  const paleFacadeMats = [facadeTex(91, 0), facadeTex(92, 1), facadeTex(93, 2)].map((tx) => new THREE.MeshStandardMaterial({ map: tx, color: 0x9a958c, roughness: 1 }));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -16 + i * 8;
      const h = 5 + (i % 3) * 0.75;
      const hg = new THREE.Group();
      hg.position.set(side * 9, 0, z);
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, h, 6.4), MAT.pale);
      body.position.y = h / 2;
      hg.add(body);
      const facade = new THREE.Mesh(new THREE.PlaneGeometry(6.1, h - 0.5), paleFacadeMats[(i + (side > 0 ? 1 : 0)) % 3]);
      facade.position.set(-side * 1.72, h / 2, 0);
      facade.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      hg.add(facade);
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-2.05, 0);
      roofShape.lineTo(2.05, 0);
      roofShape.lineTo(0, 1.6);
      roofShape.closePath();
      const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 6.4, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x7a7264, roughness: 1 }));
      roof.position.set(0, h, -3.2);
      hg.add(roof);
      setD.add(hg);
    }
  }
  const backD = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), new THREE.MeshBasicMaterial({ color: 0x8d8578 }));
  backD.position.set(0, 7.5, -26);
  setD.add(backD);
  const backD2 = backD.clone();
  backD2.position.z = 26;
  backD2.rotation.y = Math.PI;
  setD.add(backD2);
  for (const sx of [-24, 24]) {
    const sideBack = new THREE.Mesh(new THREE.PlaneGeometry(52, 15), new THREE.MeshBasicMaterial({ color: 0x8d8578 }));
    sideBack.position.set(sx, 7.5, 0);
    sideBack.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    setD.add(sideBack);
  }

  // cart + horse at local (6, 0, -2) -> world (366, 0, -2), facing -Z
  const cartRoot = new THREE.Group();
  cartRoot.position.set(6, 0, -2);
  setD.add(cartRoot);
  D.cartRock = new THREE.Group();
  D.cartRock.position.set(0, 0.55, 0);
  cartRoot.add(D.cartRock);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 2.4), MAT.wood);
  bed.position.y = 0.35;
  D.cartRock.add(bed);
  for (const sx of [-0.88, 0.88]) {
    const sideBoard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.4), MAT.woodDark);
    sideBoard.position.set(sx, 0.72, 0);
    D.cartRock.add(sideBoard);
  }
  const sackD = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 6), MAT.pale);
  sackD.scale.set(1, 0.75, 1.25);
  sackD.position.set(0, 0.75, 0.4);
  D.cartRock.add(sackD);
  const mkCartWheel = (x) => {
    const w = new THREE.Group();
    w.position.set(x, 0, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 16), MAT.woodDark);
    rim.rotation.y = Math.PI / 2;
    w.add(rim);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.04), MAT.wood);
      sp.rotation.x = (i / 6) * Math.PI;
      w.add(sp);
    }
    D.cartRock.add(w);
    return w;
  };
  D.cartWheelL = mkCartWheel(-0.95);
  D.cartWheelR = mkCartWheel(0.95);
  for (const sx of [-0.3, 0.3]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), MAT.woodDark);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(sx, 0.62, -2.2);
    cartRoot.add(shaft);
  }
  const horse = new THREE.Group();
  horse.position.set(6, 0, -5.1);
  setD.add(horse);
  const horseMat = new THREE.MeshStandardMaterial({ color: 0x6e5136, roughness: 0.95 });
  const hBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.85, 4, 8), horseMat);
  hBody.rotation.x = Math.PI / 2;
  hBody.position.y = 1.12;
  horse.add(hBody);
  for (const [lx, lz] of [[-0.2, -0.42], [0.2, -0.42], [-0.2, 0.42], [0.2, 0.42]]) {
    const legH = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 1.05, 6), horseMat);
    legH.position.set(lx, 0.53, lz);
    horse.add(legH);
  }
  D.horseHead = new THREE.Group();
  D.horseHead.position.set(0, 1.32, -0.62);
  horse.add(D.horseHead);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.62, 6), horseMat);
  neck.position.set(0, 0.18, -0.16);
  neck.rotation.x = 0.7;
  D.horseHead.add(neck);
  const headH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.52), horseMat);
  headH.position.set(0, 0.42, -0.42);
  headH.rotation.x = 0.5;
  D.horseHead.add(headH);
  for (const ex of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), horseMat);
    ear.position.set(ex, 0.62, -0.28);
    D.horseHead.add(ear);
  }

  // woman at the doorstep (house face x local -7.3) and window silhouette
  const doorD = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.8), MAT.woodDark);
  doorD.position.set(-7.28, 0.9, 8);
  doorD.rotation.y = Math.PI / 2;
  setD.add(doorD);
  D.womanD = fig({ shirt: 0x8a7a68, pants: 0x5a4a3a, dress: true });
  D.womanD.position.set(-5.8, -0.1, 8);
  D.womanD.rotation.y = Math.PI / 2;
  setD.add(D.womanD);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshStandardMaterial({ color: 0x554a33, emissive: 0xffc98a, emissiveIntensity: 1.6 }));
  winGlow.position.set(7.28, 2.2, 10);
  winGlow.rotation.y = -Math.PI / 2;
  setD.add(winGlow);
  D.womanWin = fig({ shirt: 0x2b2620, pants: 0x2b2620, skin: 0x2b2620, dress: true });
  D.womanWin.position.set(6.9, 0.72, 10);
  D.womanWin.rotation.y = -Math.PI / 2;
  setD.add(D.womanWin);

  // clock workshop on the +X row at z=14
  const shopSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({ map: texSign('BENGKEL JAM'), roughness: 0.95 }));
  shopSign.position.set(7.25, 2.6, 14);
  shopSign.rotation.y = -Math.PI / 2;
  setD.add(shopSign);
  const tableD = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 2.0), MAT.wood);
  tableD.position.set(5.6, 0.8, 14);
  setD.add(tableD);
  for (const tx of [-0.4, 0.4]) {
    const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), MAT.woodDark);
    tLeg.position.set(5.6 + tx, 0.4, 13.3);
    setD.add(tLeg);
    const tLeg2 = tLeg.clone();
    tLeg2.position.z = 14.7;
    setD.add(tLeg2);
  }
  const clockTower = new THREE.Group();
  clockTower.position.set(5.6, 0.86, 14);
  const ctBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.72, 0.34), MAT.woodDark);
  ctBody.position.y = 0.36;
  clockTower.add(ctBody);
  const ctFace = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), MAT.cream);
  ctFace.position.set(-0.18, 0.52, 0);
  ctFace.rotation.y = -Math.PI / 2;
  clockTower.add(ctFace);
  setD.add(clockTower);
  D.brother1 = fig({ shirt: 0x7a7264, pants: 0x4a4238 });
  D.brother1.position.set(5.0, -0.1, 13.1);
  D.brother1.rotation.y = Math.PI / 2;
  setD.add(D.brother1);
  D.brother2 = fig({ shirt: 0x8d8578, pants: 0x4a4238 });
  D.brother2.position.set(5.0, -0.1, 14.9);
  D.brother2.rotation.y = Math.PI / 2;
  setD.add(D.brother2);
  D.glider = new THREE.Group();
  D.glider.position.set(7.15, 1.9, 14.2);
  const gWing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.3), MAT.pale);
  D.glider.add(gWing);
  const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 6), MAT.pale);
  gBody.rotation.z = Math.PI / 2;
  D.glider.add(gBody);
  const gTail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.3), MAT.pale);
  gTail.position.x = 0;
  gTail.position.z = 0;
  gTail.position.y = 0.1;
  D.glider.add(gTail);
  setD.add(D.glider);

  // paper plane (thrown by brother1)
  D.plane = new THREE.Group();
  const planeMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.9, side: THREE.DoubleSide });
  const pBody = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.46, 4), planeMat);
  pBody.rotation.x = -Math.PI / 2;
  pBody.scale.set(1, 1, 0.45);
  D.plane.add(pBody);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.34), planeMat);
    wing.position.set(s * 0.13, 0.03, 0.04);
    wing.rotation.z = s * 0.5;
    wing.rotation.y = s * 0.25;
    D.plane.add(wing);
  }
  D.plane.position.set(5.5, 1.6, 14);
  setD.add(D.plane);

  // load-carrying walkers
  D.walkersD = [];
  for (let i = 0; i < 2; i++) {
    const w = fig({ shirt: i ? 0x8d8578 : 0x7a7264, pants: 0x4a4238 });
    const bundle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.3), MAT.pale);
    bundle.position.set(0, 1.25, -0.3);
    w.add(bundle);
    w.position.set(-2 + i * 1.2, -0.1, -14 + i * 16);
    w.userData = { ...w.userData, z0: -14 + i * 16, v: 0.7, phase: i * 9.0, range: 30 };
    D.walkersD.push(w);
    setD.add(w);
  }

  // laundry line
  D.laundry = new THREE.Group();
  setD.add(D.laundry);
  for (const lz of [-6, 2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), MAT.woodDark);
    pole.position.set(-4, 1.3, lz);
    D.laundry.add(pole);
  }
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 8, 4), MAT.iron);
  line.rotation.x = Math.PI / 2;
  line.position.set(-4, 2.45, -2);
  D.laundry.add(line);
  for (let i = 0; i < 4; i++) {
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.0, 3, 3), new THREE.MeshStandardMaterial({ color: [0xb0a894, 0x9a8f7c, 0x8d8578, 0xa89e88][i], side: THREE.DoubleSide, roughness: 1 }));
    cloth.geometry.translate(0, -0.5, 0);
    cloth.position.set(-4, 2.45, -5 + i * 1.9);
    D.laundry.add(cloth);
  }

  // crows on a roof
  const mkCrow = (x, y, z) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    const cb = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 3, 6), MAT.iron);
    cb.rotation.x = Math.PI / 2;
    cb.position.y = 0.16;
    c.add(cb);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 6), MAT.iron);
    ch.position.set(0, 0.3, -0.2);
    c.add(ch);
    c.userData = { head: ch };
    setD.add(c);
    return c;
  };
  D.crow = mkCrow(8.6, 7.5, 4);
  mkCrow(8.6, 7.5, 5.1);
}
{
  const setE = new THREE.Group();
  setE.position.x = 480;
  group.add(setE);

  const baseE = new THREE.Mesh(new THREE.BoxGeometry(50, 0.2, 44), new THREE.MeshStandardMaterial({ color: 0x6d6a60, roughness: 1 }));
  baseE.position.set(-8, -0.11, 0);
  setE.add(baseE);

  const rE = rng(4801);
  const texAsphaltE = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#303436';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = rE() * w;
      const y = rE() * h;
      const s = 0.6 + rE() * 1.8;
      c.fillStyle = rE() > 0.5 ? '#3b4042' : '#25292b';
      c.fillRect(x, y, s, s);
    }
  }, { srgb: true });
  texAsphaltE.wrapS = texAsphaltE.wrapT = THREE.RepeatWrapping;
  texAsphaltE.repeat.set(4, 10);

  const matAsphaltE = new THREE.MeshStandardMaterial({ map: texAsphaltE, roughness: 0.96, metalness: 0.02 });
  const roadE = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), matAsphaltE);
  roadE.rotation.x = -Math.PI / 2;
  setE.add(roadE);

  const texLaneE = canvasTex(64, 256, (c, w, h) => {
    c.fillStyle = '#c23b2a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f7f3e8';
    for (let y = 6; y < h; y += 40) c.fillRect(w * 0.44, y, w * 0.12, 22);
  }, { srgb: true });
  texLaneE.wrapT = THREE.RepeatWrapping;
  texLaneE.repeat.set(1, 8);
  const laneE = new THREE.Mesh(new THREE.PlaneGeometry(3, 40), new THREE.MeshStandardMaterial({ map: texLaneE, roughness: 0.9 }));
  laneE.rotation.x = -Math.PI / 2;
  laneE.position.set(5.5, 0.012, 0);
  setE.add(laneE);

  const matWalkE = new THREE.MeshStandardMaterial({ color: 0xb7b1a3, roughness: 0.9 });
  for (const sx of [-8.9, 8.9]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 40), matWalkE);
    sw.position.set(sx, 0.06, 0);
    setE.add(sw);
  }
  const curbMatE = new THREE.MeshStandardMaterial({ color: 0xd8d3c5, roughness: 0.8 });
  for (const cx of [-8.0, 8.0]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 40), curbMatE);
    curb.position.set(cx, 0.09, 0);
    setE.add(curb);
  }

  const padE = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 34), matWalkE);
  padE.position.set(-5.6, 0.03, 0);
  setE.add(padE);

  const zebraMatE = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.85 });
  for (let i = 0; i < 7; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 0.55), zebraMatE);
    stripe.position.set(-6.6 + i * 2.2, 0.021, 8);
    setE.add(stripe);
  }
  for (let z = -18; z <= 18; z += 4) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.6), zebraMatE);
    dash.position.set(0, 0.021, z);
    setE.add(dash);
  }

  const texGlassE = [];
  for (let k = 0; k < 3; k++) {
    const r = rng(4820 + k);
    texGlassE.push(canvasTex(256, 512, (c, w, h) => {
      c.fillStyle = ['#22343d', '#1d2b33', '#2b3840'][k];
      c.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 24) {
        for (let x = 6; x < w; x += 22) {
          const v = r();
          c.fillStyle = v > 0.72 ? '#7f9fb8' : v > 0.38 ? '#2e7f86' : '#49636e';
          c.fillRect(x, y, 14, 15);
          c.fillStyle = 'rgba(255,255,255,0.18)';
          c.fillRect(x + 2, y + 2, 4, 4);
        }
      }
    }, { srgb: true }));
  }

  const bodyMatE = new THREE.MeshStandardMaterial({ color: 0xcfcbc0, roughness: 0.82, metalness: 0.05 });
  const makeGlassE = (bx, bz, w, d, h, ti, faceDir, shopCol) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMatE);
    body.position.y = h / 2;
    b.add(body);
    const gm = MAT.glassPhys.clone();
    gm.map = texGlassE[ti];
    gm.roughness = 0.08;
    gm.metalness = 0.1;
    gm.envMapIntensity = 1.4;
    gm.needsUpdate = true;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.2, h - 2.2), gm);
    front.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    front.position.set(faceDir * (w / 2 + 0.03), (h + 2.2) / 2, 0);
    b.add(front);
    const shop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 2.2, d + 0.3), new THREE.MeshStandardMaterial({ color: shopCol, roughness: 0.65 }));
    shop.position.y = 1.1;
    b.add(shop);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.12, d + 1.0), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.55 }));
    canopy.position.set(faceDir * 0.2, 2.28, 0);
    b.add(canopy);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.4, d * 0.7), MAT.steel);
    roof.position.y = h + 0.2;
    b.add(roof);
    setE.add(b);
    return b;
  };
  makeGlassE(13, -12, 5.5, 7, 18, 0, -1, 0x2e7f86);
  makeGlassE(14, 9, 6, 8, 21, 1, -1, 0xc23b2a);
  makeGlassE(-26, -11, 5, 6, 15, 2, 1, 0xd9a441);
  makeGlassE(-27, 10, 6, 7, 22, 0, 1, 0x5a7a4a);

  const matWaterE = new THREE.MeshStandardMaterial({ color: 0x2e6f78, roughness: 0.05, metalness: 0.4 });
  const waterE = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), matWaterE);
  waterE.rotation.x = -Math.PI / 2;
  waterE.position.set(-12, -0.08, 0);
  setE.add(waterE);
  const wallMatE = new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.95 });
  for (const wx of [-15.1, -8.9]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.8, 40), wallMatE);
    wall.position.set(wx, 0.3, 0);
    setE.add(wall);
  }

  const texCanalHouseE = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#b0a894';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#8a6844' : '#c23b2a';
      c.fillRect(10 + i * 48, 40, 34, 150);
      c.fillStyle = '#2e7f86';
      c.fillRect(18 + i * 48, 60, 18, 22);
      c.fillRect(18 + i * 48, 100, 18, 22);
    }
    c.fillStyle = '#5a4a36';
    c.fillRect(0, 190, w, 66);
  }, { srgb: true });
  const backdropE = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshStandardMaterial({ map: texCanalHouseE, roughness: 0.9 }));
  backdropE.rotation.y = Math.PI / 2;
  backdropE.position.set(-21.5, 6, 0);
  setE.add(backdropE);

  for (let i = 0; i < 4; i++) {
    const hg = new THREE.Group();
    hg.position.set(-17, 0, -14 + i * 9);
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 4.2), new THREE.MeshStandardMaterial({ color: [0xc23b2a, 0xd9a441, 0x9db38a, 0xb0a894][i], roughness: 0.8 }));
    box.position.y = 2.6;
    hg.add(box);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.6, 4), MAT.woodDark);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.0;
    hg.add(roof);
    for (let wy = 0; wy < 2; wy++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.8), new THREE.MeshBasicMaterial({ color: 0x2e7f86 }));
      win.position.set(1.61, 2.0 + wy * 1.4, 0);
      win.rotation.y = Math.PI / 2;
      hg.add(win);
    }
    setE.add(hg);
  }

  const boatE = new THREE.Group();
  boatE.position.set(-12, 0.02, 0);
  setE.add(boatE);
  const hullMidE = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 2.2), MAT.wood);
  hullMidE.position.y = 0.2;
  boatE.add(hullMidE);
  for (const zz of [-1.1, 1.1]) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 4), MAT.wood);
    cap.rotation.x = zz < 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.position.set(0, 0.2, zz);
    boatE.add(cap);
  }
  const cabinE = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.9), MAT.teal);
  cabinE.position.set(0, 0.62, -0.15);
  boatE.add(cabinE);
  const cabinWinE = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ color: 0xbfe6e8 }));
  cabinWinE.position.set(0, 0.66, 0.31);
  boatE.add(cabinWinE);
  const canopyE = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.2), MAT.cream);
  canopyE.position.set(0, 1.0, -0.1);
  boatE.add(canopyE);
  D.boatE = { g: boatE, z0: 0, speed: 0.9, amp: 11, phase: 0.3 };

  const wheelGeoE = new THREE.TorusGeometry(0.3, 0.04, 6, 12);
  wheelGeoE.rotateY(Math.PI / 2);
  const frameGeoE = new THREE.BoxGeometry(0.07, 0.08, 0.95);
  frameGeoE.rotateX(0.18);
  const wheelKitE = new Kit().def('wheel', wheelGeoE, MAT.rubber);
  const frameKitE = new Kit().def('frame', frameGeoE, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  for (let i = 0; i < 44; i++) {
    const row = i % 2;
    const z = -16 + Math.floor(i / 2) * 1.45;
    const x = -6 + row * 0.75;
    const a = (row ? 0.12 : -0.08) + (i % 3 - 1) * 0.02;
    wheelKitE.add('wheel', place(x, 0.36, z - 0.5, a, 1, 1, 1));
    wheelKitE.add('wheel', place(x, 0.36, z + 0.5, a, 1, 1, 1));
    frameKitE.add('frame', place(x, 0.58, z, a, 1, 1, 1), new THREE.Color(row ? 0x2e7f86 : 0xc23b2a));
  }
  wheelKitE.build(setE);
  frameKitE.build(setE);

  const rackMatE = new THREE.MeshStandardMaterial({ color: 0x555b5e, roughness: 0.6, metalness: 0.5 });
  for (const rx of [-6.2, -5.0]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 33), rackMatE);
    rail.position.set(rx, 0.62, 0);
    setE.add(rail);
    for (let z = -15; z <= 15; z += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), rackMatE);
      post.position.set(rx, 0.3, z);
      setE.add(post);
    }
  }

  const riderCfgE = [
    { x: 5.2, z0: -14, dir: 1, v: 4.2, shirt: 0x2e7f86, pant: 0x2b2b2b },
    { x: 6.3, z0: -6, dir: -1, v: 3.6, shirt: 0xc23b2a, pant: 0x3a3a3a },
    { x: 5.6, z0: 3, dir: 1, v: 4.8, shirt: 0xd9a441, pant: 0x2b2b2b },
    { x: -2.0, z0: -12, dir: -1, v: 3.2, shirt: 0xf2f0ea, pant: 0x4a4a4a },
    { x: -4.2, z0: -2, dir: 1, v: 3.9, shirt: 0x5a7a4a, pant: 0x2b2b2b },
    { x: -1.0, z0: 11, dir: -1, v: 4.4, shirt: 0xe8975a, pant: 0x3a3a3a }
  ];
  D.ridersE = [];
  for (let i = 0; i < riderCfgE.length; i++) {
    const cfg = riderCfgE[i];
    const frameMat = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc23b2a : 0xf2f0ea, roughness: 0.6 });
    const b = bike({ frame: frameMat, wheelR: 0.32, tire: MAT.rubber });
    const f = fig({ shirt: cfg.shirt, pants: cfg.pant, scale: 0.78 });
    f.position.set(0, 0.42, -0.05);
    f.rotation.x = -0.18;
    f.userData.armL.rotation.x = -0.85;
    f.userData.armR.rotation.x = -0.85;
    const rg = new THREE.Group();
    rg.add(b.group);
    rg.add(f);
    rg.position.set(cfg.x, 0, cfg.z0);
    rg.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    setE.add(rg);
    D.ridersE.push({ g: rg, v: cfg.v, z0: cfg.z0, dir: cfg.dir, phase: i * 0.73, wheelF: b.wheelF, wheelR: b.wheelR, crank: b.crank, legL: f.userData.legL, legR: f.userData.legR });
  }

  const towerE = new THREE.Group();
  towerE.position.set(6, 0, -10);
  setE.add(towerE);
  const towerPoleE = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.4, 6), MAT.iron);
  towerPoleE.position.y = 1.7;
  towerE.add(towerPoleE);
  const towerBoardE = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.12), MAT.iron);
  towerBoardE.position.y = 3.35;
  towerE.add(towerBoardE);
  const texBoardE = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#17242a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d9a441';
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = '#f2f0ea';
    c.font = 'bold 38px sans-serif';
    c.textAlign = 'center';
    c.fillText('SEPEDA DI DUNIA', w / 2, 66);
    c.fillStyle = '#2e7f86';
    c.fillRect(54, 112, w - 108, 88);
    c.fillStyle = '#d9a441';
    c.font = 'bold 24px sans-serif';
    c.fillText('DATA HARI INI', w / 2, 158);
  }, { srgb: true });
  const boardFaceE = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: texBoardE }));
  boardFaceE.position.set(0, 3.35, 0.07);
  towerE.add(boardFaceE);
  for (let i = 0; i < 4; i++) {
    const pb = bike({ frame: MAT.red, wheelR: 0.22, tire: MAT.rubber });
    pb.group.position.set(-1.1 + i * 0.7, 0, 0.6);
    pb.group.rotation.y = (i % 2 ? 1 : -1) * 0.35;
    pb.group.rotation.z = 0.18;
    towerE.add(pb.group);
  }
  D.counterTower = { g: towerE, board: towerBoardE, face: boardFaceE };

  const makeBarE = (x, z, color, text) => {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    setE.add(root);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.4), MAT.stone);
    base.position.y = 0.09;
    root.add(base);
    const stack = new THREE.Group();
    root.add(stack);
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Color(color).offsetHSL(0, 0, (i - 3) * 0.015);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15 - i * 0.04, 0.42, 1.15 - i * 0.04), new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1 }));
      box.position.y = 0.35 + i * 0.4;
      stack.add(box);
    }
    const tex = canvasTex(256, 64, (c, w, h) => {
      c.fillStyle = '#17242a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f2f0ea';
      c.font = 'bold 30px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2);
    }, { srgb: true });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    label.position.set(0, 0.22, 0.71);
    root.add(label);
    return { g: stack, root, label, color };
  };
  D.barBike = makeBarE(11, 5, 0x2e7f86, 'SEPEDA');
  D.barPeople = makeBarE(14, 5, 0xe8975a, 'PENDUDUK');

  D.flagsE = [];
  for (let i = 0; i < 3; i++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5), MAT.iron);
    pole.position.set(11 + i * 2, 3.4, -14 + i * 3);
    setE.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5, 4, 2), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc23b2a : 0xd9a441, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(11 + i * 2 + 0.48, 4.2, -14 + i * 3);
    setE.add(flag);
    D.flagsE.push({ g: flag, phase: i * 0.8 });
  }

  const fgPostE = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 6), MAT.iron);
  fgPostE.position.set(9.8, 2.5, 17.5);
  setE.add(fgPostE);
  const fgSignE = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.08), new THREE.MeshStandardMaterial({ color: 0x2e7f86 }));
  fgSignE.position.set(9.8, 4.4, 17.4);
  setE.add(fgSignE);
}

{
  const setF = new THREE.Group();
  setF.position.x = 600;
  group.add(setF);

  const rF = rng(6001);
  const texPathF = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#8a7452';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      const x = rF() * w;
      const y = rF() * h;
      c.fillStyle = rF() > 0.5 ? '#9a8260' : '#756142';
      c.fillRect(x, y, 2, 2);
    }
  }, { srgb: true });
  texPathF.wrapS = texPathF.wrapT = THREE.RepeatWrapping;
  texPathF.repeat.set(2, 8);
  const pathF = new THREE.Mesh(new THREE.BoxGeometry(8, 0.12, 30), new THREE.MeshStandardMaterial({ color: 0x756142, roughness: 1 }));
  pathF.position.set(6, 0, 0);
  setF.add(pathF);
  const pathTopF = new THREE.Mesh(new THREE.PlaneGeometry(8, 30), new THREE.MeshStandardMaterial({ map: texPathF, roughness: 1 }));
  pathTopF.rotation.x = -Math.PI / 2;
  pathTopF.position.set(6, 0.061, 0);
  setF.add(pathTopF);

  const texWaterF = canvasTex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2b5361');
    g.addColorStop(0.55, '#3e7f86');
    g.addColorStop(1, '#d9a441');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      c.strokeStyle = 'rgba(255,230,180,0.16)';
      c.beginPath();
      const y = rF() * h;
      c.moveTo(rF() * w, y);
      c.lineTo(rF() * w, y + 1);
      c.stroke();
    }
  }, { srgb: true });
  texWaterF.wrapS = texWaterF.wrapT = THREE.RepeatWrapping;
  texWaterF.repeat.set(3, 6);
  const waterF = new THREE.Mesh(new THREE.PlaneGeometry(30, 60), new THREE.MeshStandardMaterial({ map: texWaterF, roughness: 0.03, metalness: 0.5 }));
  waterF.rotation.x = -Math.PI / 2;
  waterF.position.set(-15, -0.12, 0);
  setF.add(waterF);

  const bankMatF = new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.95 });
  for (let z = -14; z <= 14; z += 2) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), bankMatF);
    st.position.set(1.0, 0.1, z);
    st.scale.set(1, 0.6, 1.2);
    setF.add(st);
  }
  const bankWallF = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 30), bankMatF);
  bankWallF.position.set(0.6, 0.25, 0);
  setF.add(bankWallF);

  const grassMatF = new THREE.MeshStandardMaterial({ color: 0x3e5b34, roughness: 1 });
  const grass1 = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 30), grassMatF);
  grass1.position.set(1.4, 0.02, 0);
  setF.add(grass1);
  const grass2 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, 30), grassMatF);
  grass2.position.set(13, 0.02, 0);
  setF.add(grass2);

  const leafMatF1 = new THREE.MeshStandardMaterial({ color: 0x5a7a4a, flatShading: true, roughness: 0.9 });
  const leafMatF2 = new THREE.MeshStandardMaterial({ color: 0xd9a441, flatShading: true, roughness: 0.9 });
  const treeF = (x, z, s) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.4, 6), MAT.woodDark);
    trunk.position.y = 1.2;
    g.add(trunk);
    for (let i = 0; i < 3; i++) {
      const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 - i * 0.15, 0), i % 2 ? leafMatF1 : leafMatF2);
      l.position.set((i - 1) * 0.45, 2.4 + i * 0.65, i % 2 ? 0.35 : -0.3);
      g.add(l);
    }
    setF.add(g);
  };
  treeF(2.8, -12, 1.1);
  treeF(9.5, -9, 0.9);
  treeF(2.2, -0.5, 1.0);
  treeF(9.8, 2, 1.15);
  treeF(2.6, 8, 0.95);
  treeF(9.2, 12, 1.05);

  const benchF = (x, z, rot) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.55), MAT.wood);
    seat.position.y = 0.55;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.1), MAT.wood);
    back.position.set(0, 0.95, -0.28);
    back.rotation.x = -0.12;
    g.add(back);
    for (const lx of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.12), MAT.iron);
      leg.position.set(lx, 0.27, 0);
      g.add(leg);
    }
    setF.add(g);
  };
  benchF(9.0, -7, -Math.PI / 2);
  benchF(9.0, 6, -Math.PI / 2);

  for (let i = 0; i < 3; i++) {
    const z = -10 + i * 10;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 6), MAT.iron);
    pole.position.set(2.2, 1.6, z);
    setF.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb347, emissiveIntensity: 1.6, roughness: 0.4 }));
    globe.position.set(2.2, 3.3, z);
    setF.add(globe);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.25, 6), MAT.iron);
    hood.position.set(2.2, 3.55, z);
    setF.add(hood);
  }

  const texHillsF = canvasTex(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e8c07a');
    g.addColorStop(0.45, '#e8975a');
    g.addColorStop(1, '#5a7a4a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#3e5b34';
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) c.lineTo(x, h * 0.55 + Math.sin(x * 0.03) * 22 + Math.sin(x * 0.011) * 35);
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = '#2e4a2c';
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 20) c.lineTo(x, h * 0.72 + Math.sin(x * 0.02 + 1.2) * 18);
    c.lineTo(w, h);
    c.closePath();
    c.fill();
  }, { srgb: true });
  const hillsF = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), new THREE.MeshBasicMaterial({ map: texHillsF }));
  hillsF.position.set(4, 8, -28);
  setF.add(hillsF);

  const pinkMatF = new THREE.MeshStandardMaterial({ color: 0xe8a0a8, roughness: 0.5, metalness: 0.08 });
  const kbF = bike({ frame: pinkMatF, wheelR: 0.25, tire: MAT.rubber });
  const kidRootF = new THREE.Group();
  kidRootF.position.set(4, 0, 1.5);
  setF.add(kidRootF);
  const kidLeanF = new THREE.Group();
  kidRootF.add(kidLeanF);
  kidLeanF.add(kbF.group);
  const kidFigF = fig({ shirt: 0xe8975a, pants: 0x5a7a4a, scale: 0.62 });
  kidFigF.position.set(0, 0.34, -0.02);
  kidFigF.userData.legL.rotation.x = -1.15;
  kidFigF.userData.legR.rotation.x = -1.15;
  kidFigF.userData.armL.rotation.x = -0.9;
  kidFigF.userData.armR.rotation.x = -0.9;
  kidLeanF.add(kidFigF);
  D.kidBike = kidRootF;
  D.kidLean = kidLeanF;
  D.kidFig = kidFigF;
  D.kidWheels = { f: kbF.wheelF, r: kbF.wheelR };

  const adultF = fig({ shirt: 0x2e7f86, pants: 0x4a4a4a });
  adultF.position.set(5.8, -0.1, 1.5);
  adultF.rotation.y = 0;
  adultF.userData.armR.rotation.x = -1.25;
  adultF.userData.armR.rotation.z = -0.15;
  setF.add(adultF);
  D.adultF = adultF;

  D.leavesF = [];
  const leafMatF = new THREE.MeshStandardMaterial({ color: 0xd9a441, side: THREE.DoubleSide, roughness: 0.9 });
  for (let i = 0; i < 10; i++) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.1), leafMatF);
    leaf.position.set(2.2 + rF() * 7, 1.5 + rF() * 3, -12 + rF() * 24);
    leaf.userData = { phase: rF() * Math.PI * 2, speed: 0.6 + rF() * 0.7, baseY: leaf.position.y, baseX: leaf.position.x };
    setF.add(leaf);
    D.leavesF.push(leaf);
  }

  const fgBranchF = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 4, 6), MAT.woodDark);
  fgBranchF.position.set(11.2, 2.7, 15);
  fgBranchF.rotation.z = Math.PI / 3;
  setF.add(fgBranchF);
}

{
  const birdGroup = new THREE.Group();
  group.add(birdGroup);
  D.birds = birdGroup;
  D.birdUnits = [];

  const bodyGeo = new THREE.CapsuleGeometry(0.08, 0.22, 4, 8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.75 });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.55, 0.02, 0.18, 0.38, 0, -0.22], 3));
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x222222, side: THREE.DoubleSide, roughness: 0.85 });

  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    b.add(body);
    const wr = new THREE.Mesh(wingGeo, wingMat);
    wr.position.x = 0.04;
    b.add(wr);
    const wl = new THREE.Mesh(wingGeo, wingMat);
    wl.position.x = -0.04;
    wl.scale.x = -1;
    b.add(wl);
    b.userData = { wl, wr, dx: (i - 2) * 1.6, dy: (i % 2) * 0.7, dz: ((i * 2) % 5 - 2) * 1.1, off: i * 0.41 };
    b.visible = false;
    birdGroup.add(b);
    D.birdUnits.push(b);
  }

  D.birdWindows = [
    { t0: 1, t1: 13, from: new THREE.Vector3(-45, 27, -25), to: new THREE.Vector3(55, 31, 25) },
    { t0: 78, t1: 90, from: new THREE.Vector3(330, 24, -20), to: new THREE.Vector3(395, 27, 30) }
  ];
  birdGroup.userData.windows = D.birdWindows;
}
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
const GOLDEN = new URLSearchParams(location.search).get('light') === 'golden';

const CAMKEYS = [
  [0.00, [-4.2, 1.3, -19.5], [0, 1.1, -15]],
  [2.20, [-4.2, 1.3, -12.7], [0, 1.1, -8.2]],
  [2.20, [3.4, 1.7, 3.0], [0, 1.2, -8.2]],
  [4.40, [2.8, 1.5, 2.2], [0, 1.2, -1.4]],
  [4.40, [-4.6, 1.4, -1.4], [0, 1.1, -1.4]],
  [6.60, [-4.6, 1.4, 5.4], [0, 1.1, 5.4]],
  [6.60, [5.5, 7.5, 10.5], [0, 1, 7]],
  [8.80, [5.0, 7.0, 17], [0, 1, 13.5]],
  [8.80, [-1.6, 0.55, 10.8], [0, 0.45, 12.3]],
  [11.00, [-1.6, 0.55, 17.3], [0, 0.45, 18.8]],
  [11.00, [-5.5, 8.5, -15], [0, 1, -10]],
  [13.20, [-5.0, 7.5, -6], [0, 1, -3.6]],
  [13.20, [1.8, 3.2, -9.5], [0, 1.2, -3.4]],
  [15.50, [1.8, 3.0, -0.5], [0, 1.2, 5.6]],
  [15.50, [-5.2, 1.8, 1.5], [-1, 1.1, 5.6]],
  [17.70, [-5.2, 1.8, 9.0], [-1, 1.1, 12.5]],
  [17.70, [4.5, 2.2, 14], [0, 1.2, 13]],
  [19.90, [-3.5, 2.0, 21.5], [0, 1.2, 17.8]],
  [19.90, [1.6, 1.7, 24.5], [0, 1.3, 18.5]],
  [21.54, [1.2, 1.6, 23.8], [0, 1.3, 20.3]],
  [21.54, [114, 2.6, -16], [120, 1.2, -10]],
  [23.80, [115, 2.4, -10], [120, 1.2, -4]],
  [23.80, [117.8, 0.8, -6.5], [120, 0.55, -4]],
  [26.10, [117.8, 0.8, -3.2], [120, 0.55, -2.5]],
  [26.10, [122.8, 0.7, -15.5], [120, 1.0, -12]],
  [28.40, [122.5, 0.9, -14.8], [120, 1.2, -12]],
  [28.40, [115, 6.5, -18], [120, 1.4, -13]],
  [30.70, [115.5, 6.0, -10], [120, 1.6, -6]],
  [30.70, [116.8, 1.9, -6.5], [120, 1.7, -4.2]],
  [33.00, [116.8, 1.9, 1.3], [120, 1.7, 3.6]],
  [33.00, [120.8, 1.1, 6.0], [120, 0.25, 12.48]],
  [35.20, [120.6, 0.8, 9.8], [120, 0.25, 12.48]],
  [35.20, [117.2, 1.6, 9.0], [120, 1.2, 12.3]],
  [37.40, [117.6, 2.4, 15.5], [120, 1.5, 13.2]],
  [37.40, [123.5, 1.8, 16.5], [120, 1.3, 12.6]],
  [39.36, [123.2, 1.7, 16.2], [120, 1.3, 12.6]],
  [39.36, [234.5, 2.2, -5.2], [240, 1.1, 0]],
  [41.60, [235.5, 2.0, -4.6], [240, 1.1, 0]],
  [41.60, [238.6, 0.75, -1.6], [240, 0.45, 0]],
  [43.90, [238.8, 0.7, -1.2], [240, 0.45, 0.1]],
  [43.90, [236.8, 1.3, -3.4], [240, 0.8, 0]],
  [46.20, [237.2, 1.25, -3.0], [240, 0.8, 0]],
  [46.20, [234.8, 0.9, 1.2], [237, 0.5, 3]],
  [48.50, [235.2, 0.85, 1.6], [237, 0.5, 3]],
  [48.50, [235.5, 2.4, -13.5], [240, 1.0, -15]],
  [50.80, [236, 2.2, -12], [240, 1.0, -9.7]],
  [50.80, [236.8, 1.25, -10.5], [240, 0.9, -8.6]],
  [53.10, [236.8, 1.25, -8.2], [240, 0.9, -7.2]],
  [53.10, [240, 0.8, -3.4], [240, 0.9, -7.0]],
  [55.40, [239.6, 0.9, -3.8], [240, 0.95, -7.0]],
  [55.40, [236.5, 1.6, -3.2], [240, 1.0, 0]],
  [57.62, [243.5, 1.8, -3.4], [240, 1.0, 0]],
  [57.62, [354, 3.0, -14], [360, 1, -2]],
  [59.90, [354.5, 2.8, -10], [362, 1, -2]],
  [59.90, [361.5, 1.7, -6.5], [366, 1.0, -2]],
  [62.20, [362, 1.6, -5.5], [366, 1.0, -2]],
  [62.20, [364.2, 0.6, -4.6], [366, 0.45, -2.6]],
  [64.50, [364.4, 0.55, -4.2], [366, 0.45, -2.6]],
  [64.50, [355.5, 1.5, 4.5], [358, 1.1, 3]],
  [66.80, [355.8, 1.5, 2.5], [358, 1.1, 1]],
  [66.80, [353.2, 1.6, 8], [360, 1.2, 7]],
  [69.10, [353.4, 1.6, 8.2], [361, 1.2, 6.5]],
  [69.10, [357, 2.6, -8], [360, 0.8, 4]],
  [71.40, [357.5, 2.5, -5], [360, 0.8, 5]],
  [71.40, [361.5, 1.9, 10], [367, 2.1, 10]],
  [73.70, [362.5, 1.9, 10], [367, 2.1, 10]],
  [73.70, [361.8, 1.6, 11], [365.8, 1.1, 14]],
  [76.00, [362.2, 1.55, 11.5], [365.8, 1.1, 14]],
  [76.00, [362.8, 1.7, 12.5], [365.3, 1.3, 13]],
  [78.30, [362.8, 1.4, 10.5], [365.0, 0.3, 10.8]],
  [78.30, [363.5, 1.5, 16.5], [365.8, 2.2, 13]],
  [80.60, [363.8, 1.5, 16.2], [365.8, 2.2, 13]],
  [80.60, [364.6, 1.8, 12.6], [366.8, 1.9, 14.2]],
  [82.90, [365.4, 1.85, 13.2], [366.8, 1.9, 14.2]],
  [82.90, [353, 8.5, -12], [362, 0.5, 2]],
  [85.30, [354, 9.5, -9], [362, 0.5, 3]],
  [85.30, [356, 7, 6], [362, 2, 10]],
  [87.70, [358, 11, 10], [364, 3, 12]],
  [87.70, [360, 6, -6], [366, 4, 14]],
  [90.17, [368, 5, 10], [380, 4, 16]],
  [90.17, [474, 5.5, -14], [482, 1, 0]],
  [92.20, [476, 3.2, -6], [484, 1.1, 2]],
  [92.20, [480, 2.0, -3.5], [486, 3.2, -10]],
  [94.30, [480.5, 2.1, -4], [486, 3.2, -10]],
  [94.30, [486, 2.3, 13.0], [492.5, 2.0, 5]],
  [96.40, [487, 2.2, 12.0], [492.5, 2.2, 5]],
  [96.40, [481.5, 1.6, -4], [485.5, 1.1, 2]],
  [98.30, [481.5, 1.6, 3], [485.5, 1.1, 8]],
  [98.30, [478, 3.5, 10], [484, 1.5, 0]],
  [100.05, [476, 5.5, 16], [484, 2, -2]],
  [100.05, [599.5, 2.2, -11], [604, 1.0, -6]],
  [102.20, [600, 2.0, -9], [604, 1.0, -5]],
  [102.20, [601.2, 1.2, -5.5], [604, 0.8, -6.5]],
  [104.40, [601.2, 1.2, -1], [604, 0.8, -3.2]],
  [104.40, [601.5, 1.3, 4.8], [604, 0.9, 1.5]],
  [106.50, [601.8, 1.3, 5.2], [604, 0.9, 1.8]],
  [106.50, [600, 2.5, 8], [604, 1, 4]],
  [108.43, [598, 5.5, 12], [605, 1.2, 5]]
];

const _camP = new THREE.Vector3();
const _camT = new THREE.Vector3();
const _tmpV = new THREE.Vector3();

function camPose(t, outP, outT) {
  const K = CAMKEYS;
  const tt = clamp(t, K[0][0], K[K.length - 1][0]);
  let i = 0;
  for (let j = 0; j < K.length; j++) {
    if (K[j][0] <= tt) i = j;
  }
  if (i >= K.length - 1) i = K.length - 2;
  const a = K[i];
  const b = K[i + 1];
  const span = b[0] - a[0];
  const u = span > 1e-6 ? clamp((tt - a[0]) / span, 0, 1) : 1;
  const e = u;
  outP.set(lerp(a[1][0], b[1][0], e), lerp(a[1][1], b[1][1], e), lerp(a[1][2], b[1][2], e));
  outT.set(lerp(a[2][0], b[2][0], e), lerp(a[2][1], b[2][1], e), lerp(a[2][2], b[2][2], e));
}

const wrapRange = (v, lo, hi) => {
  const r = hi - lo;
  return lo + ((((v - lo) % r) + r) % r);
};
const vecComp = (v, i) => (v && v.isVector3 ? v.getComponent(i) : (v ? v[i] : 0));
const objOf = (o) => (o && o.group ? o.group : o);
const figOf = (o) => (o && o.userData && o.userData.fig) || o;
const partsOf = (o) => (o && o.userData) || {};

const fmtID = (n) => {
  const s = String(Math.max(0, Math.floor(n)));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += '.';
    out += s[i];
  }
  return out;
};
const fmtRatio = (v) => v.toFixed(2).replace('.', ',');

const setProp = (o, k, v) => {
  if (o) o[k] = v;
};

const _textCache = {};
const setText = (el, s) => {
  if (!el) return;
  if (_textCache[el.id] === s) return;
  _textCache[el.id] = s;
  el.textContent = s;
};

const animateWalk = (o, t, freq, phase, amp = 0.55) => {
  const u = partsOf(o);
  const s = Math.sin(t * freq + phase);
  if (u.armL) u.armL.rotation.x = s * amp;
  if (u.armR) u.armR.rotation.x = -s * amp;
  if (u.legL) u.legL.rotation.x = -s * amp * 1.1;
  if (u.legR) u.legR.rotation.x = s * amp * 1.1;
  if (u.torso) u.torso.rotation.y = s * 0.08;
  return s;
};

const spinBike = (b, dist, r) => {
  if (!b) return;
  const u = b.userData || {};
  const wf = b.wheelF || u.wheelF;
  const wr = b.wheelR || u.wheelR;
  const cr = b.crank || u.crank;
  const a = dist / (r || 0.34);
  if (wf) wf.rotation.x = a;
  if (wr) wr.rotation.x = a;
  if (cr) cr.rotation.x = a * 0.45;
};

const TAU = Math.PI * 2;

const CARDS = [
  ['card-hook', 0, 8.8],
  ['card-1817', 11.0, 15.4],
  ['card-gauge', 15.5, 19.9],
  ['card-pf', 26.1, 30.6],
  ['card-header', 36.8, 39.3],
  ['card-1885', 39.4, 43.8],
  ['card-gear', 43.9, 48.4],
  ['card-1888', 48.5, 50.7],
  ['card-balance', 50.8, 55.3],
  ['card-nobike', 57.6, 62.1],
  ['card-mud', 62.2, 66.7],
  ['card-anthony', 71.4, 75.9],
  ['card-wright', 76.0, 80.5],
  ['card-billion', 90.2, 94.5],
  ['card-nl', 94.7, 99.4],
  ['card-q', 104.4, 108.4]
].map(([id, a, b]) => [document.getElementById(id), a, b]);

const hookEl = document.getElementById('card-hook');
const gearEl = document.getElementById('gear-n');
const billionEl = document.getElementById('billion-n');

const Z0 = { bal: samp(PHYS.balZ, 0), kid: samp(PHYS.kidZ, 0) };

function applyFrame(t) {
  const tt = t;

  const draisZ = samp(PHYS.draisZ, tt);
  const drais = D.draisine;
  if (drais) {
    drais.position.z = draisZ;
    const spin = draisZ / 0.42;
    if (D.draisWheelF) D.draisWheelF.rotation.x = spin;
    if (D.draisWheelR) D.draisWheelR.rotation.x = spin;
    const u = (D.riderA && D.riderA.userData) || {};
    const push = tt >= 11 && tt <= 13;
    if (u.legR) u.legR.rotation.x = push ? -0.5 + Math.sin(tt * 8.5) * 0.6 : -0.95;
    if (u.legL) u.legL.rotation.x = push ? -0.5 - Math.sin(tt * 8.5) * 0.6 : -0.65;
    if (u.armL) u.armL.rotation.x = -1.0 + 0.05 * Math.sin(tt * 1.6);
    if (u.armR) u.armR.rotation.x = -1.0 - 0.05 * Math.sin(tt * 1.6);
    if (u.head) u.head.rotation.x = 0.1 * Math.sin(tt * 1.3);
  }

  const camQ = (window.__app && window.__app.camera) ? window.__app.camera.quaternion : null;
  const smokeKids = (D.smokeA && D.smokeA.children) || [];
  for (let i = 0; i < smokeKids.length; i++) {
    const sp = smokeKids[i];
    const ud = sp.userData || {};
    const base = ud.base || { x: 0, y: 5, z: 0 };
    const u = ((tt * (ud.speed || 0.3) + (ud.phase || 0)) % 1 + 1) % 1;
    sp.position.set(base.x + (ud.drift || 0) * u * 2, base.y + u * 2.2, base.z + u * 0.8);
    sp.scale.setScalar(0.7 + u * 1.8);
    if (sp.material) sp.material.opacity = (1 - u) * 0.5;
    if (camQ) sp.quaternion.copy(camQ);
  }

  const walkList = (arr, base) => {
    for (let i = 0; i < arr.length; i++) {
      const w = arr[i];
      const ud = w.userData || {};
      const range = ud.range || 40;
      const phase = ud.phase !== undefined ? ud.phase : i * 2.7 + base;
      const v = ud.v || 1.1;
      const raw = (((ud.z0 || 0) + 20 + v * tt + phase) % range + range) % range;
      const z = -20 + raw * (40 / range) * (range / 40) + (range === 40 ? 0 : (raw * (40 - range) / range));
      w.position.z = z;
      animateWalk(figOf(w), tt, ud.step || 7, phase);
    }
  };
  walkList(D.walkersA || [], 0);
  walkList(D.walkersD || [], 1.9);

  const wg = D.walkerGauge;
  if (wg) {
    let z, spd;
    if (tt >= 15.5 && tt <= 19.9) {
      z = draisZ - 1.0 - (tt - 15.5) * 1.6;
      spd = 2.6;
    } else if (tt >= 11 && tt <= 21.54) {
      z = -10 + 1.4 * (tt - 11);
      spd = 1.4;
    } else {
      z = -14 + 3 * (0.5 + 0.5 * Math.sin(tt * 0.22));
      spd = 0.55;
    }
    wg.position.z = z;
    animateWalk(figOf(wg), tt, 5.5 + spd, 0.4, 0.5);
  }

  const velo = D.velo;
  if (velo) {
    const u = ss(21.54, 26.1, tt);
    const z = lerp(-14, -2.5, u);
    velo.position.z = z;
    if (D.veloWheelF) D.veloWheelF.rotation.x = (z + 14) / 0.55;
    if (D.veloWheelR) D.veloWheelR.rotation.x = (z + 14) / 0.45;
    if (D.veloCrank) D.veloCrank.rotation.x = (z + 14) / 0.55;
  }
  const mech = D.mechB;
  if (mech && mech.userData) {
    if (mech.userData.armR) mech.userData.armR.rotation.x = -0.5 + 0.3 * Math.sin(tt * 1.8);
    if (mech.userData.head) mech.userData.head.rotation.y = 0.2 * Math.sin(tt * 0.7);
  }

  const pfU = ss(26.1, 28.4, tt);
  const pfR = 0.45 + 0.30 * pfU;
  if (D.pfWheelScale) D.pfWheelScale.scale.setScalar(pfR / 0.75);
  const pfZ = tt < 28.4 ? -12 : samp(PHYS.headZ, tt);
  if (D.pfMove) D.pfMove.position.z = pfZ;
  if (D.pfPivot) D.pfPivot.rotation.x = samp(PHYS.headTheta, tt);
  if (D.pfWheelF) D.pfWheelF.rotation.x = (pfZ + 12) / Math.max(0.3, pfR);

  const dust = D.dustB;
  if (dust) {
    const active = tt >= 35.6 && tt <= 39.6;
    dust.visible = active;
    if (active) {
      const g = ss(35.6, 39.3, tt);
      for (let i = 0; i < dust.children.length; i++) {
        const m = dust.children[i];
        const ud = m.userData || {};
        const ph = ud.phase || 0;
        m.position.set((ud.dir || 1) * g * 1.6 * (0.5 + ph), 0.2 + g * (ud.lift || 0.6), (ph - 0.5) * g * 2.2);
        m.scale.setScalar(0.5 + g * 2.4);
        if (m.material) m.material.opacity = (1 - g) * 0.75;
        if (camQ) m.quaternion.copy(camQ);
      }
    }
  }

  const flagSegs = Array.isArray(D.flagB) ? D.flagB : [];
  for (let i = 0; i < flagSegs.length; i++) {
    const ph = (flagSegs[i].userData && flagSegs[i].userData.phase) || i * 0.5;
    flagSegs[i].rotation.y = 0.55 * Math.sin(tt * 3.2 - ph);
    flagSegs[i].rotation.z = 0.18 * Math.sin(tt * 4.1 - ph * 1.3);
  }

  const pedalRev = samp(PHYS.pedalRev, tt);
  const wheelRev = samp(PHYS.wheelRev, tt);
  if (D.chainring) D.chainring.rotation.x = pedalRev * TAU;
  if (D.crankC) D.crankC.rotation.x = pedalRev * TAU;
  if (D.cogC) D.cogC.rotation.x = wheelRev * TAU;
  if (D.wheelC) D.wheelC.rotation.x = wheelRev * TAU;
  const press = ss(46.6, 47.4, tt) * (1 - ss(47.8, 48.4, tt));
  if (D.pedalPlate) {
    const y0 = D.pedalPlate.userData && D.pedalPlate.userData.y0 !== undefined ? D.pedalPlate.userData.y0 : 0.45;
    D.pedalPlate.position.y = y0 - press * 0.14;
  }
  if (D.tireAir) D.tireAir.scale.y = 1 - 0.18 * press;
  if (D.tireSolid) D.tireSolid.scale.y = 1 - 0.03 * press;

  const balZ = samp(PHYS.balZ, tt);
  const bal = objOf(D.balBike);
  if (bal) {
    bal.position.z = balZ;
    bal.visible = tt >= 48.5 && tt <= 57.62;
    spinBike(D.balBike || bal, balZ - Z0.bal, 0.34);
  }
  if (D.balLean) D.balLean.rotation.z = samp(PHYS.balLean, tt);

  const starley = D.starley;
  if (starley && starley.userData) {
    const u = starley.userData;
    if (u.armR) u.armR.rotation.x = -0.6 + 0.15 * Math.sin(tt * 0.8);
    if (u.head) u.head.rotation.y = 0.25 * Math.sin(tt * 0.5);
  }

  if (D.cartRock) D.cartRock.rotation.z = -0.04 + samp(PHYS.cartRock, tt);
  const horse = D.horseHead;
  if (horse) horse.rotation.x = 0.08 + 0.12 * Math.sin(tt * 1.15);
  const woman = D.womanD;
  if (woman && woman.userData) {
    const u = woman.userData;
    if (u.head) u.head.rotation.y = 0.3 * Math.sin(tt * 0.55);
    if (u.torso) u.torso.scale.y = 1 + 0.012 * Math.sin(tt * 2.1);
    if (u.armL) u.armL.rotation.x = 0.05 * Math.sin(tt * 1.4);
  }

  const brothers = [D.brother1, D.brother2].filter(Boolean);
  for (let i = 0; i < brothers.length; i++) {
    const b = brothers[i];
    const u = b.userData || {};
    const busy = tt >= 76 && tt <= 80.6;
    let arm = Math.sin(tt * 2.2 + i * 1.7) * 0.28;
    if (busy) {
      arm = i === 0 ? -0.35 : 0.15;
      if (i === 0) {
        const th = ss(76.0, 76.45, tt) * (1 - ss(76.55, 77.1, tt));
        arm = lerp(arm, -2.3, th);
      }
    }
    if (u.armR) u.armR.rotation.x = arm;
    if (u.armL) u.armL.rotation.x = -arm * 0.4;
    const look = ss(78.3, 78.8, tt) * (1 - ss(82.5, 82.9, tt));
    if (u.head) u.head.rotation.x = -0.55 * look + 0.05 * Math.sin(tt * 0.9 + i);
  }

  const plane = D.plane;
  if (plane) {
    const px = samp(PHYS.planeX, tt);
    const py = samp(PHYS.planeY, tt);
    const pz = samp(PHYS.planeZ, tt);
    const hand = brothers[0] && brothers[0].userData && brothers[0].userData.handR;
    if (tt < 76.0 && hand) {
      brothers[0].updateMatrixWorld();
      hand.getWorldPosition(_tmpV);
      plane.position.copy(_tmpV);
    } else {
      plane.position.set(px, py, pz);
    }
    plane.rotation.x = tt > 77.3 ? -0.4 : -samp(PHYS.planePitch, tt);
    plane.rotation.z = 0.15 * Math.sin(tt * 3.2) * (1 - ss(80, 82, tt));
  }

  const laundry = D.laundry;
  if (laundry) {
    const segs = (laundry.children || []).filter((c) => c.geometry && c.geometry.type === 'PlaneGeometry');
    for (let i = 0; i < segs.length; i++) {
      segs[i].rotation.x = Math.sin(tt * 2.6 + i * 0.9) * 0.18;
      segs[i].rotation.z = Math.cos(tt * 2.1 + i * 0.7) * 0.1;
    }
  }

  const crow = D.crow;
  if (crow && crow.userData && crow.userData.head) {
    crow.userData.head.rotation.y = 0.5 * Math.sin(tt * 1.7) + 0.2 * Math.sin(tt * 4.3);
  }

  const ridersE = D.ridersE || [];
  for (let i = 0; i < ridersE.length; i++) {
    const r = ridersE[i];
    if (!r || !r.g) continue;
    const dist = r.v * tt;
    r.g.position.z = wrapRange(r.z0 + r.dir * dist, -19, 19);
    const wa = dist / 0.32;
    if (r.wheelF) r.wheelF.rotation.x = wa;
    if (r.wheelR) r.wheelR.rotation.x = wa;
    if (r.crank) r.crank.rotation.x = wa * 0.9;
    const pedal = Math.sin(wa + r.phase);
    if (r.legL) r.legL.rotation.x = -0.5 + pedal * 0.45;
    if (r.legR) r.legR.rotation.x = -0.5 - pedal * 0.45;
  }

  if (D.boatE && D.boatE.g) D.boatE.g.position.z = -16 + ((tt * 0.45) % 32);

  const barU = ss(95.0, 97.5, tt);
  const spring = (1 - Math.exp(-3 * barU) * Math.cos(8 * barU)) / (1 - Math.exp(-3) * Math.cos(8));
  if (D.barBike && D.barBike.g) D.barBike.g.scale.y = Math.max(0.02, 1.55 * spring);
  if (D.barPeople && D.barPeople.g) D.barPeople.g.scale.y = Math.max(0.02, 1.15 * spring);

  const kidZ = samp(PHYS.kidZ, tt);
  const kid = objOf(D.kidBike);
  if (kid) {
    kid.position.z = kidZ;
    if (D.kidWheels) { const ka = (kidZ - Z0.kid) / 0.25; D.kidWheels.f.rotation.x = ka; D.kidWheels.r.rotation.x = ka; }
  }
  if (D.kidLean) D.kidLean.rotation.z = samp(PHYS.kidLean, tt);
  const adult = D.adultF;
  if (adult) {
    adult.position.z = kidZ - 0.5;
    animateWalk(figOf(adult), tt, 5.4, 0.6, 0.45);
  }
  if (D.lampF && D.lampF.material) D.lampF.material.emissiveIntensity = 1.2 * (GOLDEN ? 1.35 : 1);

  const birdUnits = D.birdUnits || [];
  const birdWins = D.birdWindows || [];
  for (let i = 0; i < birdUnits.length; i++) {
    const bird = birdUnits[i];
    const ud = bird.userData || {};
    let win = null;
    for (let wI = 0; wI < birdWins.length; wI++) {
      if (tt >= birdWins[wI].t0 && tt <= birdWins[wI].t1) { win = birdWins[wI]; break; }
    }
    bird.visible = !!win;
    if (!win) continue;
    const u = (tt - win.t0) / (win.t1 - win.t0);
    bird.position.set(
      lerp(win.from.x, win.to.x, u) + (ud.dx || 0),
      lerp(win.from.y, win.to.y, u) + (ud.dy || 0),
      lerp(win.from.z, win.to.z, u) + (ud.dz || 0)
    );
    bird.rotation.y = Math.atan2(win.to.x - win.from.x, win.to.z - win.from.z);
    const flap = 0.55 * Math.sin(tt * 9 + (ud.off || 0));
    if (ud.wl) ud.wl.rotation.z = flap;
    if (ud.wr) ud.wr.rotation.z = -flap;
  }

  camPose(tt, _camP, _camT);
  const app = window.__app;
  if (app && app.camera) {
    app.camera.position.copy(_camP);
    if (app.controls && app.controls.target) {
      app.controls.target.copy(_camT);
      if (app.controls.update) app.controls.update();
    }
    app.camera.lookAt(_camT);
  }

  for (let i = 0; i < CARDS.length; i++) {
    const c = CARDS[i];
    if (!c[0]) continue;
    const o = clamp(Math.min((tt - c[1]) / 0.3, (c[2] - tt) / 0.3), 0, 1);
    c[0].style.opacity = o.toFixed(3);
  }
  if (hookEl) hookEl.style.transform = `scale(${(1 + 0.015 * Math.sin(tt * 2.2)).toFixed(4)})`;

  const w0 = samp(PHYS.wheelRev, 41.6);
  const p0 = samp(PHYS.pedalRev, 41.6);
  const dw = wheelRev - w0;
  const dp = pedalRev - p0;
  const ratio = tt >= 41.6 && dp > 0.01 ? clamp(dw / dp, 0, 2.75) : 0;
  setText(gearEl, fmtRatio(ratio));

  if (billionEl) {
    if (tt >= 92.6) {
      setText(billionEl, '1.000.000.000+');
    } else {
      const u = ss(90.6, 92.6, tt);
      const e = 1 - Math.pow(1 - u, 3);
      setText(billionEl, fmtID(Math.floor(1e9 * e)));
    }
  }
}

applyFrame(0);
window.__recordFrame = (t) => applyFrame(t + TOFF);
return { group, recordFrame: (t) => applyFrame(t + TOFF) };
}
