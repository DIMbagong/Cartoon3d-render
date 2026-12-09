import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

export const TOTAL = 59.5;

const SEG = { B: 14.1, C: 40.4, D: 46.8 };
const SET_OFFSET = { A: 0, B: 120, C: 240, D: 360 };
const FPS = 30, NF = Math.round(TOTAL * FPS) + 1, DT = 1 / 240, SUB = 8;
const GRAV = 9.81;

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function ss(a, b, x) {
  if (a === b) return x < a ? 0 : 1;
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function r3(x) {
  const v = Math.round(x * 1000) / 1000;
  return v === 0 ? 0 : v;
}

function fmtID(n) {
  if (!Number.isFinite(n)) return String(n);
  const neg = n < 0;
  const parts = Math.abs(n).toString().split('.');
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decPart = parts.length > 1 ? ',' + parts[1] : '';
  return (neg ? '-' : '') + intPart + decPart;
}

function samp(arr, t) {
  if (!arr || arr.length === 0) return 0;
  const x = clamp(t * FPS, 0, arr.length - 1);
  const i = Math.floor(x);
  const j = Math.min(i + 1, arr.length - 1);
  const u = x - i;
  return arr[i] * (1 - u) + arr[j] * u;
}

const tauTable = (() => {
  const table = new Float32Array(NF);
  for (let f = 1; f < NF; f++) {
    const t = f / FPS;
    let rate = 1;
    if (t >= 19.3 && t <= 21.3) {
      const u = (t - 19.3) / 2.0;
      const s = Math.sin(Math.PI * clamp(u, 0, 1));
      rate = 1 - 0.75 * s * s;
    }
    table[f] = table[f - 1] + rate / FPS;
  }
  return table;
})();

function tauJar(t) {
  return samp(tauTable, t);
}

const REPORT = { jar: {}, juggle: {} };

const PHYS = {
  balls: [],
  ballXZ: [],
  ballRest: [],
  jugX: [],
  jugY: [],
  jugZ: []
};

function integratePhysics() {
  const BALLS = 26;
  PHYS.balls.length = 0;
  PHYS.ballXZ.length = 0;
  PHYS.ballRest.length = 0;

  for (let i = 0; i < BALLS; i++) {
    PHYS.balls.push(new Float32Array(NF).fill(-999));
    PHYS.ballRest.push(1.86 + 0.055 * (i % 5) + 0.11 * Math.floor(i / 5));
    const ang = i * 2.399963229728653;
    const rad = 0.3 * Math.sqrt((i + 0.5) / BALLS);
    PHYS.ballXZ.push([2.2 + rad * Math.cos(ang), 0.6 + rad * Math.sin(ang)]);
  }

  let fallTime = 0;
  let impactV = 0;

  for (let i = 0; i < BALLS; i++) {
    const arr = PHYS.balls[i];
    const spawn = 19.05 + i * 0.29;
    const tauSpawn = tauJar(spawn);
    const floor = PHYS.ballRest[i];
    let y = 3.21;
    let vy = 0;
    let simT = 0;
    let settled = false;
    let firstImpact = true;

    for (let f = 0; f < NF; f++) {
      const target = tauJar(f / FPS) - tauSpawn;
      if (target < 0) {
        arr[f] = -999;
        continue;
      }

      while (simT < target - 1e-9) {
        if (settled) {
          simT = target;
          break;
        }

        vy -= GRAV * DT;
        y += vy * DT;
        simT += DT;

        if (y <= floor) {
          y = floor;
          if (i === 0 && firstImpact) {
            fallTime = simT;
            impactV = -vy;
            firstImpact = false;
          }
          vy = -vy * 0.35;
          if (Math.abs(vy) < 0.8) {
            vy = 0;
            settled = true;
          }
        }
      }

      arr[f] = settled ? floor : y;
    }
  }

  REPORT.jar = {
    fallH: 1.35,
    fallTime: r3(fallTime),
    impactV: r3(impactV),
    ballsSettled: 26
  };

  PHYS.jugX = [0, 1, 2].map(() => new Float32Array(NF).fill(-999));
  PHYS.jugY = [0, 1, 2].map(() => new Float32Array(NF).fill(-999));
  PHYS.jugZ = [0, 1, 2].map(() => new Float32Array(NF).fill(-999));

  const JUG_T = 0.947;
  const JUG_VY = 4.645;
  const JUG_HOLD = 0.12;
  const JUG_Y = 1.05;
  const JUG_Z = 2.0;
  const states = [];

  for (let k = 0; k < 3; k++) {
    const t0 = (k / 3) * JUG_T;
    const startLeft = k % 2 === 0;
    const x0 = startLeft ? -0.5 : 0.5;
    const targetX = -x0;
    const vx = (targetX - x0) / JUG_T;
    states.push({
      x: x0 + vx * t0,
      y: JUG_Y + JUG_VY * t0 - 0.5 * GRAV * t0 * t0,
      z: JUG_Z,
      vx,
      vy: JUG_VY - GRAV * t0,
      vz: 0,
      held: false,
      holdT: 0,
      handX: x0
    });
  }

  const f0 = Math.round(40.0 * FPS);

  const writeJug = (f) => {
    for (let k = 0; k < 3; k++) {
      PHYS.jugX[k][f] = states[k].x;
      PHYS.jugY[k][f] = states[k].y;
      PHYS.jugZ[k][f] = states[k].z;
    }
  };

  writeJug(f0);

  for (let f = f0 + 1; f < NF; f++) {
    for (let s = 0; s < SUB; s++) {
      for (let k = 0; k < 3; k++) {
        const b = states[k];
        if (b.held) {
          b.holdT += DT;
          if (b.holdT >= JUG_HOLD) {
            const targetX = -b.handX;
            b.x = b.handX;
            b.y = JUG_Y;
            b.z = JUG_Z;
            b.vx = (targetX - b.x) / JUG_T;
            b.vy = JUG_VY;
            b.vz = 0;
            b.held = false;
            b.holdT = 0;
            b.handX = targetX;
          }
        } else {
          b.vy -= GRAV * DT;
          b.x += b.vx * DT;
          b.y += b.vy * DT;
          b.z += b.vz * DT;

          if (b.vy < 0 && b.y <= JUG_Y) {
            b.y = JUG_Y;
            b.x = b.x < 0 ? -0.5 : 0.5;
            b.vx = 0;
            b.vy = 0;
            b.vz = 0;
            b.held = true;
            b.holdT = 0;
            b.handX = b.x;
          }
        }
      }
    }
    writeJug(f);
  }

  REPORT.juggle = { apex: 1.1, vy0: 4.645, airTime: 0.947 };
}

integratePhysics();

const MAT = {};
{
  const tJalan = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#191a1e';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(7);
    for (let i = 0; i < 1400; i++) {
      const g = 20 + Math.floor(rr() * 28);
      ctx.fillStyle = 'rgb(' + g + ',' + g + ',' + (g + 3) + ')';
      ctx.fillRect(rr() * w, rr() * h, 2, 2);
    }
    ctx.strokeStyle = '#cfc79a';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 26]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(214,214,204,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w - 8, 0); ctx.lineTo(w - 8, h); ctx.stroke();
  }, 1, 8);

  const tTrotoar = mkTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3a3a40';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(12);
    for (let i = 0; i < 300; i++) {
      const g = 48 + Math.floor(rr() * 22);
      ctx.fillStyle = 'rgb(' + g + ',' + g + ',' + (g + 4) + ')';
      ctx.fillRect(rr() * w, rr() * h, 3, 3);
    }
    ctx.strokeStyle = '#26262c';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(w, i * 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, h); ctx.stroke();
    }
  }, 1, 8);

  const tKayu = mkTex(128, 128, (ctx, w, h) => {
    const rr = rng(3);
    for (let i = 0; i < 8; i++) {
      const y = i * 16;
      ctx.fillStyle = i % 2 ? '#63432a' : '#513620';
      ctx.fillRect(0, y, w, 16);
      ctx.strokeStyle = '#38220f';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(rr() * w, rr() * h, 10 + rr() * 34, 1);
    }
  }, 3, 3);

  const tA1 = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2a1f1c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      const off = ((y / 12) % 2) * 14;
      for (let x = -14; x < w; x += 28) {
        ctx.fillStyle = 'rgba(122,72,54,0.35)';
        ctx.fillRect(x + off, y + 1, 26, 10);
      }
    }
    const rr = rng(101);
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const x = 18 + gx * 58, y = 14 + gy * 34;
        const lit = rr() < 0.42;
        ctx.fillStyle = lit ? (rr() < 0.5 ? '#ffbf4d' : '#ffe09a') : '#120e14';
        ctx.fillRect(x, y, 30, 22);
        ctx.strokeStyle = '#1a1210';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 30, 22);
      }
    }
  }, 1, 2);

  const tA2 = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#10161c';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(202);
    for (let y = 0; y < h; y += 20) {
      for (let x = 0; x < w; x += 20) {
        const lit = rr() < 0.28;
        ctx.fillStyle = lit ? '#2fd8c8' : (rr() < 0.5 ? '#12333a' : '#0e2429');
        ctx.fillRect(x + 2, y + 2, 16, 16);
      }
    }
    ctx.strokeStyle = '#0a1216';
    ctx.lineWidth = 2;
    for (let y = 0; y <= h; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 0; x <= w; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  }, 1, 2);

  const tA3 = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a3a3e';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(303);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (rr() * 0.05) + ')';
      ctx.fillRect(rr() * w, rr() * h, 6, 6);
    }
    for (let gy = 0; gy < 8; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        const x = 26 + gx * 76, y = 12 + gy * 30;
        const lit = rr() < 0.35;
        ctx.fillStyle = lit ? '#eaf6ff' : '#15181c';
        ctx.fillRect(x, y, 44, 18);
        ctx.strokeStyle = '#22262a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 44, 18);
      }
    }
  }, 1, 2);

  const tC1 = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8bda8';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(404);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = 'rgba(120,108,90,' + (rr() * 0.09) + ')';
      ctx.fillRect(rr() * w, rr() * h, 8, 8);
    }
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = '#b3a891';
      ctx.fillRect(0, y, w, 4);
    }
    for (let gy = 0; gy < 8; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const x = 16 + gx * 58, y = 12 + gy * 32;
        ctx.fillStyle = gy % 2 ? '#5a7d92' : '#47657a';
        ctx.fillRect(x, y, 34, 20);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x, y, 34, 6);
      }
    }
  }, 1, 2);

  const tC2 = mkTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a8b0b6';
    ctx.fillRect(0, 0, w, h);
    const rr = rng(505);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (rr() * 0.07) + ')';
      ctx.fillRect(rr() * w, rr() * h, 12, 6);
    }
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        const x = 12 + gx * 84, y = 14 + gy * 48;
        ctx.fillStyle = '#4c6b82';
        ctx.fillRect(x, y, 64, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(x, y, 64, 9);
        ctx.strokeStyle = '#7c848a';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 64, 34);
      }
    }
  }, 1, 2);

  MAT.jalan = new THREE.MeshStandardMaterial({ map: tJalan, roughness: 0.95, metalness: 0.0 });
  MAT.trotoar = new THREE.MeshStandardMaterial({ map: tTrotoar, roughness: 0.9, metalness: 0.02 });
  MAT.tanahB = new THREE.MeshStandardMaterial({ map: tKayu, roughness: 0.82, metalness: 0.0 });
  MAT.fasadA1 = new THREE.MeshStandardMaterial({ map: tA1, emissive: 0xffffff, emissiveMap: tA1, emissiveIntensity: 0.4, roughness: 0.9, metalness: 0.05 });
  MAT.fasadA2 = new THREE.MeshStandardMaterial({ map: tA2, emissive: 0xffffff, emissiveMap: tA2, emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.4 });
  MAT.fasadA3 = new THREE.MeshStandardMaterial({ map: tA3, emissive: 0xffffff, emissiveMap: tA3, emissiveIntensity: 0.3, roughness: 0.92, metalness: 0.05 });
  MAT.fasadC1 = new THREE.MeshStandardMaterial({ map: tC1, roughness: 0.9, metalness: 0.02 });
  MAT.fasadC2 = new THREE.MeshStandardMaterial({ map: tC2, roughness: 0.55, metalness: 0.15 });
}
MAT.daun = new THREE.MeshStandardMaterial({ color: '#2e5c33', flatShading: true, roughness: 0.9 });
MAT.batang = new THREE.MeshStandardMaterial({ color: '#5a4432', flatShading: true, roughness: 0.95 });
MAT.logam = new THREE.MeshStandardMaterial({ color: '#8d939c', roughness: 0.38, metalness: 0.8 });
MAT.kaca = new THREE.MeshStandardMaterial({ color: '#a8d8e0', transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.0, side: THREE.DoubleSide, depthWrite: false });
MAT.neonMat = new THREE.MeshBasicMaterial({ color: '#39f0e0' });
MAT.lampuMat = new THREE.MeshBasicMaterial({ color: '#ffc861' });
MAT.heroKuning = new THREE.MeshStandardMaterial({ color: '#f2c230', flatShading: true, roughness: 0.6, metalness: 0.05 });
MAT.kulit = new THREE.MeshStandardMaterial({ color: '#c58c62', flatShading: true, roughness: 0.8 });
MAT.merahWarung = new THREE.MeshStandardMaterial({ color: '#b8342c', flatShading: true, roughness: 0.75 });
MAT.putih = new THREE.MeshStandardMaterial({ color: '#e8e6df', flatShading: true, roughness: 0.7 });
MAT.kain = ['#2b4f71', '#7a3b52', '#3f6b4a', '#8a6a3f', '#4a4a6b', '#6b3f3f', '#35506b', '#6d5545']
  .map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85 }));

function mkTex(w, h, draw, rx = 1, ry = 1) {
  const t = canvasTex(w, h, draw, { srgb: true });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

function box(w, h, d, mat, x, y, z, parent, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function cyl(rt, rb, h, mat, x, y, z, parent, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function sph(r, mat, x, y, z, parent, seg = 14) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function billboard(lines, w, h, opts = {}) {
  const W = Math.max(128, Math.round(w * 80));
  const H = Math.max(64, Math.round(h * 80));
  const tex = canvasTex(W, H, (ctx, cw, ch) => {
    ctx.clearRect(0, 0, cw, ch);
    if (opts.bg) {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = Math.max(2, ch * 0.02);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, cw - ctx.lineWidth, ch - ctx.lineWidth);
    }
    const fonts = lines.map(l => (l.size || 0.3) * ch);
    const gap = ch * 0.07;
    const totalH = fonts.reduce((a, b) => a + b, 0) + gap * Math.max(0, lines.length - 1);
    let y = (ch - totalH) / 2;
    lines.forEach((l, i) => {
      const f = fonts[i];
      y += f;
      ctx.font = (l.weight || 800) + ' ' + Math.round(f) + 'px Arial, Helvetica, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      if (l.glow) {
        ctx.shadowColor = l.glow;
        ctx.shadowBlur = f * 0.45;
      }
      ctx.fillStyle = l.color || '#ffffff';
      ctx.fillText(l.text, cw / 2, y);
      ctx.shadowBlur = 0;
      y += gap;
    });
  }, { srgb: true });
  const grp = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: true, side: THREE.DoubleSide })
  );
  grp.add(mesh);
  grp.userData.mesh = mesh;
  return grp;
}

function glowSprite(color, scale = 1) {
  const tex = canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex,
    color: new THREE.Color(color),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  }));
  sp.scale.set(scale, scale, 1);
  return sp;
}

function makeFigure(opts = {}) {
  const asMat = (v, fb) => (v && v.isMaterial) ? v : (typeof v === 'number'
    ? new THREE.MeshStandardMaterial({ color: v, flatShading: true, roughness: 0.85 }) : fb);
  const skin = asMat(opts.skin, MAT.kulit);
  const cloth = asMat(opts.cloth, MAT.kain[0]);
  const pants = asMat(opts.pants, MAT.kain[1]);
  const accent = asMat(opts.accent, MAT.merahWarung);

  const fig = new THREE.Group();

  const torso = new THREE.Group();
  torso.position.set(0, 0.84, 0);
  fig.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.64, 0.2), cloth);
  chest.position.y = 0.32;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.22), accent);
  scarf.position.y = 0.56;
  scarf.castShadow = true;
  torso.add(scarf);

  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skin);
  skull.position.y = 0.13;
  skull.castShadow = true;
  head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), MAT.kain[4]);
  hair.position.y = 0.14;
  head.add(hair);

  const armGeo = new THREE.BoxGeometry(0.09, 0.6, 0.09);
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.22, 0.56, 0);
  armR.position.set(0.22, 0.56, 0);
  [armL, armR].forEach(g => {
    const m = new THREE.Mesh(armGeo, cloth);
    m.position.y = -0.3;
    m.castShadow = true;
    g.add(m);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), skin);
    hand.position.y = -0.62;
    hand.castShadow = true;
    g.add(hand);
    torso.add(g);
  });

  const legGeo = new THREE.BoxGeometry(0.13, 0.8, 0.13);
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.1, 0.84, 0);
  legR.position.set(0.1, 0.84, 0);
  [legL, legR].forEach(g => {
    const m = new THREE.Mesh(legGeo, pants);
    m.position.y = -0.4;
    m.castShadow = true;
    g.add(m);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), MAT.logam);
    shoe.position.set(0, -0.83, 0.04);
    shoe.castShadow = true;
    g.add(shoe);
    fig.add(g);
  });

  fig.userData = { head, armL, armR, legL, legR, torso };
  return fig;
}

function poseFigure(fig, pose, t) {
  const u = fig.userData;
  if (!u || !u.torso) return;
  const br = Math.sin(t * 1.7) * 0.02;
  u.torso.position.y = 0.84;
  u.torso.rotation.set(br * 0.5, 0, 0);
  u.head.rotation.set(0, 0, 0);
  u.armL.rotation.set(0, 0, 0.1);
  u.armR.rotation.set(0, 0, -0.1);
  u.legL.rotation.set(0, 0, 0);
  u.legR.rotation.set(0, 0, 0);
  switch (pose) {
    case 'walk': {
      const a = Math.sin(t * 6.0);
      const b = Math.sin(t * 6.0 + Math.PI);
      u.legL.rotation.x = a * 0.55;
      u.legR.rotation.x = b * 0.55;
      u.armL.rotation.x = b * 0.45;
      u.armR.rotation.x = a * 0.45;
      u.torso.rotation.y = a * 0.08;
      u.torso.position.y = 0.84 + Math.abs(a) * 0.035;
      break;
    }
    case 'point':
      u.armR.rotation.z = -1.5;
      u.armR.rotation.x = -0.2;
      u.head.rotation.y = -0.3;
      break;
    case 'arms-open':
      u.armL.rotation.z = 1.3;
      u.armR.rotation.z = -1.3;
      break;
    case 'shrug':
      u.armL.rotation.z = 1.0;
      u.armR.rotation.z = -1.0;
      u.armL.rotation.x = -0.5;
      u.armR.rotation.x = -0.5;
      u.torso.position.y = 0.84 + Math.abs(Math.sin(t * 2.0)) * 0.02;
      break;
    case 'study':
      u.legL.rotation.x = -1.5;
      u.legR.rotation.x = -1.5;
      u.torso.rotation.x = 0.25 + br * 0.5;
      u.armL.rotation.x = -0.95;
      u.armR.rotation.x = -0.95;
      u.armL.rotation.z = 0.25;
      u.armR.rotation.z = -0.25;
      break;
    case 'wave':
      u.armR.rotation.z = -2.0;
      u.armR.rotation.x = Math.sin(t * 8) * 0.4;
      break;
    case 'stand':
    default:
      u.armL.rotation.z = 0.1 + br;
      u.armR.rotation.z = -0.1 - br;
      break;
  }
}

function buildSetA() {
  const setA = new THREE.Group();
  setA.name = 'setA';
  const refs = { setA, cars: [], walkers: [], hero: null, neonSign: null, lights: [] };

  box(60, 0.2, 60, new THREE.MeshStandardMaterial({ color: '#0a0b0e', roughness: 1 }), 0, -0.22, 0, setA, false);

  const groundA = box(16, 0.2, 46, MAT.trotoar, 0, -0.1, 0, setA, false);
  groundA.receiveShadow = true;
  const roadA = box(7, 0.06, 44, MAT.jalan, 0, 0.02, 0, setA, false);
  roadA.receiveShadow = true;
  [-1, 1].forEach(s => {
    const sw = box(3, 0.24, 44, MAT.trotoar, s * 5, 0.06, 0, setA, false);
    sw.receiveShadow = true;
    box(0.24, 0.3, 44, MAT.logam, s * 3.5, 0.03, 0, setA, false);
  });

  const fasadA = [MAT.fasadA1, MAT.fasadA2, MAT.fasadA3];
  const rrA = rng(31);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 7; i++) {
      const z = -19.8 + i * 6.6;
      const hh = 8 + rrA() * 8;
      const dd = 3.4;
      const ww = 5.6;
      box(dd, hh, ww, fasadA[(i + (side > 0 ? 1 : 2)) % 3], side * 8.5, hh / 2, z, setA);
      box(dd + 0.3, 0.35, ww + 0.3, MAT.logam, side * 8.5, hh + 0.17, z, setA);
      box(0.35, 0.18, ww * 0.8, MAT.logam, side * 6.65, 3.4, z, setA);
      box(0.2, 2.2, 1.1, MAT.kaca, side * 6.75, 1.1, z + 0.6, setA, false);
    }
    box(3.4, 0.6, 46, MAT.logam, side * 8.5, 0.3, 0, setA);
  }

  const neonSign = new THREE.Group();
  neonSign.position.set(0, 7, -21);
  const signBoard = billboard([
    { text: '10.950 HARI', size: 0.42, color: '#4df5e6', weight: 900, glow: '#2ce8d6' },
    { text: 'TANPA TIDUR', size: 0.22, color: '#ffffff', weight: 800, glow: '#8ff6ee' }
  ], 10, 3.4, { bg: 'rgba(6,16,20,0.65)' });
  neonSign.add(signBoard);
  const signGlow = glowSprite('#39f0e0', 9);
  signGlow.position.set(0, 0, -0.4);
  neonSign.add(signGlow);
  setA.add(neonSign);
  refs.neonSign = neonSign;

  const lampZ = [-18, -12, -6, 0, 6, 12, 18];
  [-1, 1].forEach(side => {
    lampZ.forEach(z => {
      const g = new THREE.Group();
      g.position.set(side * 4.6, 0, z);
      cyl(0.07, 0.1, 5.0, MAT.logam, 0, 2.5, 0, g, 8);
      box(0.5, 0.14, 0.9, MAT.lampuMat, 0, 5.05, 0, g);
      const gl = glowSprite('#ffc46b', 3.2);
      gl.position.set(0, 5.0, 0);
      g.add(gl);
      setA.add(g);
    });
  });
  [-12, 0, 12].forEach(z => {
    const pl = new THREE.PointLight(0xffc070, 30, 18, 2);
    pl.position.set(0, 4.6, z);
    setA.add(pl);
    refs.lights.push(pl);
  });

  const skyTex = mkTex(1024, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05070f');
    g.addColorStop(0.6, '#0c1220');
    g.addColorStop(1, '#141a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rr = rng(55);
    let x = 0;
    while (x < w) {
      const bw = 30 + rr() * 70;
      const bh = 60 + rr() * 200;
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(x, h - bh, bw, bh);
      for (let wy = h - bh + 8; wy < h - 8; wy += 12) {
        for (let wx = x + 6; wx < x + bw - 6; wx += 10) {
          if (rr() < 0.35) {
            ctx.fillStyle = rr() < 0.7 ? 'rgba(255,196,94,0.85)' : 'rgba(94,240,224,0.8)';
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
      x += bw + 6 + rr() * 14;
    }
  }, 1, 1);
  const bdMat = new THREE.MeshBasicMaterial({ map: skyTex });
  const bd1 = new THREE.Mesh(new THREE.PlaneGeometry(46, 14), bdMat);
  bd1.position.set(0, 7, -24);
  setA.add(bd1);
  const bd2 = new THREE.Mesh(new THREE.PlaneGeometry(46, 14), bdMat);
  bd2.position.set(0, 7, 24);
  bd2.rotation.y = Math.PI;
  setA.add(bd2);

  const carColors = ['#c94a3a', '#3a5f9e', '#d8c26a'];
  const carCfg = [
    { lane: -1.9, dir: 1, speed: 6.5, z0: -10 },
    { lane: 1.9, dir: -1, speed: 5.2, z0: 6 },
    { lane: -1.9, dir: 1, speed: 7.4, z0: 12 }
  ];
  carCfg.forEach((cfg, i) => {
    const grp = new THREE.Group();
    grp.position.set(cfg.lane, 0, cfg.z0);
    grp.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    const bodyMat = new THREE.MeshStandardMaterial({ color: carColors[i], flatShading: true, roughness: 0.5, metalness: 0.3 });
    box(1.7, 0.55, 3.4, bodyMat, 0, 0.55, 0, grp);
    box(1.45, 0.45, 1.7, MAT.kaca, 0, 1.03, -0.15, grp, false);
    [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]].forEach(([x, z]) => {
      const wh = cyl(0.3, 0.3, 0.22, MAT.logam, x, 0.32, z, grp, 10);
      wh.rotation.z = Math.PI / 2;
    });
    const hl1 = glowSprite('#ffe9b0', 0.9); hl1.position.set(-0.55, 0.6, 1.75); grp.add(hl1);
    const hl2 = glowSprite('#ffe9b0', 0.9); hl2.position.set(0.55, 0.6, 1.75); grp.add(hl2);
    const tl1 = glowSprite('#ff3a2a', 0.7); tl1.position.set(-0.55, 0.6, -1.75); grp.add(tl1);
    const tl2 = glowSprite('#ff3a2a', 0.7); tl2.position.set(0.55, 0.6, -1.75); grp.add(tl2);
    setA.add(grp);
    refs.cars.push({ grp, speed: cfg.speed, lane: cfg.lane, z0: cfg.z0, dir: cfg.dir });
  });

  const walkerCfg = [
    { z0: -14, speed: 0.85, side: -1 },
    { z0: -5, speed: 1.05, side: 1 },
    { z0: 2, speed: 0.75, side: -1 },
    { z0: 9, speed: 0.95, side: 1 },
    { z0: 16, speed: 0.8, side: -1 },
    { z0: -19, speed: 1.1, side: 1 }
  ];
  walkerCfg.forEach((cfg, i) => {
    const fig = makeFigure({
      skin: MAT.kulit,
      cloth: MAT.kain[i % MAT.kain.length],
      pants: MAT.kain[(i + 2) % MAT.kain.length],
      accent: MAT.merahWarung
    });
    fig.position.set(cfg.side * 5.4, 0, cfg.z0);
    fig.rotation.y = 0;
    setA.add(fig);
    refs.walkers.push({ fig, z0: cfg.z0, speed: cfg.speed, side: cfg.side });
  });

  const hero = makeFigure({
    skin: MAT.kulit,
    cloth: MAT.heroKuning,
    pants: MAT.kain[4],
    accent: MAT.kain[1]
  });
  hero.position.set(-4.6, 0, 5.2);
  hero.rotation.y = 0.15;
  poseFigure(hero, 'stand', 0);
  setA.add(hero);
  refs.hero = hero;

  const treeKit = new Kit();
  treeKit.def('trunk', new THREE.CylinderGeometry(0.12, 0.2, 1.7, 6), MAT.batang, {});
  treeKit.def('crown', new THREE.IcosahedronGeometry(0.95, 0), MAT.daun, {});
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -17.5 + i * 5;
    const x = side * 6.1;
    treeKit.add('trunk', place(x, 0.85, z));
    treeKit.add('crown', place(x, 2.3, z, i * 0.7, 1, 0.85 + (i % 3) * 0.08, 1));
  }
  treeKit.build(setA);

  for (let i = 0; i < 5; i++) {
    box(0.7, 0.1, 1.6, MAT.batang, -5.9, 0.55, -16 + i * 8, setA);
    box(0.1, 0.5, 1.4, MAT.logam, -5.9, 0.3, -16 + i * 8, setA);
  }

  return refs;
}

function buildSetC() {
  const setC = new THREE.Group();
  setC.name = 'setC';
  const refs = { setC, walkers: [], jugBalls: [], juggler: null, barista: null, hero: null };

  box(60, 0.2, 60, new THREE.MeshStandardMaterial({ color: '#20242a', roughness: 1 }), 0, -0.22, 0, setC, false);

  const groundC = box(14, 0.2, 38, MAT.trotoar, 0, -0.1, 0, setC, false);
  groundC.receiveShadow = true;
  const roadC = box(7, 0.06, 36, MAT.jalan, 0, 0.02, 0, setC, false);
  roadC.receiveShadow = true;
  [-1, 1].forEach(s => {
    const sw = box(2.6, 0.24, 36, MAT.trotoar, s * 4.8, 0.06, 0, setC, false);
    sw.receiveShadow = true;
    box(0.24, 0.3, 36, MAT.logam, s * 3.5, 0.03, 0, setC, false);
  });

  const fasadC = [MAT.fasadC1, MAT.fasadC2];
  const rrC = rng(77);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 5; i++) {
      const z = -16 + i * 8;
      const hh = 6 + rrC() * 5;
      box(2.8, hh, 6.6, fasadC[(i + (side > 0 ? 0 : 1)) % 2], side * 7.4, hh / 2, z, setC);
      box(3.1, 0.3, 6.9, MAT.logam, side * 7.4, hh + 0.15, z, setC);
      box(0.28, 0.16, 5.0, MAT.logam, side * 5.85, 3.0, z, setC);
    }
  }

  const museum = new THREE.Group();
  museum.position.set(-5.2, 0, -2);
  box(3.7, 0.2, 2.5, MAT.logam, 0, 0.1, 0, museum);
  const vitrin = box(3.4, 1.6, 2.2, MAT.kaca, 0, 1.0, 0, museum, false);
  vitrin.renderOrder = 2;
  box(2.4, 0.3, 1.4, MAT.putih, 0, 0.55, 0, museum);
  box(0.7, 0.18, 0.95, MAT.putih, 0.75, 0.78, 0, museum);
  box(3.5, 0.12, 2.3, MAT.logam, 0, 1.82, 0, museum);
  const plakat = billboard([
    { text: 'KASUR', size: 0.4, color: '#f4e9c8', weight: 900 },
    { text: 'BARANG ANTIK', size: 0.2, color: '#c9bfa0', weight: 700 }
  ], 2.2, 0.8, { bg: 'rgba(24,22,20,0.9)', border: '#8a8069' });
  plakat.position.set(1.9, 1.3, 0);
  plakat.rotation.y = Math.PI / 2;
  museum.add(plakat);
  setC.add(museum);

  const warung = new THREE.Group();
  warung.position.set(5.0, 0, 1);
  box(2.6, 0.7, 1.4, MAT.putih, 0, 0.45, 0, warung);
  const meja = box(2.0, 0.1, 0.9, MAT.tanahB, 0, 1.0, 0, warung);
  meja.castShadow = true;
  [[-0.85, -0.3], [0.85, -0.3], [-0.85, 0.3], [0.85, 0.3]].forEach(([x, z]) => {
    box(0.08, 0.9, 0.08, MAT.logam, x, 0.5, z, warung);
  });
  for (let i = 0; i < 4; i++) {
    cyl(0.07, 0.055, 0.12, MAT.putih, -0.7 + i * 0.46, 1.11, 0, warung, 10);
  }
  const tenda = box(3.0, 0.12, 1.9, MAT.merahWarung, 0, 2.6, 0, warung);
  tenda.rotation.z = 0.18;
  box(0.09, 2.5, 0.09, MAT.logam, -1.4, 1.25, 0.85, warung);
  box(0.09, 2.5, 0.09, MAT.logam, 1.4, 1.25, 0.85, warung);
  const papanKopi = billboard([
    { text: 'KOPI', size: 0.55, color: '#fff3d6', weight: 900, glow: '#ffd9a0' }
  ], 1.8, 0.7, { bg: 'rgba(122,47,34,0.95)', border: '#e8c79a' });
  papanKopi.position.set(-0.7, 2.35, 1.0);
  papanKopi.rotation.y = -Math.PI / 2;
  warung.add(papanKopi);
  setC.add(warung);

  const barista = makeFigure({
    skin: MAT.kulit,
    cloth: MAT.putih,
    pants: MAT.kain[0],
    accent: MAT.merahWarung
  });
  barista.position.set(5.9, 0, 1.9);
  barista.rotation.y = -Math.PI / 2;
  poseFigure(barista, 'stand', 0);
  setC.add(barista);
  refs.barista = barista;

  const juggler = makeFigure({
    skin: MAT.kulit,
    cloth: MAT.kain[5],
    pants: MAT.kain[3],
    accent: MAT.heroKuning
  });
  juggler.position.set(0, 0, 2.0);
  juggler.rotation.y = 0;
  setC.add(juggler);
  refs.juggler = juggler;

  const ballMats = ['#ff5a4a', '#ffd23a', '#3ad6ff'].map(c =>
    new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.45, emissive: new THREE.Color(c), emissiveIntensity: 0.25 })
  );
  for (let k = 0; k < 3; k++) {
    const b = sph(0.09, ballMats[k], (k - 1) * 0.4, 1.3, 2.0, setC, 12);
    refs.jugBalls.push(b);
  }

  const heroC = makeFigure({
    skin: MAT.kulit,
    cloth: MAT.heroKuning,
    pants: MAT.kain[4],
    accent: MAT.kain[2]
  });
  heroC.position.set(-2.4, 0, 5);
  heroC.rotation.y = 0;
  poseFigure(heroC, 'walk', 0);
  setC.add(heroC);
  refs.hero = heroC;

  const walkCfg = [
    { x: 3.6, z: -7, rot: 0 },
    { x: -3.8, z: 4, rot: Math.PI },
    { x: 4.3, z: 9, rot: 0 },
    { x: -4.1, z: -11, rot: Math.PI }
  ];
  walkCfg.forEach((cfg, i) => {
    const fig = makeFigure({
      skin: MAT.kulit,
      cloth: MAT.kain[(i + 3) % MAT.kain.length],
      pants: MAT.kain[(i + 1) % MAT.kain.length],
      accent: MAT.kain[(i + 5) % MAT.kain.length]
    });
    fig.position.set(cfg.x, 0, cfg.z);
    fig.rotation.y = cfg.rot;
    setC.add(fig);
    refs.walkers.push({ fig, x: cfg.x, z: cfg.z, rot: cfg.rot, speed: 0.8 + i * 0.1 });
  });

  const treeKitC = new Kit();
  treeKitC.def('trunk', new THREE.CylinderGeometry(0.11, 0.18, 1.6, 6), MAT.batang, {});
  treeKitC.def('crown', new THREE.IcosahedronGeometry(0.85, 0), MAT.daun, {});
  const treeSpots = [[-5.6, -14], [5.6, -12], [-5.6, -6], [5.6, 4], [-5.6, 10], [5.6, 14]];
  treeSpots.forEach(([x, z], i) => {
    treeKitC.add('trunk', place(x, 0.8, z));
    treeKitC.add('crown', place(x, 2.15, z, i * 0.9, 1, 0.9 + (i % 3) * 0.1, 1));
  });
  treeKitC.build(setC);

  for (let i = 0; i < 4; i++) {
    box(0.6, 0.1, 1.5, MAT.batang, 5.8, 0.55, -10 + i * 8, setC);
    box(0.1, 0.5, 1.3, MAT.logam, 5.8, 0.3, -10 + i * 8, setC);
  }

  return refs;
}

const A = buildSetA();
const C = buildSetC();

function buildSetB(){
  const g = new THREE.Group();
  g.name = 'setB';
  g.position.x = SET_OFFSET.B;

  const S = { group: g, balls: [], curtainL: null, curtainR: null, page: null, hourHand: null, minHand: null, hero: null, friend: null };

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xefe2c8, roughness: 0.95, metalness: 0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.82, flatShading: true });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a22, roughness: 0.86, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.95 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xf07a6a, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.35, metalness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xa8242a, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.85 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xf2e3c8, roughness: 0.95, side: THREE.DoubleSide });

  function bx(w, h, d, mat, x, y, z, parent = g) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function cy(rt, rb, h, seg, mat, x, y, z, parent = g) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function sp(radius, seg, mat, x, y, z, parent = g) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, Math.max(4, seg >> 1)), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function glow(color, size, x, y, z) {
    const tex = canvasTex(64, 64, (ctx, w, h) => {
      const gr = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.28, 'rgba(255,240,180,0.72)');
      gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }, { srgb: true });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sprite.scale.set(size, size, 1);
    sprite.position.set(x, y, z);
    g.add(sprite);
    return sprite;
  }

  function textPlane(lines, w, h, x, y, z, opts = {}) {
    const col = opts.color || '#2a2118';
    const bg = opts.bg || '#f7f0df';
    const tex = canvasTex(512, Math.max(128, Math.round(512 * h / w)), (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      if (opts.border !== false) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 8;
        ctx.strokeRect(7, 7, cw - 14, ch - 14);
      }
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
      const fs = Math.min(ch / (arr.length + 0.7), cw * 0.15);
      ctx.font = 'bold ' + Math.floor(fs) + 'px sans-serif';
      arr.forEach((ln, i) => ctx.fillText(ln, cw / 2, ch * (i + 1) / (arr.length + 1)));
    }, { srgb: true });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, transparent: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotZ) m.rotation.z = opts.rotZ;
    g.add(m);
    return m;
  }

  function ropeBetween(ax, ay, az, bx2, by2, bz2, mat, r = 0.018) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx2, by2, bz2);
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    m.castShadow = true;
    g.add(m);
    return m;
  }

  const woodTex = canvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(2024);
    ctx.fillStyle = '#8a5a36';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const y = i * h / rows;
      const tone = 0.82 + rand() * 0.25;
      ctx.fillStyle = 'rgb(' + Math.floor(138 * tone) + ',' + Math.floor(90 * tone) + ',' + Math.floor(54 * tone) + ')';
      ctx.fillRect(0, y, w, h / rows - 2);
      ctx.strokeStyle = 'rgba(45,27,14,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + h / rows - 2);
      ctx.lineTo(w, y + h / rows - 2);
      ctx.stroke();
      for (let j = 0; j < 5; j++) {
        const x = rand() * w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + h / rows - 2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(60,35,18,0.18)';
      ctx.lineWidth = 1;
      for (let k = 0; k < 7; k++) {
        const yy = y + rand() * (h / rows - 2);
        ctx.beginPath();
        ctx.moveTo(0, yy);
        for (let x = 0; x <= w; x += 16) ctx.lineTo(x, yy + Math.sin(x * 0.05 + k) * 1.5);
        ctx.stroke();
      }
    }
  }, { srgb: true });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(2.2, 1.7);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  g.add(floor);

  bx(12, 3.4, 0.12, wallMat, 0, 1.7, -4.56);
  bx(0.12, 3.4, 2.8, wallMat, -6, 1.7, -3.1);
  bx(0.12, 3.4, 2.8, wallMat, -6, 1.7, 3.1);
  bx(0.12, 0.9, 3.4, wallMat, -6, 0.45, 0);
  bx(0.12, 0.3, 3.4, wallMat, -6, 3.25, 0);

  const backdropMat = new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.98 });
  const sideBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), backdropMat);
  sideBackdrop.rotation.y = -Math.PI / 2;
  sideBackdrop.position.set(8.6, 2.5, 0);
  g.add(sideBackdrop);

  const gardenTex = canvasTex(512, 384, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#bfe7ff');
    sky.addColorStop(0.55, '#e8f7d8');
    sky.addColorStop(1, '#9ac46a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const rand = rng(88);
    for (let i = 0; i < 28; i++) {
      const x = rand() * w;
      const y = h * 0.45 + rand() * h * 0.5;
      const r = 20 + rand() * 45;
      ctx.fillStyle = 'rgba(' + Math.floor(40 + rand() * 40) + ',' + Math.floor(110 + rand() * 60) + ',' + Math.floor(50 + rand() * 40) + ',0.85)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b9a45';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
  }, { srgb: true });

  bx(3.6, 0.1, 0.1, frameMat, -5.95, 3.1, 0);
  bx(3.6, 0.1, 0.1, frameMat, -5.95, 0.9, 0);
  bx(0.1, 2.2, 0.1, frameMat, -5.95, 2.0, -1.75);
  bx(0.1, 2.2, 0.1, frameMat, -5.95, 2.0, 1.75);
  bx(0.1, 2.2, 0.08, frameMat, -5.95, 2.0, 0);
  bx(3.6, 0.08, 0.1, frameMat, -5.95, 2.0, 0);
  bx(3.8, 0.1, 0.25, frameMat, -5.9, 0.86, 0);

  const gardenView = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), new THREE.MeshStandardMaterial({ map: gardenTex, roughness: 1, emissive: 0x223311, emissiveIntensity: 0.12 }));
  gardenView.rotation.y = Math.PI / 2;
  gardenView.position.set(-6.8, 2.0, 0);
  g.add(gardenView);

  const curtainGeo = new THREE.PlaneGeometry(0.78, 2.5);
  S.curtainL = new THREE.Mesh(curtainGeo, curtainMat);
  S.curtainL.rotation.y = Math.PI / 2;
  S.curtainL.position.set(-5.82, 2.05, -1.98);
  g.add(S.curtainL);
  S.curtainR = new THREE.Mesh(curtainGeo, curtainMat);
  S.curtainR.rotation.y = Math.PI / 2;
  S.curtainR.position.set(-5.82, 2.05, 1.98);
  g.add(S.curtainR);

  bx(2.4, 0.25, 1.4, darkWoodMat, 3.6, 0.35, -2.6);
  bx(0.12, 0.95, 1.4, darkWoodMat, 4.78, 0.65, -2.6);
  bx(2.1, 0.45, 1.1, whiteMat, 3.6, 0.72, -2.6);
  bx(0.55, 0.16, 0.7, whiteMat, 4.32, 0.98, -2.6);
  bx(1.25, 0.13, 1.06, coralMat, 3.12, 1.0, -2.6);

  const postMat = brassMat;
  const posts = [[2.0, -3.7], [5.2, -3.7], [5.2, -1.5], [2.0, -1.5]];
  posts.forEach(p => {
    cy(0.028, 0.035, 0.95, 8, postMat, p[0], 0.475, p[1]);
    sp(0.05, 8, postMat, p[0], 0.95, p[1]);
  });
  for (let i = 0; i < 4; i++) {
    const a = posts[i];
    const b = posts[(i + 1) % 4];
    ropeBetween(a[0], 0.9, a[1], b[0], 0.9, b[1], redMat, 0.018);
    ropeBetween(a[0], 0.78, a[1], b[0], 0.78, b[1], redMat, 0.014);
  }
  textPlane(['KASUR', 'BARANG ANTIK'], 0.9, 0.46, 3.6, 0.55, -1.25, { bg: '#f3ead6', color: '#3a2b1b' });

  bx(1.6, 0.09, 0.8, woodMat, -2.6, 0.75, -1.2);
  [[-3.28, -1.52], [-1.92, -1.52], [-3.28, -0.88], [-1.92, -0.88]].forEach(p => {
    bx(0.08, 0.73, 0.08, darkWoodMat, p[0], 0.365, p[1]);
  });
  cy(0.11, 0.13, 0.04, 14, brassMat, -3.1, 0.81, -1.4);
  cy(0.02, 0.02, 0.36, 8, brassMat, -3.1, 1.0, -1.4);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.23, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0c070, roughness: 0.6, emissive: 0xffb84d, emissiveIntensity: 0.9, side: THREE.DoubleSide }));
  lampShade.position.set(-3.1, 1.22, -1.4);
  g.add(lampShade);
  glow(0xffcc77, 0.7, -3.1, 1.2, -1.4);

  const bookCols = [0x3f6d9a, 0xb04a3a, 0x5b8a4a];
  for (let i = 0; i < 3; i++) {
    const bm = new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.85 });
    const book = bx(0.3, 0.055, 0.22, bm, -2.22, 0.82 + i * 0.06, -1.35);
    book.rotation.y = 0.12 * i;
  }
  cy(0.06, 0.055, 0.13, 10, whiteMat, -1.95, 0.865, -1.02);
  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10), whiteMat);
  cupHandle.position.set(-1.88, 0.865, -1.02);
  cupHandle.rotation.y = Math.PI / 2;
  g.add(cupHandle);

  bx(0.5, 0.06, 0.5, woodMat, -2.2, 0.45, -0.2);
  bx(0.5, 0.55, 0.06, woodMat, -2.2, 0.72, 0.06);
  [[-2.42, -0.42], [-1.98, -0.42], [-2.42, 0.02], [-1.98, 0.02]].forEach(p => {
    bx(0.05, 0.45, 0.05, darkWoodMat, p[0], 0.225, p[1]);
  });

  bx(1.6, 0.09, 1.6, woodMat, 2.2, 0.71, 0.6);
  [[1.48, -0.12], [2.92, -0.12], [1.48, 1.32], [2.92, 1.32]].forEach(p => {
    bx(0.09, 0.67, 0.09, darkWoodMat, p[0], 0.335, p[1]);
  });
  cy(0.52, 0.52, 1.08, 24, new THREE.MeshStandardMaterial({ color: 0xd8c7a8, roughness: 0.9 }), 2.2, 1.32, 0.6);
  cy(0.52, 0.52, 0.03, 24, new THREE.MeshStandardMaterial({ color: 0xb9a780, roughness: 0.95 }), 2.2, 1.845, 0.6);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 32, 1, true), glassMat);
  tube.position.set(2.2, 1.58, 0.6);
  g.add(tube);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 6, 32), glassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(2.2, 2.38, 0.6);
  g.add(rim);

  const ballMat = new THREE.MeshStandardMaterial({ color: 0xff7a6a, roughness: 0.42, metalness: 0.04 });
  for (let i = 0; i < 26; i++) {
    const restY = 1.86 + 0.055 * (i % 5) + 0.11 * Math.floor(i / 5);
    const ang = i * 2.399;
    const rad = 0.06 + 0.2 * ((i * 37) % 100) / 100;
    const ball = sp(0.09, 10, ballMat, 2.2 + Math.cos(ang) * rad, restY, 0.6 + Math.sin(ang) * rad);
    S.balls.push(ball);
  }

  const calTex = canvasTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b23a3a';
    ctx.fillRect(0, 0, w, 90);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('AGUSTUS', w / 2, 46);
    const cols = 7;
    const rows = 5;
    const cw = (w - 60) / cols;
    const chh = (h - 140) / rows;
    ctx.font = 'bold 22px sans-serif';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const n = r * cols + c - 2;
        if (n >= 1 && n <= 31) {
          const x = 30 + c * cw + cw / 2;
          const y = 130 + r * chh + chh / 2;
          ctx.fillStyle = '#3a2f24';
          ctx.fillText(String(n), x, y);
        }
      }
    }
    const rr = 2;
    const cc = 5;
    const cx = 30 + cc * cw + cw / 2;
    const cyy = 130 + rr * chh + chh / 2;
    ctx.strokeStyle = '#c03030';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cyy, 22, 0, Math.PI * 2);
    ctx.stroke();
  }, { srgb: true });
  const calendar = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.95 }));
  calendar.position.set(-1.2, 2.2, -4.44);
  g.add(calendar);

  const pageTex = canvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8cdb8';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#b23a3a';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('17', w / 2, 56);
    ctx.fillStyle = '#9a8f7a';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(30, 90 + i * 32, w - 60, 4);
    }
  }, { srgb: true });
  S.page = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.65), new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.95, side: THREE.DoubleSide }));
  S.page.position.set(0.25, 2.35, -4.38);
  S.page.rotation.z = 0.12;
  g.add(S.page);

  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.8 }));
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(1.4, 2.5, -4.42);
  g.add(clockFace);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 24), brassMat);
  clockRim.position.set(1.4, 2.5, -4.39);
  g.add(clockRim);

  S.hourHand = new THREE.Group();
  S.hourHand.position.set(1.4, 2.5, -4.37);
  const hourMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.012), new THREE.MeshStandardMaterial({ color: 0x2a2118 }));
  hourMesh.position.y = 0.07;
  S.hourHand.add(hourMesh);
  S.hourHand.rotation.z = -0.8;
  g.add(S.hourHand);

  S.minHand = new THREE.Group();
  S.minHand.position.set(1.4, 2.5, -4.36);
  const minMesh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.012), new THREE.MeshStandardMaterial({ color: 0x2a2118 }));
  minMesh.position.y = 0.11;
  S.minHand.add(minMesh);
  S.minHand.rotation.z = 1.2;
  g.add(S.minHand);

  bx(0.35, 1.8, 1.2, darkWoodMat, -5.45, 0.9, 2.6);
  for (let i = 0; i < 4; i++) {
    bx(0.32, 0.04, 1.12, woodMat, -5.32, 0.38 + i * 0.38, 2.6);
  }
  const shelfBookCols = [0x8a3a3a, 0x3a5a8a, 0x4a7a4a, 0xb08a3a, 0x6a3a7a, 0x2f6f6a];
  for (let i = 0; i < 14; i++) {
    const bm = new THREE.MeshStandardMaterial({ color: shelfBookCols[i % shelfBookCols.length], roughness: 0.85 });
    const book = bx(0.2, 0.24 + (i % 3) * 0.04, 0.12, bm, -5.15, 0.5 + Math.floor(i / 4) * 0.38 + 0.12, 2.15 + (i % 4) * 0.22);
    book.rotation.z = 0.02 * i;
  }

  const rugTex = canvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#b35a4a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#d9a35a' : '#7e3b33';
      ctx.fillRect(0, i * h / 6, w, h / 12);
    }
    ctx.strokeStyle = '#f0d6a8';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }, { srgb: true });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.2, 0.012, 1.3);
  rug.receiveShadow = true;
  g.add(rug);

  cy(0.24, 0.2, 0.4, 10, new THREE.MeshStandardMaterial({ color: 0xc98a5a, roughness: 0.9 }), -5.3, 0.2, 3.7);
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7 + (i % 3) * 0.2, 5), plantMat);
    leaf.position.set(-5.3 + Math.cos(i * 1.3) * 0.16, 0.6 + (i % 3) * 0.1, 3.7 + Math.sin(i * 1.3) * 0.16);
    leaf.rotation.z = Math.cos(i * 1.3) * 0.25;
    leaf.rotation.x = Math.sin(i * 1.3) * 0.25;
    leaf.castShadow = true;
    g.add(leaf);
  }

  textPlane('02.00 = 08.00', 1.1, 0.65, -3.9, 1.9, -4.43, { bg: '#f8f8f2', color: '#2f4a6b', border: true });

  bx(0.08, 1.8, 0.08, brassMat, 4.9, 0.9, 1.7);
  bx(0.08, 1.8, 0.08, brassMat, 4.9, 0.9, 3.1);
  bx(0.06, 0.06, 1.5, brassMat, 4.9, 1.78, 2.4);
  const clothCols = [0xd9a35a, 0x6a8a9a, 0x9a5a6a, 0xe0d8c0];
  for (let i = 0; i < 4; i++) {
    const cm = new THREE.MeshStandardMaterial({ color: clothCols[i], roughness: 0.95, side: THREE.DoubleSide });
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.9), cm);
    cloth.position.set(4.9, 1.25, 1.85 + i * 0.36);
    cloth.rotation.y = Math.PI / 2;
    cloth.castShadow = true;
    g.add(cloth);
  }

  cy(0.24, 0.26, 0.42, 12, new THREE.MeshStandardMaterial({ color: 0xb08a55, roughness: 0.95 }), 0.4, 0.21, 3.6);
  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 14), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.95 }));
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.set(0.4, 0.42, 3.6);
  g.add(basketRim);

  const photoTex = canvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9ab0c8';
    ctx.fillRect(16, 16, w - 32, h - 32);
    ctx.fillStyle = '#c99a6a';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.38, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a6a7a';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 55, h - 20);
    ctx.lineTo(w / 2 - 30, h * 0.55);
    ctx.lineTo(w / 2 + 30, h * 0.55);
    ctx.lineTo(w / 2 + 55, h - 20);
    ctx.closePath();
    ctx.fill();
  }, { srgb: true });
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.58), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.9 }));
  photo.position.set(2.9, 2.2, -4.43);
  g.add(photo);

  S.hero = makeFigure({ skin: 0xd9a066, cloth: 0xf2c230, pants: 0x2f4a6b, accent: 0xffffff });
  S.hero.position.set(0.25, 0, 1.2);
  S.hero.rotation.y = 0.15;
  g.add(S.hero);
  poseFigure(S.hero, 'stand', 0);

  S.friend = makeFigure({ skin: 0xc98a5a, cloth: 0x6a8a9a, pants: 0x3a3a4a, accent: 0xe0d8c0 });
  S.friend.position.set(-2.2, -0.35, -0.15);
  S.friend.rotation.y = Math.PI;
  g.add(S.friend);
  poseFigure(S.friend, 'study', 0);

  return S;
}

function buildSetD(){
  const g = new THREE.Group();
  g.name = 'setD';
  g.position.x = SET_OFFSET.D;

  const S = { group: g, canopy: [], leafMat: null, hero: null, walkers: [], birds: [] };

  const grassTex = canvasTex(512, 512, (ctx, w, h) => {
    const rand = rng(4321);
    ctx.fillStyle = '#6fae4f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = 'rgba(' + Math.floor(40 + rand() * 40) + ',' + Math.floor(110 + rand() * 60) + ',' + Math.floor(40 + rand() * 40) + ',0.55)';
      ctx.lineWidth = 1 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y - 4 - rand() * 7);
      ctx.stroke();
    }
  }, { srgb: true });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(5, 3);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  g.add(ground);

  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 1 }));
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.set(0, -0.02, -10);
  g.add(farGround);

  const pathTex = canvasTex(256, 256, (ctx, w, h) => {
    const rand = rng(99);
    ctx.fillStyle = '#d8c49a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(150,128,90,0.35)' : 'rgba(255,244,210,0.4)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 1 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { srgb: true });
  pathTex.wrapS = pathTex.wrapT = THREE.RepeatWrapping;
  pathTex.repeat.set(1, 8);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 26), new THREE.MeshStandardMaterial({ map: pathTex, roughness: 1 }));
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.015;
  path.receiveShadow = true;
  g.add(path);

  const hillTex = canvasTex(1024, 256, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, '#ffe9c4');
    sky.addColorStop(0.7, '#ffd9a0');
    sky.addColorStop(1, '#f7c98b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sunGrad = ctx.createRadialGradient(w * 0.62, h * 0.55, 2, w * 0.62, h * 0.55, 90);
    sunGrad.addColorStop(0, 'rgba(255,250,220,1)');
    sunGrad.addColorStop(0.25, 'rgba(255,226,140,0.9)');
    sunGrad.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.55, 90, 0, Math.PI * 2);
    ctx.fill();
    const layers = [
      ['#9fbf7a', 0.62],
      ['#7aa85c', 0.72],
      ['#5b8f45', 0.82],
      ['#3f7034', 0.92]
    ];
    layers.forEach((layer, i) => {
      ctx.fillStyle = layer[0];
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) {
        const y = h * layer[1] + Math.sin(x * 0.011 + i * 1.7) * 12 + Math.sin(x * 0.031 + i) * 5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    const rand = rng(55);
    for (let i = 0; i < 40; i++) {
      const x = rand() * w;
      const y = h * 0.82 + rand() * h * 0.1;
      ctx.fillStyle = 'rgba(35,75,35,0.75)';
      ctx.beginPath();
      ctx.arc(x, y, 5 + rand() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { srgb: true });

  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 1, side: THREE.DoubleSide });
  const backHills = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), hillMat);
  backHills.position.set(0, 5, -16);
  g.add(backHills);
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(32, 10), hillMat);
  sideL.rotation.y = Math.PI / 2;
  sideL.position.set(-16, 5, 0);
  g.add(sideL);
  const sideR = new THREE.Mesh(new THREE.PlaneGeometry(32, 10), hillMat);
  sideR.rotation.y = -Math.PI / 2;
  sideR.position.set(16, 5, 0);
  g.add(sideR);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.95, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 3.4, 8), trunkMat);
  trunk.position.set(3.4, 1.7, -1.5);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);
  const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.3, 6), trunkMat);
  branch1.position.set(3.0, 3.0, -1.2);
  branch1.rotation.z = 0.7;
  branch1.castShadow = true;
  g.add(branch1);
  const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.1, 6), trunkMat);
  branch2.position.set(3.8, 3.1, -1.8);
  branch2.rotation.z = -0.6;
  branch2.rotation.x = 0.4;
  branch2.castShadow = true;
  g.add(branch2);

  S.leafMat = new THREE.MeshStandardMaterial({ color: 0x4f9a45, roughness: 0.85, flatShading: true, emissive: 0x000000, emissiveIntensity: 0 });
  const canopyDefs = [
    [3.4, 3.7, -1.5, 1.25],
    [2.5, 3.2, -1.1, 0.95],
    [4.2, 3.3, -1.9, 0.9],
    [3.1, 4.4, -1.9, 0.85],
    [3.9, 4.2, -1.0, 0.8]
  ];
  canopyDefs.forEach(cd => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(cd[3], 0), S.leafMat);
    m.position.set(cd[0], cd[1], cd[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    S.canopy.push(m);
  });

  const benchWood = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.85, flatShading: true });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 1.6), benchWood);
    slat.position.set(0.64 + i * 0.16, 0.45, 0.5);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.6), benchWood);
    back.position.set(0.5, 0.72 + i * 0.2, 0.5);
    back.castShadow = true;
    g.add(back);
  }
  [[0.64, 0.15], [0.96, 0.15], [0.64, 0.85], [0.96, 0.85]].forEach(p => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), benchWood);
    leg.position.set(p[0], 0.225, p[1]);
    leg.castShadow = true;
    g.add(leg);
  });

  function lampAt(x, z) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6, metalness: 0.5 }));
    pole.position.set(x, 1.1, z);
    pole.castShadow = true;
    g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffcc55, emissiveIntensity: 1.2, roughness: 0.4 }));
    bulb.position.set(x, 2.24, z);
    g.add(bulb);
    const tex = canvasTex(64, 64, (ctx, w, h) => {
      const gr = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,235,160,0.7)');
      gr.addColorStop(1, 'rgba(255,210,100,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }, { srgb: true });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffdd88, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sprite.scale.set(1.4, 1.4, 1);
    sprite.position.set(x, 2.24, z);
    g.add(sprite);
  }
  lampAt(-2.8, 2.5);
  lampAt(2.8, 4.5);

  const bushMat = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: 0.95, flatShading: true });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.8, flatShading: true });
  const kit = new Kit();
  kit.def('bush', new THREE.IcosahedronGeometry(0.45, 0), bushMat);
  kit.def('flower', new THREE.SphereGeometry(0.09, 6, 4), flowerMat);
  const rr = rng(31415);
  for (let i = 0; i < 12; i++) {
    let x = -7 + rr() * 14;
    const z = -5 + rr() * 10;
    if (Math.abs(x) < 2.2) x = (x < 0 ? -1 : 1) * (2.4 + rr() * 4);
    const s = 0.6 + rr() * 0.8;
    kit.add('bush', place(x, 0.3 * s, z, rr() * 6.28, s, s * 0.8, s));
  }
  const flowerCols = [0xff7a8a, 0xffd166, 0xf7f7f7, 0xc77dff, 0xff9a4a];
  for (let i = 0; i < 24; i++) {
    let x = -8 + rr() * 16;
    const z = -6 + rr() * 12;
    if (Math.abs(x) < 2.0) x = (x < 0 ? -1 : 1) * (2.2 + rr() * 4);
    kit.add('flower', place(x, 0.12, z, 0, 1, 1, 1), flowerCols[i % flowerCols.length]);
  }
  kit.build(g);

  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 });
  for (let side = -1; side <= 1; side += 2) {
    const fx = side * 1.85;
    for (let z = -9; z <= 9; z += 1.8) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), fenceMat);
      post.position.set(fx, 0.35, z);
      post.castShadow = true;
      g.add(post);
    }
    for (let k = 0; k < 2; k++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 18), fenceMat);
      rail.position.set(fx, 0.32 + k * 0.26, 0);
      rail.castShadow = true;
      g.add(rail);
    }
  }

  function flowerPot(x, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0xb35a4a, roughness: 0.9 }));
    pot.position.set(x, 0.19, z);
    pot.castShadow = true;
    g.add(pot);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9 });
    for (let i = 0; i < 5; i++) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4), stemMat);
      stem.position.set(x + Math.cos(i * 1.4) * 0.1, 0.52, z + Math.sin(i * 1.4) * 0.1);
      g.add(stem);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.8, flatShading: true }));
      bloom.position.set(x + Math.cos(i * 1.4) * 0.1, 0.72, z + Math.sin(i * 1.4) * 0.1);
      bloom.castShadow = true;
      g.add(bloom);
    }
  }
  flowerPot(-2.6, 3.6);
  flowerPot(3.1, 3.9);

  S.hero = makeFigure({ skin: 0xd9a066, cloth: 0xf2c230, pants: 0x2f4a6b, accent: 0xffffff });
  S.hero.position.set(1.9, 0, 0.9);
  S.hero.rotation.y = -Math.PI / 2;
  g.add(S.hero);
  poseFigure(S.hero, 'stand', 0);

  const w1 = makeFigure({ skin: 0xc98a5a, cloth: 0x9a5a6a, pants: 0x3a3a4a, accent: 0xe0d8c0 });
  w1.position.set(-1.0, 0, -6.5);
  w1.rotation.y = Math.PI;
  g.add(w1);
  poseFigure(w1, 'walk', 0);
  const w2 = makeFigure({ skin: 0xb07a4a, cloth: 0x5a7a9a, pants: 0x2a2a3a, accent: 0xffffff });
  w2.position.set(1.2, 0, -7.5);
  w2.rotation.y = Math.PI + 0.3;
  g.add(w2);
  poseFigure(w2, 'walk', 0);
  S.walkers.push(w1, w2);

  const birdMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 1, flatShading: true, side: THREE.DoubleSide });
  function birdAt(x, y, z, s) {
    const bird = new THREE.Group();
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.26, 0, 0.06, 0.26, 0, -0.03], 3));
    wg.computeVertexNormals();
    const left = new THREE.Mesh(wg, birdMat);
    bird.add(left);
    const right = new THREE.Mesh(wg, birdMat);
    right.scale.x = -1;
    bird.add(right);
    bird.position.set(x, y, z);
    bird.scale.setScalar(s);
    g.add(bird);
    S.birds.push(bird);
    return bird;
  }
  birdAt(-2.0, 6.0, -4.0, 1.0);
  birdAt(0.2, 6.8, -6.0, 1.2);
  birdAt(2.5, 6.2, -5.0, 0.85);

  return S;
}

const B = buildSetB();
const D = buildSetD();

export function buildScene() {
  window.__physicsReport = REPORT;

  const group = new THREE.Group();
  A.setA.position.x = SET_OFFSET.A;
  B.group.position.x = SET_OFFSET.B;
  C.setC.position.x = SET_OFFSET.C;
  D.group.position.x = SET_OFFSET.D;
  group.add(A.setA, B.group, C.setC, D.group);
  const heroLight = new THREE.PointLight(0xffd9a0, 26, 11, 2);
  heroLight.position.set(-3.0, 3.1, 8.4);
  group.add(heroLight);

  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0') || 0;

  const CARDS = [
    { id: 'card-hook', start: 0, end: 6.9 },
    { id: 'card-26', start: 7.33, end: 13.67 },
    { id: 'card-back', start: 14.1, end: 18.61 },
    { id: 'card-2920', start: 19.05, end: 26.69 },
    { id: 'card-fresh', start: 27.03, end: 34.05 },
    { id: 'card-city24', start: 34.53, end: 39.98 },
    { id: 'card-coffee', start: 40.39, end: 46.32 },
    { id: 'card-night', start: 46.82, end: 50.64 },
    { id: 'card-tease', start: 51.26, end: 59.5 },
    { id: 'card-series', start: 0, end: TOTAL, always: true }
  ];

  const p4Shots = [
    { a: [0, [-3.2, 1.85, 8.8], [-4.6, 1.4, 5.2]], b: [1.7, [-3.9, 1.75, 7.8], [-4.6, 1.35, 5.2]] },
    { a: [1.7, [-3.9, 1.75, 7.8], [-4.6, 1.35, 5.2]], b: [3.4, [-4.3, 1.7, 7.0], [-4.6, 1.35, 5.2]] },
    { a: [3.4, [-4.3, 1.7, 7.0], [-4.6, 1.35, 5.2]], b: [5.1, [-4.5, 1.7, 6.6], [-4.6, 1.3, 5.2]] },
    { a: [5.1, [-4.5, 1.7, 6.6], [-4.6, 1.3, 5.2]], b: [6.8, [-6.2, 1.8, 5.0], [-4.0, 1.3, 1.0]], lin: true },
    { a: [6.8, [-6.2, 1.8, 5.0], [-4.0, 1.3, 1.0]], b: [8.5, [0.5, 2.0, 6.5], [-4.6, 1.35, 5.2]] },
    { a: [8.5, [0.5, 2.0, 6.5], [-4.6, 1.35, 5.2]], b: [10.2, [-2.0, 2.3, 6.0], [-4.6, 1.35, 5.2]] },
    { a: [10.2, [-2.0, 2.3, 6.0], [-4.6, 1.35, 5.2]], b: [12.7, [-1.0, 2.6, 8.5], [-2.0, 1.6, -2]] },
    { a: [12.7, [-1.0, 2.6, 8.5], [-2.0, 1.6, -2]], b: [13.4, [26, 15, -2], [120, 1, 0]], lin: true },
    { a: [13.4, [26, 15, -2], [120, 1, 0]], b: [14.1, [113, 9, 1], [120, 1.2, 0]], lin: true },

    { a: [14.1, [113, 9, 1], [120, 1.2, 0]], b: [16.2, [119.5, 2.3, 5.2], [121, 1.3, -1]] },
    { a: [16.2, [116.5, 2.1, 3.5], [122.2, 1.8, 0.6]], b: [18.4, [117.5, 2.0, 2.5], [122.2, 1.7, 0.6]] },
    { a: [18.4, [123.8, 2.2, 3.8], [120, 1.5, 0]], b: [20.2, [123, 2.1, 2.8], [120, 1.4, 0]] },
    { a: [20.2, [120, 2.0, 4.5], [122.2, 1.8, 0.6]], b: [22.0, [120, 2.0, 3.5], [122.2, 1.8, 0.6]] },
    { a: [22.0, [119.0, 2.0, 0.5], [119.8, 1.7, -4.4]], b: [23.8, [119.2, 2.0, -0.5], [119.8, 1.7, -4.4]] },
    { a: [23.8, [123.5, 2.1, -1.5], [120.5, 1.3, 1.5]], b: [25.6, [122.8, 2.0, -1.2], [120.5, 1.3, 1.2]] },
    { a: [25.6, [118.5, 2.2, -2.8], [121, 1.3, 0.8]], b: [27.4, [118.8, 2.1, -2.2], [121.2, 1.3, 0.6]] },
    { a: [27.4, [116, 2.2, 0], [122.2, 1.6, 0.6]], b: [31.5, [117, 2.1, 1], [122.2, 1.6, 0.6]] },
    { a: [31.5, [120, 2.4, 4.8], [120, 1.5, 0]], b: [34.5, [124, 12, 6], [126, 1, -2]] },

    { a: [34.5, [8, 13, 7], [-2, 1, 0]], b: [35.7, [-0.5, 2.3, 8.5], [-4.6, 1.35, 5.2]] },
    { a: [35.7, [-0.5, 2.3, 8.5], [-4.6, 1.35, 5.2]], b: [36.9, [-1.5, 2.1, 5.5], [-4.6, 1.3, 5.2]], lin: true },
    { a: [36.9, [-1.5, 2.1, 5.5], [-4.6, 1.3, 5.2]], b: [37.6, [-3.0, 2.0, 4.6], [-4.6, 1.3, 5.0]] },
    { a: [37.6, [-3.0, 2.0, 4.6], [-4.6, 1.3, 5.0]], b: [38.3, [1.5, 2.4, 9.5], [-3.5, 1.5, 0]] },
    { a: [38.3, [1.5, 2.4, 9.5], [-3.5, 1.5, 0]], b: [39.0, [0.5, 2.3, 8.0], [-4.0, 1.4, 1.0]] },
    { a: [39.0, [0.5, 2.3, 8.0], [-4.0, 1.4, 1.0]], b: [39.7, [-1.0, 2.2, 6.5], [-4.6, 1.35, 5.2]] },
    { a: [39.7, [-1.0, 2.2, 6.5], [-4.6, 1.35, 5.2]], b: [40.4, [-0.5, 2.4, 7.5], [-4.0, 1.4, 2.0]] },

    { a: [40.4, [238.6, 1.9, 5.5], [240, 1.25, 2]], b: [42.4, [238.8, 1.9, 4.2], [240, 1.25, 2]] },
    { a: [42.4, [236.5, 2.1, 3], [241.5, 1.25, 0.5]], b: [44.6, [237.5, 2.1, 1], [241.5, 1.25, 0.5]], lin: true },
    { a: [44.6, [240.5, 2.0, 3.5], [242.8, 1.25, -1.2]], b: [46.8, [246, 13, -2], [243, 1, -2]] },

    { a: [46.8, [350, 13, 2], [360, 1.2, 0]], b: [49.0, [360, 2.3, 9], [360, 1.2, 0]] },
    { a: [49.0, [356, 2.1, 6], [360, 1.4, 0]], b: [51.2, [357, 2.2, 4], [360, 1.4, 0]] },
    { a: [51.2, [362, 2.0, 5], [360, 1.8, 0]], b: [53.5, [363, 2.1, 3], [360, 1.8, 0]] },
    { a: [53.5, [360, 2.4, 2], [360, 2.0, -4]], b: [56.0, [360, 2.6, 0], [360, 2.0, -4]] },
    { a: [56.0, [357, 2.5, 8], [360, 1.4, 0]], b: [59.5, [358, 2.6, 6], [360, 1.4, 0]] }
  ];

  const CAMKEYS = [];
  for (const s of p4Shots) {
    CAMKEYS.push({ t: s.a[0], pos: s.a[1], tgt: s.a[2] });
    CAMKEYS.push({ t: s.b[0], pos: s.b[1], tgt: s.b[2], ...(s.lin ? { lin: true } : {}) });
  }

  const pageHome = B.page ? B.page.position.clone() : null;

  const camAt = (tt) => {
    if (!CAMKEYS.length) return null;
    let i = 0;
    while (i < CAMKEYS.length - 1 && CAMKEYS[i + 1].t <= tt) i++;
    const a = CAMKEYS[i];
    const b = CAMKEYS[Math.min(i + 1, CAMKEYS.length - 1)];
    if (!a) return null;
    if (!b || b === a || b.t <= a.t) return { pos: a.pos, tgt: a.tgt };
    const u = clamp((tt - a.t) / (b.t - a.t), 0, 1);
    const e = b.lin ? u : ss(0, 1, u);
    return {
      pos: [
        lerp(a.pos[0], b.pos[0], e),
        lerp(a.pos[1], b.pos[1], e),
        lerp(a.pos[2], b.pos[2], e)
      ],
      tgt: [
        lerp(a.tgt[0], b.tgt[0], e),
        lerp(a.tgt[1], b.tgt[1], e),
        lerp(a.tgt[2], b.tgt[2], e)
      ]
    };
  };

  const applyCards = (tt) => {
    for (const c of CARDS) {
      const el = document.getElementById(c.id);
      if (!el) continue;
      let o = 1;
      if (!c.always) {
        o = Math.min(
          ss(c.start, c.start + 0.25, tt),
          1 - ss(c.end - 0.25, c.end, tt)
        );
      }
      el.style.opacity = String(clamp(o, 0, 1));
    }
    const n = document.getElementById('n2920');
    if (n && tt >= 19.05 && tt <= 26.69) {
      n.textContent = fmtID(Math.round(2920 * ss(19.3, 24.5, tt)));
    }
  };

  const applyFrame = (tt) => {
    const t = clamp(tt, 0, TOTAL);

    const shot = camAt(t);
    const app = window.__app;
    if (shot && app && app.camera) {
      app.camera.position.set(shot.pos[0], shot.pos[1], shot.pos[2]);
      if (app.controls && app.controls.target) {
        app.controls.target.set(shot.tgt[0], shot.tgt[1], shot.tgt[2]);
      }
      app.camera.lookAt(shot.tgt[0], shot.tgt[1], shot.tgt[2]);
    }

    const cars = A.cars
      ? (Array.isArray(A.cars) ? A.cars : (A.cars.children || []))
      : (A.car ? [A.car] : []);
    cars.forEach((car, i) => {
      const g = car.grp || car;
      const speed = car.speed ?? (5.5 + i * 1.3);
      const z0 = car.z0 ?? (i * 9.5);
      const dir = car.dir ?? 1;
      g.position.z = ((z0 + dir * speed * t + 22) % 44 + 44) % 44 - 22;
    });

    const aWalkers = A.walkers
      ? (Array.isArray(A.walkers) ? A.walkers : (A.walkers.children || [A.walkers]))
      : [];
    aWalkers.forEach((w, i) => {
      const f = w.fig || w;
      const sp = w.speed ?? (1.0 + i * 0.15);
      const z0 = (w.z0 ?? (i * 4)) + i * 6.7;
      let wz = ((z0 + sp * t + 22) % 44 + 44) % 44 - 22;
      if (t < 14.1 && (w.side ?? 1) < 0 && wz > 3.2 && wz < 7.2) wz += 4.5;
      f.position.z = wz;
      poseFigure(f, 'walk', t + i * 0.6);
    });

    if (A.hero) {
      let p = 'stand';
      if (t < 4.2) p = 'arms-open';
      else if (t < 8.5) p = 'point';
      else if (t < 12.7) p = 'walk';
      poseFigure(A.hero, p, t);
    }

    const balls = B.balls
      ? (Array.isArray(B.balls) ? B.balls : (B.balls.children || []))
      : [];
    for (let i = 0; i < 26; i++) {
      const ball = balls[i];
      if (!ball) continue;
      const arr = PHYS.balls && PHYS.balls[i];
      const y = arr ? samp(arr, t) : -999;
      if (y < -100) {
        ball.visible = false;
        continue;
      }
      ball.visible = true;
      const xz = (PHYS.ballXZ && PHYS.ballXZ[i]) || [0, 0];
      ball.position.set(xz[0], y, xz[1]);
    }

    if (B.minHand) {
      let m;
      if (t <= 27) m = -t * 0.9;
      else m = -27 * 0.9 - (t - 27) * 0.08;
      B.minHand.rotation.z = m;
      if (B.hourHand) B.hourHand.rotation.z = m / 12;
    }
        if (B.curtainL) B.curtainL.rotation.y = Math.PI / 2 + Math.sin(t * 0.8) * 0.06;
    if (B.curtainR) B.curtainR.rotation.y = Math.PI / 2 + Math.cos(t * 0.7) * 0.06;

    if (B.page && pageHome) {
      if (t >= 16.5 && t <= 18.0) {
        const u = clamp((t - 16.5) / 1.5, 0, 1);
        B.page.visible = true;
        B.page.position.set(
          pageHome.x + 0.4 * u,
          lerp(2.2, 0.9, u),
          pageHome.z
        );
        B.page.rotation.z = u * Math.PI * 2;
      } else {
        B.page.visible = true;
        B.page.position.copy(pageHome);
        B.page.rotation.z = 0.12;
      }
    }

    if (B.hero) {
      let p = 'stand';
      if (t >= 14.1 && t < 18.6) p = 'point';
      else if (t >= 27 && t < 31.4) p = 'arms-open';
      else if (t >= 31.4 && t < 34.5) p = 'walk';
      poseFigure(B.hero, p, t);
    }
    if (B.friend) poseFigure(B.friend, 'study', t);

    if (C.hero) {
      const u = clamp((t - 40.4) / (46.8 - 40.4), 0, 1);
      C.hero.position.z = lerp(6, -4, u);
      C.hero.rotation.y = Math.PI;
      poseFigure(C.hero, 'walk', t);
    }
    if (C.barista) {
      poseFigure(C.barista, (t >= 42.5 && t <= 46.3) ? 'shrug' : 'stand', t);
    }
    if (C.juggler) poseFigure(C.juggler, 'arms-open', t);

    const jug = C.jugBalls
      ? (Array.isArray(C.jugBalls) ? C.jugBalls : (C.jugBalls.children || []))
      : [];
    for (let k = 0; k < 3; k++) {
      const b = jug[k];
      if (!b) continue;
      const xa = PHYS.jugX && PHYS.jugX[k];
      const ya = PHYS.jugY && PHYS.jugY[k];
      const za = PHYS.jugZ && PHYS.jugZ[k];
      if (xa && ya && za) {
        b.position.set(samp(xa, t), samp(ya, t), samp(za, t));
      }
    }

    const cWalkers = C.walkers
      ? (Array.isArray(C.walkers) ? C.walkers : (C.walkers.children || [C.walkers]))
      : [];
    cWalkers.forEach((w, i) => {
      const f = w.fig || w;
      const sp = w.speed ?? 1.2;
      const z0 = w.z ?? (i * 3);
      f.position.z = ((z0 + sp * t + 18) % 36 + 36) % 36 - 18;
      poseFigure(f, 'walk', t + i);
    });

    if (D.hero) {
      let p = 'stand';
      if (t >= 51.2 && t < 55.6) p = 'point';
      else if (t >= 55.6) p = 'arms-open';
      poseFigure(D.hero, p, t);
    }
    if (D.leafMat) {
      D.leafMat.emissive.setHex(0x9acd32);
      D.leafMat.emissiveIntensity = 0.15 + 0.55 * ss(51.26, 54.5, t);
    }
        if (D.canopy) (Array.isArray(D.canopy) ? D.canopy : [D.canopy])
      .forEach((c) => { c.rotation.z = Math.sin(t * 0.7) * 0.02; });

    const birds = D.birds
      ? (Array.isArray(D.birds) ? D.birds : (D.birds.children || [D.birds]))
      : [];
    birds.forEach((bird, i) => {
      const u = clamp((t - 47) / 12, 0, 1);
      bird.position.x = -14 + 28 * u + i * 1.7;
      bird.position.y = 6.5 + i * 0.5 + Math.sin(t * 1.3 + i) * 0.3;
    });

    const dWalkers = D.walkers
      ? (Array.isArray(D.walkers) ? D.walkers : (D.walkers.children || [D.walkers]))
      : [];
    dWalkers.forEach((w, i) => {
      const f = w.fig || w;
      f.position.x = -3.2;
      f.position.z = ((i * 2 + 0.7 * t) % 10) - 5;
      poseFigure(f, 'walk', t * 0.6 + i);
    });

    applyCards(t);
  };

  window.__recordFrame = (t) => applyFrame(t + TOFF);

  return {
    group,
    recordFrame: (t) => applyFrame(t + TOFF),
    update: (now) => applyFrame(now % TOTAL)
  };
}
