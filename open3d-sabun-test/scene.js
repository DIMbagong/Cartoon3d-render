import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

const TOTAL = 59.63;
const FPS = 30;
const FRAMES = 1789;
const SEG = { B: 15.85, C: 38.83, D: 46.20 };
const SET_OFFSET = { A: 0, B: 120, C: 240, D: 360 };

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const ssRange = (t, a, b) => ss((t - a) / (b - a));
const samp = (arr, t) => {
  const idx = clamp(t * FPS, 0, arr.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(i0 + 1, arr.length - 1);
  return lerp(arr[i0], arr[i1], idx - i0);
};
const fmtID = (num, dec = 0) => {
  const fixed = num.toFixed(dec);
  const parts = fixed.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec > 0 ? `${parts[0]},${parts[1]}` : parts[0];
};

function makeMat(color, rough = 0.75, metal = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    ...extra,
  });
}

function makeFigure(skinColor, shirtColor, pantsColor, H = 1.7) {
  const g = new THREE.Group();
  const matSkin = makeMat(skinColor, 0.65, 0.02);
  const matShirt = makeMat(shirtColor, 0.8, 0.02);
  const matPants = makeMat(pantsColor, 0.85, 0.02);
  const matShoe = makeMat(0x22252a, 0.7, 0.05);

  const legLen = 0.48 * H;
  const legRad = 0.036 * H;
  const hipY = legLen;
  const hipX = 0.052 * H;

  const makeLeg = (side) => {
    const piv = new THREE.Group();
    piv.position.set(side * hipX, hipY, 0);
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(legRad * 1.1, legRad * 0.88, legLen - 0.04 * H, 12),
      matPants
    );
    cyl.position.y = -(legLen - 0.04 * H) * 0.5;
    cyl.castShadow = true;
    piv.add(cyl);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(legRad * 2.2, 0.04 * H, legRad * 3.8),
      matShoe
    );
    shoe.position.set(0, -legLen + 0.02 * H, legRad * 0.7);
    shoe.castShadow = true;
    piv.add(shoe);
    return piv;
  };

  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  g.add(legL, legR);

  // Torso capsule from 0.44H to 0.82H (height 0.38H, center 0.63H)
  const torsoH = 0.38 * H;
  const torsoR = 0.088 * H;
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(torsoR, torsoH - 2 * torsoR, 8, 16),
    matShirt
  );
  torso.scale.set(1.12, 1.0, 0.74);
  torso.position.y = 0.63 * H;
  torso.castShadow = true;
  g.add(torso);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026 * H, 0.03 * H, 0.05 * H, 10),
    matSkin
  );
  neck.position.y = 0.835 * H;
  g.add(neck);

  // Head sphere r=0.064H centered at y=0.90H
  const headR = 0.064 * H;
  const head = new THREE.Group();
  head.position.set(0, 0.90 * H, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 16), matSkin);
  skull.scale.set(0.96, 1.06, 0.98);
  skull.castShadow = true;
  head.add(skull);

  if (H < 1.9) {
    const dotGeo = new THREE.SphereGeometry(0.008 * H, 8, 8);
    const dotMat = makeMat(0x1b1d21, 0.4);
    const eL = new THREE.Mesh(dotGeo, dotMat);
    const eR = new THREE.Mesh(dotGeo, dotMat);
    eL.position.set(-0.024 * H, 0.003 * H, headR * 0.92);
    eR.position.set(0.024 * H, 0.003 * H, headR * 0.92);
    head.add(eL, eR);
  }
  g.add(head);

  // Arms
  const armLen = 0.34 * H;
  const armRad = 0.027 * H;
  const shoulderY = 0.79 * H;
  const shoulderX = 0.118 * H;

  const makeArm = (side) => {
    const piv = new THREE.Group();
    piv.position.set(side * shoulderX, shoulderY, 0);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(armRad * 1.15, armRad * 1.02, armLen * 0.42, 10),
      matShirt
    );
    sleeve.position.y = -armLen * 0.21;
    sleeve.castShadow = true;
    piv.add(sleeve);

    const fore = new THREE.Mesh(
      new THREE.CylinderGeometry(armRad * 0.96, armRad * 0.8, armLen * 0.54, 10),
      matSkin
    );
    fore.position.y = -armLen * 0.68;
    fore.castShadow = true;
    piv.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(armRad * 0.95, 10, 8), matSkin);
    hand.position.y = -armLen * 0.96;
    piv.add(hand);
    return piv;
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);
  g.add(armL, armR);

  g.userData = { head, armL, armR, legL, legR, H };
  return g;
}

function makeHero() {
  const hero = makeFigure(0xe8b08a, 0xb03a2e, 0x2b3245, 2.0);
  const { head } = hero.userData;

  const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const matIris = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.3 });
  const matPupil = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.15 });
  const matGlint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matBrow = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.8 });
  const matLid = new THREE.MeshStandardMaterial({
    color: 0xe8b08a,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const buildEye = (side) => {
    const xPos = side * 0.055;
    const yPos = 0.005;
    const zPos = 0.102;

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xPos, yPos, zPos);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.027, 16, 14), matWhite);
    sclera.scale.z = 0.8;
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), matIris);
    iris.position.z = 0.0228;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.008, 14), matPupil);
    pupil.position.z = 0.0235;
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 10), matGlint);
    glint.position.set(0.005, 0.005, 0.0241);
    eyeGroup.add(glint);

    // Eyelid pivoted at top edge of eye (y = +0.033)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.031, 0.004);
    const lidGeo = new THREE.SphereGeometry(
      0.030,
      16,
      10,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.52
    );
    const lidMesh = new THREE.Mesh(lidGeo, matLid);
    lidMesh.position.y = -0.031;
    lidPivot.add(lidMesh);
    eyeGroup.add(lidPivot);

    head.add(eyeGroup);

    // Eyebrow pivoted at inner end
    const innerX = side * 0.016;
    const browPivot = new THREE.Group();
    browPivot.position.set(side * 0.014, yPos + 0.052, zPos + 0.008);
    const browMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.014, 0.010),
      matBrow
    );
    browMesh.position.x = side * 0.030;
    browPivot.add(browMesh);
    head.add(browPivot);

    return { eye: eyeGroup, brow: browPivot, lid: lidPivot };
  };

  const left = buildEye(-1);
  const right = buildEye(1);

  hero.userData.eyeL = left.eye;
  hero.userData.eyeR = right.eye;
  hero.userData.browL = left.brow;
  hero.userData.browR = right.brow;
  hero.userData.lidL = left.lid;
  hero.userData.lidR = right.lid;
  hero.userData.exprState = {
    browY: 0,
    browRot: 0,
    lidCover: 0.12,
    eyeScale: 1.0,
  };
  return hero;
}

const EXPR_TABLE = {
  normal: { browY: 0.0, browRot: 0.0, lidCover: 0.12, eyeScale: 1.0 },
  kaget: { browY: 0.03, browRot: -0.28, lidCover: 0.0, eyeScale: 1.3 },
  berusaha: { browY: -0.014, browRot: 0.5, lidCover: 0.45, eyeScale: 0.9 },
  kagum: { browY: 0.02, browRot: -0.14, lidCover: 0.05, eyeScale: 1.18 },
  lega: { browY: 0.016, browRot: 0.0, lidCover: 0.55, eyeScale: 0.95 },
};

function setExpression(hero, name, k = 1.0) {
  const target = EXPR_TABLE[name] || EXPR_TABLE.normal;
  const st = hero.userData.exprState;
  const w = clamp(k, 0, 1);

  const browY = lerp(st.browY, target.browY, w);
  const browRot = lerp(st.browRot, target.browRot, w);
  const lidCover = lerp(st.lidCover, target.lidCover, w);
  const eyeScale = lerp(st.eyeScale, target.eyeScale, w);

  st.browY = browY;
  st.browRot = browRot;
  st.lidCover = lidCover;
  st.eyeScale = eyeScale;

  const baseBrowY = 0.049;
  const { eyeL, eyeR, browL, browR, lidL, lidR } = hero.userData;

  eyeL.scale.setScalar(eyeScale);
  eyeR.scale.setScalar(eyeScale);

  browL.position.y = baseBrowY + browY;
  browR.position.y = baseBrowY + browY;
  // Positive browRot lifts outer end; negative lowers inner / tilts inward
  browL.rotation.z = -browRot;
  browR.rotation.z = browRot;

  // lidCover 0 = retracted up (-1.35 rad), 1 = full down (0.15 rad)
  const lidAngle = lerp(-1.35, 0.15, lidCover);
  lidL.rotation.x = lidAngle;
  lidR.rotation.x = lidAngle;
}

function makeTree(seedVal = 1, scale = 1.0) {
  const r = rng(seedVal);
  const g = new THREE.Group();
  const trunkH = (2.1 + r() * 0.6) * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, trunkH, 10),
    makeMat(0x6b472b, 0.9)
  );
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const leafColors = [0x4c8c3a, 0x5da045, 0x3e772f];
  for (let i = 0; i < 4; i++) {
    const rad = (0.85 + r() * 0.45) * scale;
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(rad, 1),
      makeMat(leafColors[i % leafColors.length], 0.85)
    );
    crown.position.set(
      (r() - 0.5) * 0.9 * scale,
      trunkH + (0.3 + i * 0.28) * scale,
      (r() - 0.5) * 0.9 * scale
    );
    crown.castShadow = true;
    g.add(crown);
  }
  return g;
}

function makeDoorFrame(frameHeight = 2.03, woodColor = 0x8a5a33, openDeg = 65) {
  const g = new THREE.Group();
  const width = 1.0;
  const thick = 0.08;
  const depth = 0.18;
  const matWood = makeMat(woodColor, 0.62, 0.05);

  const postGeo = new THREE.BoxGeometry(thick, frameHeight + thick, depth);
  const postL = new THREE.Mesh(postGeo, matWood);
  postL.position.set(-(width * 0.5 + thick * 0.5), (frameHeight + thick) * 0.5, 0);
  postL.castShadow = true;
  postL.receiveShadow = true;

  const postR = new THREE.Mesh(postGeo, matWood);
  postR.position.set(width * 0.5 + thick * 0.5, (frameHeight + thick) * 0.5, 0);
  postR.castShadow = true;
  postR.receiveShadow = true;

  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(width + thick * 2, thick, depth),
    matWood
  );
  lintel.position.set(0, frameHeight + thick * 0.5, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;

  g.add(postL, postR, lintel);

  if (openDeg !== null) {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(-width * 0.5, 0, -depth * 0.25);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.01, frameHeight - 0.005, 0.045),
      makeMat(woodColor, 0.58, 0.04)
    );
    leaf.position.set((width - 0.01) * 0.5, (frameHeight - 0.005) * 0.5, 0);
    leaf.castShadow = true;

    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 10, 8),
      makeMat(0xd4af37, 0.3, 0.85)
    );
    handle.position.set(width - 0.11, 0.98, 0.04);
    leaf.add(handle);

    leafPivot.add(leaf);
    leafPivot.rotation.y = THREE.MathUtils.degToRad(openDeg);
    g.add(leafPivot);
    g.userData.leafPivot = leafPivot;
  }

  return g;
}

function groundTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(101);
    ctx.fillStyle = '#6f8f52';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const x = r() * w;
      const y = r() * h;
      const tone = r();
      ctx.fillStyle =
        tone < 0.33 ? '#628047' : tone < 0.66 ? '#7d9e5e' : '#8a825c';
      ctx.fillRect(x, y, 2 + r() * 4, 2 + r() * 4);
    }
  }, 40, 6);
}

function woodTexture(hex = '#d9b98c') {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(202);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const shade = (r() - 0.5) * 18;
      ctx.fillStyle = `rgba(${shade > 0 ? 255 : 40},${shade > 0 ? 245 : 25},${
        shade > 0 ? 220 : 10
      },${Math.abs(shade) / 255})`;
      ctx.fillRect(i * pw, 0, pw, h);
      ctx.strokeStyle = 'rgba(75,45,20,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * pw, 0);
      ctx.lineTo(i * pw, h);
      ctx.stroke();
      for (let g = 0; g < 18; g++) {
        ctx.strokeStyle = 'rgba(95,58,26,0.09)';
        ctx.lineWidth = 1 + r() * 1.5;
        ctx.beginPath();
        const gx = i * pw + r() * pw;
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx + (r() - 0.5) * 8, h);
        ctx.stroke();
      }
    }
  }, 5, 4);
}

function tileTexture(hex = '#dfe9f2') {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(303);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    const cells = 4;
    const cw = w / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(160,185,205,0.14)';
        ctx.fillRect(x * cw + 2, y * cw + 2, cw - 4, cw - 4);
      }
    }
    ctx.strokeStyle = '#b4c6d6';
    ctx.lineWidth = 3;
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cw, 0);
      ctx.lineTo(i * cw, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cw);
      ctx.lineTo(w, i * cw);
      ctx.stroke();
    }
  }, 6, 6);
}

function giraffeTexture() {
  return canvasTex(512, 384, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f4b56a');
    grad.addColorStop(0.62, '#fbe0a6');
    grad.addColorStop(0.63, '#c89b54');
    grad.addColorStop(1, '#9e7638');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun disc
    ctx.fillStyle = 'rgba(255,248,220,0.75)';
    ctx.beginPath();
    ctx.arc(125, 105, 44, 0, Math.PI * 2);
    ctx.fill();

    // Distant acacia silhouette
    ctx.fillStyle = '#6d4e2a';
    ctx.fillRect(92, 205, 8, 42);
    ctx.beginPath();
    ctx.ellipse(96, 202, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Giraffe silhouette (brown)
    ctx.fillStyle = '#4e2e16';
    // Legs
    ctx.fillRect(286, 232, 10, 112);
    ctx.fillRect(306, 232, 9, 112);
    ctx.fillRect(344, 232, 10, 112);
    ctx.fillRect(362, 232, 9, 112);
    // Body
    ctx.beginPath();
    ctx.ellipse(328, 215, 48, 28, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Long neck
    ctx.beginPath();
    ctx.moveTo(286, 205);
    ctx.lineTo(256, 76);
    ctx.lineTo(274, 74);
    ctx.lineTo(312, 198);
    ctx.closePath();
    ctx.fill();
    // Head & ossicones
    ctx.beginPath();
    ctx.ellipse(252, 74, 22, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(262, 54, 4, 14);
    ctx.fillRect(270, 56, 4, 14);
    // Tail
    ctx.strokeStyle = '#4e2e16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(374, 208);
    ctx.quadraticCurveTo(392, 235, 386, 265);
    ctx.stroke();
  });
}

function gardenBackdropTexture() {
  return canvasTex(512, 320, (ctx, w, h) => {
    const r = rng(505);
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, '#8cc8f2');
    sky.addColorStop(1, '#d8effc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.68);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = 70 + i * 125;
      const cy = 55 + (i % 2) * 24;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 4, 28, 0, Math.PI * 2);
      ctx.arc(cx + 46, cy + 2, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rolling hills
    ctx.fillStyle = '#7bb35e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.65, h * 0.64);
    ctx.quadraticCurveTo(w * 0.85, h * 0.7, w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Lawn foreground
    ctx.fillStyle = '#639b47';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // Stylized trees
    for (let i = 0; i < 6; i++) {
      const tx = 45 + i * 85 + (r() - 0.5) * 18;
      const ty = h * 0.66;
      ctx.fillStyle = '#6a492c';
      ctx.fillRect(tx - 4, ty - 28, 8, 30);
      ctx.fillStyle = i % 2 === 0 ? '#498235' : '#589642';
      ctx.beginPath();
      ctx.arc(tx, ty - 40, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function precomputePhysics() {
  const dt = 1 / 240;
  const g = 9.81;
  const stepsPerFrame = Math.round((1 / FPS) / dt); // 8

  const THETA = new Float32Array(FRAMES);
  const SCALE70 = new Float32Array(FRAMES);
  const SCALE114 = new Float32Array(FRAMES);
  const COL = new Float32Array(FRAMES);

  // P1: Lamp pendulum L=0.39 m, starts at t=6.2 with omega=1.9, damping=0.25
  const L = 0.39;
  const dampLamp = 0.25;
  let theta = 0;
  let omega = 0;
  let lampStarted = false;
  let thetaMax = 0;
  const peakTimes = [];
  let prevOmega = 0;

  // P2: Scale springs k=9000, zeta=0.35
  const kSpring = 9000;
  const m70 = 70;
  const m114 = 114;
  const c70 = 2 * 0.35 * Math.sqrt(kSpring * m70);
  const c114 = 2 * 0.35 * Math.sqrt(kSpring * m114);
  let y70 = 0, v70 = 0;
  let y114 = 0, v114 = 0;
  let sum70 = 0, cnt70 = 0;
  let sum114 = 0, cnt114 = 0;

  // P3: Heart column 1.1 Hz from t=30.9 to 38.3, +0.16 per beat, exp decay tau=0.55, cap 1.5
  const freqHeart = 1.1;
  const beatInterval = 1 / freqHeart;
  const tauHeart = 8.0;
  let colH = 0;
  let nextBeat = 30.9;
  let pumps = 0;
  let colMax = 0;

  let simTime = 0;
  for (let f = 0; f < FRAMES; f++) {
    for (let s = 0; s < stepsPerFrame; s++) {
      simTime += dt;

      // P1 step
      if (!lampStarted && simTime >= 5.3) {
        lampStarted = true;
        omega = 1.9;
      }
      if (lampStarted) {
        const alpha = -(g / L) * Math.sin(theta) - dampLamp * omega;
        omega += alpha * dt;
        theta += omega * dt;
        if (Math.abs(theta) > thetaMax) thetaMax = Math.abs(theta);
        if (prevOmega > 0 && omega <= 0 && theta > 0.02) {
          peakTimes.push(simTime);
        }
        prevOmega = omega;
      }

      // P2 step
      if (simTime >= 20.6) {
        const a70 = (m70 * g - kSpring * y70 - c70 * v70) / m70;
        v70 += a70 * dt;
        y70 += v70 * dt;
      }
      if (simTime >= 21.2) {
        const a114 = (m114 * g - kSpring * y114 - c114 * v114) / m114;
        v114 += a114 * dt;
        y114 += v114 * dt;
      }
      if (simTime >= 29.0 && simTime <= 30.0) {
        sum70 += y70;
        cnt70++;
        sum114 += y114;
        cnt114++;
      }

      // P3 step
      if (simTime >= 30.9 && simTime <= 38.3) {
        if (simTime >= nextBeat) {
          colH = Math.min(1.5, colH + 0.19);
          pumps++;
          nextBeat += beatInterval;
        }
      }
      if (colH > 0) {
        colH *= Math.exp(-dt / tauHeart);
        if (colH > colMax) colMax = colH;
      }
    }

    THETA[f] = theta;
    SCALE70[f] = y70;
    SCALE114[f] = y114;
    COL[f] = colH;
  }

  let periodSum = 0;
  let periodCnt = 0;
  for (let i = 1; i < peakTimes.length; i++) {
    periodSum += peakTimes[i] - peakTimes[i - 1];
    periodCnt++;
  }
  const period = periodCnt > 0 ? periodSum / periodCnt : 2 * Math.PI * Math.sqrt(L / g);

  const REPORT = {
    lamp: {
      period: Number(period.toFixed(3)),
      thetaMax: Number(thetaMax.toFixed(3)),
    },
    scale: {
      settle70: Number((cnt70 > 0 ? sum70 / cnt70 : (m70 * g) / kSpring).toFixed(4)),
      settle114: Number((cnt114 > 0 ? sum114 / cnt114 : (m114 * g) / kSpring).toFixed(4)),
    },
    heart: {
      pumps,
      colMax: Number(colMax.toFixed(3)),
    },
  };

  return { THETA, SCALE70, SCALE114, COL, REPORT };
}

function buildSetA(gA) {
  const matFloor = new THREE.MeshStandardMaterial({
    map: woodTexture('#d9b98c'),
    roughness: 0.65,
    metalness: 0.04,
  });
  const matWall = makeMat(0xf4ead8, 0.85);
  const matTrim = makeMat(0x8a5a33, 0.65);
  const matBrickRed = makeMat(0xb03a2e, 0.72);

  // Floor 11x8 m
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.06, 8), matFloor);
  floor.position.set(0, -0.02, 0.5);
  floor.receiveShadow = true;
  gA.add(floor);
  const ceilA = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), new THREE.MeshBasicMaterial({ color: 0xe8dfca }));
  ceilA.rotation.x = Math.PI * 0.5;
  ceilA.position.set(0, 2.44, 0.5);
  gA.add(ceilA);

  // Door wall at z=0.6 (x -2.6..2.6, height 2.44, thickness 0.15) with 1.0m center opening
  // Left segment x: -2.6 to -0.5 (width 2.1, center -1.55)
  const wallDoorL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.44, 0.15), matWall);
  wallDoorL.position.set(-1.55, 1.22, 0.6);
  wallDoorL.castShadow = true;
  wallDoorL.receiveShadow = true;
  gA.add(wallDoorL);

  // Right segment x: 0.5 to 2.6 (width 2.1, center 1.55)
  const wallDoorR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.44, 0.15), matWall);
  wallDoorR.position.set(1.55, 1.22, 0.6);
  wallDoorR.castShadow = true;
  wallDoorR.receiveShadow = true;
  gA.add(wallDoorR);

  // Transom above door opening (x -0.5..0.5, y 2.03..2.44 -> height 0.41, center 2.235)
  const wallDoorTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.41, 0.15), matWall);
  wallDoorTop.position.set(0, 2.235, 0.6);
  wallDoorTop.castShadow = true;
  gA.add(wallDoorTop);

  // Door frame 2.03m + door leaf open 65 deg towards -z
  const doorFrame = makeDoorFrame(2.03, 0x8a5a33, 168);
  doorFrame.position.set(0, 0, 0.6);
  gA.add(doorFrame);

  // Back wall at z=-3.5
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 2.7, 0.18), matWall);
  backWall.position.set(0, 1.35, -3.5);
  backWall.receiveShadow = true;
  gA.add(backWall);

  // Front wall at z=4.5 with a garden window (x -1.3..1.3, y 0.85..2.35)
  const frontLower = new THREE.Mesh(new THREE.BoxGeometry(11, 0.85, 0.18), matWall);
  frontLower.position.set(0, 0.425, 4.5);
  const frontUpper = new THREE.Mesh(new THREE.BoxGeometry(11, 0.35, 0.18), matWall);
  frontUpper.position.set(0, 2.525, 4.5);
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 0.18), matWall);
  frontLeft.position.set(-3.4, 1.6, 4.5);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 0.18), matWall);
  frontRight.position.set(3.4, 1.6, 4.5);
  frontLower.receiveShadow = true;
  frontUpper.receiveShadow = true;
  frontLeft.receiveShadow = true;
  frontRight.receiveShadow = true;
  gA.add(frontLower, frontUpper, frontLeft, frontRight);
  const frontGarden = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.4),
    new THREE.MeshBasicMaterial({ map: gardenBackdropTexture() })
  );
  frontGarden.rotation.y = Math.PI;
  frontGarden.position.set(0, 1.6, 5.35);
  gA.add(frontGarden);

  // Right side wall at x=5.5
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 8), matWall);
  rightWall.position.set(5.5, 1.35, 0.5);
  rightWall.receiveShadow = true;
  gA.add(rightWall);

  // Left side wall at x=-5.5 with window cutout 2.6x1.5 (z 0.2..2.8, y 0.85..2.35)
  const leftWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 8), matWall);
  leftWallLower.position.set(-5.5, 0.425, 0.5);
  const leftWallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 8), matWall);
  leftWallUpper.position.set(-5.5, 2.525, 0.5);
  const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 1.7), matWall);
  leftWallFront.position.set(-5.5, 1.6, 3.65);
  const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 3.7), matWall);
  leftWallBack.position.set(-5.5, 1.6, -1.65);
  gA.add(leftWallLower, leftWallUpper, leftWallFront, leftWallBack);

  // Window frame & glass + garden backdrop at x=-6.3
  const winFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.08, 2.7),
    matTrim
  );
  winFrame.position.set(-5.5, 0.85, 1.5);
  gA.add(winFrame);

  const gardenPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.4),
    new THREE.MeshBasicMaterial({ map: gardenBackdropTexture() })
  );
  gardenPlane.rotation.y = Math.PI * 0.5;
  gardenPlane.position.set(-6.3, 1.6, 1.5);
  gA.add(gardenPlane);

  // Two-sided curtains (stateA.curtain)
  const curtainGroup = new THREE.Group();
  curtainGroup.position.set(-5.36, 1.6, 1.5);
  const matCurtain = makeMat(0xe8d5b7, 0.9, 0.0, { side: THREE.DoubleSide });
  const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.75, 0.48), matCurtain);
  curtainL.position.set(0, 0, 1.15);
  const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.75, 0.48), matCurtain);
  curtainR.position.set(0, 0, -1.15);
  curtainGroup.add(curtainL, curtainR);
  gA.add(curtainGroup);

  // Ceiling beams: 3 transverse beams at y=2.44
  [-1.8, 0.6, 2.8].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 0.16), matTrim);
    beam.position.set(0, 2.44, bz);
    beam.castShadow = true;
    gA.add(beam);
  });

  // Hanging lamp at (0.45, z=0.3), pivoted at y=2.44, cone shade at y=2.02
  const lampPivot = new THREE.Group();
  lampPivot.position.set(0.22, 2.44, 0.3);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8),
    makeMat(0x2a2a2a, 0.6)
  );
  cord.position.y = -0.18;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.14, 18, 1, true),
    makeMat(0xd99b52, 0.45, 0.15, { side: THREE.DoubleSide })
  );
  shade.position.y = -0.39;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff2cc })
  );
  bulb.position.y = -0.42;
  lampPivot.add(cord, shade, bulb);
  gA.add(lampPivot);

  // Wall height meter board at (1.35, z=0.52) attached to door wall, notches every 0.25m
  const meterBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 2.4, 0.025),
    makeMat(0xfaf4e8, 0.75)
  );
  meterBoard.position.set(1.35, 1.2, 0.51);
  gA.add(meterBoard);

  for (let h = 0.25; h <= 2.25; h += 0.25) {
    const isMajor = Math.abs(h % 0.5) < 0.01;
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.24 : 0.14, 0.014, 0.012),
      isMajor ? matBrickRed : matTrim
    );
    notch.position.set(1.35 - (isMajor ? 0.08 : 0.13), h, 0.495);
    gA.add(notch);
  }

  // Sofa + rug + coffee table + mug on left (-2.8, z=2.2)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.015, 2.0),
    makeMat(0xc98a5b, 0.92)
  );
  rug.position.set(-2.6, 0.015, 2.2);
  rug.receiveShadow = true;
  gA.add(rug);

  const sofa = new THREE.Group();
  sofa.position.set(-3.4, 0, 2.2);
  const sofaBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.38, 1.85),
    makeMat(0x7c5840, 0.85)
  );
  sofaBase.position.y = 0.19;
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.78, 1.85),
    makeMat(0x7c5840, 0.85)
  );
  sofaBack.position.set(-0.31, 0.39, 0);
  sofaBack.castShadow = true;
  sofa.add(sofaBase, sofaBack);
  gA.add(sofa);

  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-2.2, 0, 2.2);
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.04, 1.05),
    matTrim
  );
  tableTop.position.y = 0.42;
  tableTop.castShadow = true;
  coffeeTable.add(tableTop);
  [
    [-0.25, -0.45],
    [0.25, -0.45],
    [-0.25, 0.45],
    [0.25, 0.45],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.42, 8), matTrim);
    leg.position.set(lx, 0.21, lz);
    coffeeTable.add(leg);
  });
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.038, 0.095, 12),
    matBrickRed
  );
  mug.position.set(0.05, 0.485, 0.12);
  coffeeTable.add(mug);
  gA.add(coffeeTable);

  // Potted plant
  const potGroup = new THREE.Group();
  potGroup.position.set(-2.2, 0, 0.95);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 0.32, 12),
    matBrickRed
  );
  pot.position.y = 0.16;
  const foliage = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.26, 1),
    makeMat(0x4b833b, 0.8)
  );
  foliage.position.y = 0.46;
  potGroup.add(pot, foliage);
  gA.add(potGroup);

  // Right bookshelf with 10 colored books + back bookshelf
  const buildBookshelf = (bx, bz, rotY = 0) => {
    const shelf = new THREE.Group();
    shelf.position.set(bx, 0, bz);
    shelf.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.32), matTrim);
    frame.position.y = 0.95;
    frame.castShadow = true;
    shelf.add(frame);
    const bookColors = [
      0xb03a2e, 0x2e6f95, 0xd49a3a, 0x4b833b, 0x7d4e7d,
      0xc85a32, 0x3b5978, 0x8e6c3a, 0x9e3b4b, 0x4f7a65,
    ];
    for (let i = 0; i < 10; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.26, 0.22),
        makeMat(bookColors[i], 0.7)
      );
      bk.position.set(-0.36 + col * 0.16, 0.65 + row * 0.55, 0.08);
      shelf.add(bk);
    }
    gA.add(shelf);
  };
  buildBookshelf(2.1, -0.5, 0);
  buildBookshelf(-1.8, -3.25, 0);

  // 2 plain framed paintings
  const addFramePainting = (px, py, pz, rotY, fillHex) => {
    const fg = new THREE.Group();
    fg.position.set(px, py, pz);
    fg.rotation.y = rotY;
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.04), matTrim);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.83, 0.6),
      makeMat(fillHex, 0.8)
    );
    art.position.z = 0.022;
    fg.add(border, art);
    gA.add(fg);
  };
  addFramePainting(0.3, 1.65, -3.39, 0, 0xe2c799);
  addFramePainting(2.15, 1.65, 0.51, Math.PI, 0xc7d8c6);

  // Hero at (0, 0, 2.4) facing -z
  const hero = makeHero();
  hero.position.set(0, 0, 2.4);
  hero.rotation.y = Math.PI;
  gA.add(hero);

  // Normal figure 1.7m at (-1.8, 0, 3.0)
  const guest = makeFigure(0xdba882, 0x3c6e8f, 0x2f3542, 1.7);
  guest.position.set(-1.8, 0, 3.0);
  guest.rotation.y = Math.PI;
  gA.add(guest);

  return {
    hero,
    guest,
    lampPivot,
    curtain: curtainGroup,
    doorLeaf: doorFrame.userData.leafPivot,
  };
}

function buildSetB(gB) {
  const matFloor = new THREE.MeshStandardMaterial({
    map: tileTexture('#dfe9f2'),
    roughness: 0.45,
    metalness: 0.08,
  });
  const matWall = makeMat(0xeef4f9, 0.8);
  const matTrim = makeMat(0xb8c9d9, 0.6);

  // 10x10 m room (x -5..5, z -4.5..5.5, +z open)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 10), matFloor);
  floor.position.set(0, -0.02, 0.5);
  floor.receiveShadow = true;
  gB.add(floor);
  const ceilB = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: 0xdfe7ee }));
  ceilB.rotation.x = Math.PI * 0.5;
  ceilB.position.set(0, 3.18, 0.5);
  gB.add(ceilB);

  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 10), matWall);
  wallL.position.set(-5.0, 1.6, 0.5);
  wallL.receiveShadow = true;

  const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 10), matWall);
  wallR.position.set(5.0, 1.6, 0.5);
  wallR.receiveShadow = true;
  gB.add(wallL, wallR);

  // Back wall z=-4.5 with large window (x -2.4..2.4, y 0.8..2.6)
  const bLower = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 0.18), matWall);
  bLower.position.set(0, 0.4, -4.5);
  const bUpper = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 0.18), matWall);
  bUpper.position.set(0, 2.9, -4.5);
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.18), matWall);
  bLeft.position.set(-3.7, 1.7, -4.5);
  const bRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.18), matWall);
  bRight.position.set(3.7, 1.7, -4.5);
  gB.add(bLower, bUpper, bLeft, bRight);

  const labBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.8),
    new THREE.MeshBasicMaterial({ map: gardenBackdropTexture() })
  );
  labBackdrop.position.set(0, 1.75, -5.4);
  gB.add(labBackdrop);

  // Entry door frame at z=4.5 so T1 transition arrives through a matching doorway
  const entryFrame = makeDoorFrame(2.03, 0x8a5a33, null);
  entryFrame.position.set(0.4, 0, 4.5);
  gB.add(entryFrame);

  // Dutch height column on left wall (-4.6, z=-1.5): 2.2m measure board + red-white-blue column 1.838m
  const dutchGroup = new THREE.Group();
  dutchGroup.position.set(-4.6, 0, -1.5);
  const board22 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.55), matTrim);
  board22.position.set(-0.22, 1.1, 0);
  dutchGroup.add(board22);

  const hDutch = 1.838;
  const segH = hDutch / 3;
  const flagColors = [0x21468b, 0xffffff, 0xae1c28]; // bottom blue, middle white, top red
  flagColors.forEach((col, idx) => {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, segH, 0.32),
      makeMat(col, 0.55)
    );
    blk.position.set(0.08, segH * (idx + 0.5), 0);
    blk.castShadow = true;
    dutchGroup.add(blk);
  });

  const dutchGuide = makeFigure(0xe2b494, 0x2f5d8a, 0x2a313d, 1.838);
  dutchGuide.position.set(0.15, 0, 0.72);
  dutchGuide.rotation.y = Math.PI * 0.45;
  dutchGroup.add(dutchGuide);
  gB.add(dutchGroup);

  // Scale platforms in center: (-1.1, -0.4) and (0.6, -0.4)
  const buildPlatform = (px, pz, accentHex) => {
    const root = new THREE.Group();
    root.position.set(px, 0, pz);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.64, 0.05, 24),
      makeMat(0x52606d, 0.5, 0.6)
    );
    base.position.y = 0.025;
    root.add(base);

    const springs = [];
    for (let i = 0; i < 3; i++) {
      const tor = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.028, 10, 24),
        makeMat(0x8899a8, 0.35, 0.8)
      );
      tor.rotation.x = Math.PI * 0.5;
      tor.position.y = 0.08 + i * 0.055;
      root.add(tor);
      springs.push(tor);
    }

    const topGroup = new THREE.Group();
    topGroup.position.y = 0.25;
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.045, 28),
      makeMat(accentHex, 0.45, 0.3)
    );
    disc.castShadow = true;
    disc.receiveShadow = true;
    topGroup.add(disc);
    root.add(topGroup);

    // Dial post behind platform
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.035, 1.15, 10),
      makeMat(0x3e4c59, 0.5, 0.7)
    );
    post.position.set(0, 0.575, -0.62);
    const dialHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20),
      makeMat(0xffffff, 0.3)
    );
    dialHead.rotation.x = Math.PI * 0.5;
    dialHead.position.set(0, 1.15, -0.62);
    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.12, 0.01),
      makeMat(0xb03a2e, 0.4)
    );
    needle.position.set(0, 1.18, -0.585);
    root.add(post, dialHead, needle);

    gB.add(root);
    return { root, topGroup, springs, needle };
  };

  const platN = buildPlatform(-1.1, -0.4, 0x4b7bec);
  const platH = buildPlatform(0.6, -0.4, 0xb03a2e);

  // Volume cubes & area plates at (-2.4, -1.4)
  const plate1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.04, 0.85),
    makeMat(0x3867d6, 0.5)
  );
  plate1.position.set(-2.95, 0.02, -1.4);
  const cube1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.85, 0.85),
    makeMat(0xd4a373, 0.68)
  );
  cube1.position.set(-2.95, 0.04 + 0.425, -1.4);
  cube1.castShadow = true;

  const plate2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.04, 1.0),
    makeMat(0xeb3b5a, 0.5)
  );
  plate2.position.set(-1.85, 0.02, -1.4);
  const cube2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 1.0, 1.0),
    makeMat(0x7f4f24, 0.65)
  );
  cube2.position.set(-1.85, 0.04 + 0.5, -1.4);
  cube2.castShadow = true;
  gB.add(plate1, cube1, plate2, cube2);

  // Heart pump at (1.9, -1.9) + glass column at (2.6, -1.9)
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.5, 0.55),
    makeMat(0xcbd6e2, 0.6)
  );
  pedestal.position.set(1.9, 0.25, -1.9);
  pedestal.castShadow = true;
  gB.add(pedestal);

  const heartGroup = new THREE.Group();
  heartGroup.position.set(1.9, 1.05, -1.9);
  const matHeart = makeMat(0xc22f3d, 0.42, 0.08);
  const lobeL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), matHeart);
  lobeL.position.set(-0.11, 0.09, 0);
  const lobeR = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), matHeart);
  lobeR.position.set(0.11, 0.09, 0);
  const coneBot = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 18), matHeart);
  coneBot.rotation.x = Math.PI;
  coneBot.position.set(0, -0.09, 0);
  heartGroup.add(lobeL, lobeR, coneBot);
  gB.add(heartGroup);

  // Connecting pipe
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10),
    makeMat(0x9aa9b8, 0.35, 0.75)
  );
  pipe.rotation.z = Math.PI * 0.5;
  pipe.position.set(2.25, 0.85, -1.9);
  gB.add(pipe);

  // Glass column cylinder r=0.09, h=1.9, base y=0.15 at (2.6, -1.9)
  const tubeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.15, 18),
    makeMat(0x52606d, 0.5, 0.6)
  );
  tubeBase.position.set(2.6, 0.075, -1.9);

  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.9, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  glassTube.position.set(2.6, 0.15 + 0.95, -1.9);

  const topRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.014, 10, 24),
    makeMat(0xd64545, 0.4, 0.5)
  );
  topRing.rotation.x = Math.PI * 0.5;
  topRing.position.set(2.6, 0.15 + 1.5, -1.9);

  const colGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.0, 16);
  colGeo.translate(0, 0.5, 0);
  const colMesh = new THREE.Mesh(
    colGeo,
    makeMat(0xc22f3d, 0.35, 0.05)
  );
  colMesh.position.set(2.6, 0.15, -1.9);
  colMesh.scale.y = 0.001;
  gB.add(tubeBase, glassTube, topRing, colMesh);

  // Giraffe painting plane 2.6x1.9 at right wall (4.95, 1.8, -2.0) facing -x
  const giraffeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.02, 2.72),
    makeMat(0x7c5330, 0.6)
  );
  giraffeFrame.position.set(4.92, 1.8, -2.0);
  const giraffeArt = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.9),
    new THREE.MeshBasicMaterial({ map: giraffeTexture() })
  );
  giraffeArt.rotation.y = -Math.PI * 0.5;
  giraffeArt.position.set(4.88, 1.8, -2.0);
  gB.add(giraffeFrame, giraffeArt);

  // Lab dressing (12+ items)
  // 1. Lab desk + 2 swivel stools
  const labDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.8), matTrim);
  labDesk.position.set(3.4, 0.78, 0.8);
  gB.add(labDesk);
  [-0.8, 0.8].forEach((dx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.7), makeMat(0x4f5d6b, 0.6));
    leg.position.set(3.4 + dx, 0.39, 0.8);
    gB.add(leg);
  });
  [2.95, 3.85].forEach((sx) => {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14),
      makeMat(0x3b4856, 0.5)
    );
    stool.position.set(sx, 0.52, 1.35);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.52, 8),
      makeMat(0x7f8fa6, 0.4, 0.7)
    );
    stem.position.set(sx, 0.26, 1.35);
    gB.add(stool, stem);
  });

  // 2. Rack of 6 colored tubes
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.12), matTrim);
  rack.position.set(3.1, 0.87, 0.75);
  gB.add(rack);
  [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xe67e22].forEach((tc, i) => {
    const t = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8),
      makeMat(tc, 0.3)
    );
    t.position.set(2.94 + i * 0.064, 0.94, 0.75);
    gB.add(t);
  });

  // 3. Desk lamp
  const dLampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.03, 12),
    makeMat(0x2f3640, 0.5)
  );
  dLampBase.position.set(3.95, 0.825, 0.72);
  const dLampArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8),
    makeMat(0x718093, 0.4, 0.7)
  );
  dLampArm.position.set(3.95, 1.0, 0.72);
  gB.add(dLampBase, dLampArm);

  // 4. Potted plant
  const labPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.15, 0.36, 12),
    makeMat(0x95a5a6, 0.7)
  );
  labPot.position.set(-4.3, 0.18, 2.6);
  const labLeaf = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.3, 1),
    makeMat(0x44803f, 0.8)
  );
  labLeaf.position.set(-4.3, 0.52, 2.6);
  gB.add(labPot, labLeaf);

  // 5. Filing cabinet
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.35, 0.65),
    makeMat(0xc5d1de, 0.55, 0.3)
  );
  cabinet.position.set(-4.5, 0.675, 1.2);
  gB.add(cabinet);

  // 6. Wall clock
  const clock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20),
    makeMat(0xffffff, 0.4)
  );
  clock.rotation.x = Math.PI * 0.5;
  clock.position.set(3.4, 2.35, -4.38);
  gB.add(clock);

  // 7. Blank green chalkboard
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.05, 0.05),
    makeMat(0x27593d, 0.85)
  );
  board.position.set(-3.6, 1.65, -4.38);
  gB.add(board);

  // 8. 3 plain framed posters
  [
    [-4.88, 1.9, 0.2, Math.PI * 0.5, 0xd8e6f2],
    [4.88, 1.9, 1.2, -Math.PI * 0.5, 0xf2e2d8],
    [4.88, 1.9, 2.4, -Math.PI * 0.5, 0xd8f2e3],
  ].forEach(([px, py, pz, ry, col]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.03), makeMat(col, 0.75));
    p.position.set(px, py, pz);
    p.rotation.y = ry;
    gB.add(p);
  });

  // 9. Wire basket
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.13, 0.3, 12),
    makeMat(0x7f8c8d, 0.6, 0.5)
  );
  basket.position.set(4.35, 0.15, 0.35);
  gB.add(basket);

  // 10. Stack of books
  for (let b = 0; b < 3; b++) {
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.045, 0.2),
      makeMat(b === 0 ? 0x3b6998 : b === 1 ? 0xb03a2e : 0x5c8d58, 0.7)
    );
    bk.position.set(2.75, 0.83 + b * 0.045, 0.85);
    gB.add(bk);
  }

  // 11. Lab coat hanger
  const coatStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.75, 8),
    makeMat(0x576574, 0.5)
  );
  coatStand.position.set(4.45, 0.875, -3.7);
  const coat = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.95, 12),
    makeMat(0xf8fafc, 0.85)
  );
  coat.position.set(4.45, 1.15, -3.7);
  gB.add(coatStand, coat);

  // Hero B & Guest B
  const heroB = makeHero();
  heroB.position.set(1.25, 0, 0.45);
  heroB.rotation.y = Math.PI;
  gB.add(heroB);

  const guestB = makeFigure(0xdba882, 0x3c6e8f, 0x2f3542, 1.7);
  guestB.position.set(-1.1, 0.27, -0.4);
  guestB.rotation.y = 0;
  gB.add(guestB);

  return {
    platN,
    platH,
    colMesh,
    heartGroup,
    heroB,
    guestB,
  };
}

export function buildScene() {
  const group = new THREE.Group();

  // Global neutral grass/soil plane 500x60m
  const globalGround = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 60),
    new THREE.MeshStandardMaterial({
      map: groundTexture(),
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  globalGround.rotation.x = -Math.PI * 0.5;
  globalGround.position.set(180, -0.05, 0);
  for (let i = 0; i < 13; i++) {
    const tx = 12 + i * 8;
    const tz = i % 2 === 0 ? -4.6 : 4.6;
    const trA = makeTree(300 + i, 1.5); trA.position.set(tx, 0, tz); group.add(trA);
    const trB = makeTree(400 + i, 1.3); trB.position.set(tx + 4, 0, -tz); group.add(trB);
  }
  globalGround.receiveShadow = true;
  group.add(globalGround);

  const gA = new THREE.Group();
  gA.position.x = SET_OFFSET.A;
  const gB = new THREE.Group();
  gB.position.x = SET_OFFSET.B;
  const gC = new THREE.Group();
  gC.position.x = SET_OFFSET.C;
  const gD = new THREE.Group();
  gD.position.x = SET_OFFSET.D;
  group.add(gA, gB, gC, gD);

  const phys = precomputePhysics();
  const stateA = buildSetA(gA);
  const stateB = buildSetB(gB);

  const params = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  );
  const TOFF = parseFloat(params.get('toff') || '0') || 0;

  const CARD_WINDOWS = [
    ['card-hook', 0.0, 7.0],
    ['card-pintu', 7.7, 15.2],
    ['card-belanda', 15.9, 21.0],
    ['card-kubus', 22.8, 30.2],
    ['card-jantung', 30.8, 38.3],
    ['card-ranjang', 38.9, 45.0],
    ['card-berkesan', 46.3, 49.6],
    ['card-tanya', 50.6, 54.4],
    ['card-tease', 55.1, 59.63],
  ];

  function updateCards(t) {
    if (typeof document === 'undefined') return;
    const seriesEl = document.getElementById('card-series');
    if (seriesEl) {
      seriesEl.style.opacity = '1';
      seriesEl.style.transform = 'scale(1)';
    }
    for (let i = 0; i < CARD_WINDOWS.length; i++) {
      const [id, t0, t1] = CARD_WINDOWS[i];
      const el = document.getElementById(id);
      if (!el) continue;
      if (t >= t0 && t <= t1) {
        const dtCard = t - t0;
        let sc = 1.0;
        let op = 1.0;
        if (dtCard < 0.25) {
          const u = dtCard / 0.25;
          op = clamp(u * 1.4, 0, 1);
          if (u < 0.65) {
            sc = lerp(0.6, 1.08, u / 0.65);
          } else {
            sc = lerp(1.08, 1.0, (u - 0.65) / 0.35);
          }
        }
        el.style.opacity = op.toFixed(3);
        el.style.transform = `scale(${sc.toFixed(4)})`;
      } else {
        el.style.opacity = '0';
        el.style.transform = 'scale(0.6)';
      }
    }
  }

  function animateWalk(fig, phase, amp = 0.45) {
    const s = Math.sin(phase);
    fig.userData.legL.rotation.x = s * amp;
    fig.userData.legR.rotation.x = -s * amp;
    fig.userData.armL.rotation.x = -s * amp * 0.75;
    fig.userData.armR.rotation.x = s * amp * 0.75;
  }

  function resolveHeroExpression(hero, t) {
    const windows = [
      ['kaget', 1.6, 3.8],
      ['berusaha', 4.4, 7.4],
      ['kagum', 31.2, 35.0],
      ['berusaha', 43.4, 45.2],
      ['lega', 47.6, 59.63],
    ];
    let active = 'normal';
    let k = 1.0;
    for (let i = 0; i < windows.length; i++) {
      const [name, a, b] = windows[i];
      if (t >= a && t <= b) {
        active = name;
        const fadeIn = ssRange(t, a, a + 0.35);
        const fadeOut = 1 - ssRange(t, b - 0.35, b);
        k = Math.min(fadeIn, fadeOut);
        break;
      }
    }
    setExpression(hero, active, k);
  }

  // APPLYFRAME-PARSIAL
  function applyFrame(rawT) {
    const t = clamp(rawT, 0, TOTAL);
    updateCards(t);

    // Set A animations
    const lampTheta = samp(phys.THETA, t);
    stateA.lampPivot.rotation.z = lampTheta;
    stateA.curtain.children[0].rotation.z = Math.sin(t * 1.4) * 0.035;
    stateA.curtain.children[1].rotation.z = Math.sin(t * 1.4 + 0.8) * 0.035;

    // Hero A: stands at (0,0,1.2) initially, walks through door z=0.6 ducking around t=6.0..6.8
    if (t < 3.4) {
      stateA.hero.position.set(0, 0, 1.2);
      stateA.hero.userData.head.rotation.x = 0;
      stateA.hero.userData.head.position.y = 1.8;
      animateWalk(stateA.hero, 0, 0);
    } else if (t < 7.4) {
      const u = ssRange(t, 3.4, 7.4);
      const hz = lerp(1.2, -0.35, u);
      const duck = Math.sin(clamp((t - 5.2) / 2.0, 0, 1) * Math.PI);
      stateA.hero.position.set(0, -duck * 0.14, hz);
      stateA.hero.userData.head.position.y = 1.8 - duck * 0.06;
      stateA.hero.userData.head.rotation.x = duck * 0.42;
      animateWalk(stateA.hero, (t - 3.4) * 6.5, 0.48);
    } else {
      stateA.hero.position.set(0, 0, -0.35);
      stateA.hero.userData.head.position.y = 1.8;
      stateA.hero.userData.head.rotation.x = 0;
      animateWalk(stateA.hero, 0, 0);
    }
    resolveHeroExpression(stateA.hero, t);

    // Guest A walks straight through door 8.5..10.5 without ducking
    if (t >= 8.2 && t <= 11.2) {
      const u = ssRange(t, 8.2, 11.2);
      stateA.guest.position.set(lerp(-0.9, 0.0, clamp(u * 2.5, 0, 1)), 0, lerp(2.2, -0.6, u));
      animateWalk(stateA.guest, (t - 8.2) * 7.2, 0.45);
    } else {
      animateWalk(stateA.guest, 0, 0);
    }

    // Set B animations
    const s70 = samp(phys.SCALE70, t);
    const s114 = samp(phys.SCALE114, t);
    stateB.platN.topGroup.position.y = 0.25 - s70;
    stateB.platN.needle.rotation.z = -(s70 / 0.15) * 2.2;
    stateB.platH.topGroup.position.y = 0.25 - s114;
    stateB.platH.needle.rotation.z = -(s114 / 0.15) * 2.2;

    stateB.guestB.position.set(-1.1, 0.27 - s70, -0.4);
    if (t < 20.9) {
      stateB.heroB.position.set(1.35, 0, -0.4);
      animateWalk(stateB.heroB, 0, 0);
    } else if (t < 21.2) {
      const u = ssRange(t, 20.9, 21.2);
      stateB.heroB.position.set(lerp(1.35, 0.6, u), Math.sin(u * Math.PI) * 0.28, -0.4);
      animateWalk(stateB.heroB, u * Math.PI, 0.35);
    } else if (t < 30.4) {
      stateB.heroB.position.set(0.6, 0.27 - s114, -0.4);
      animateWalk(stateB.heroB, 0, 0);
    } else if (t < 31.2) {
      const u = ssRange(t, 30.4, 31.2);
      stateB.heroB.position.set(lerp(0.6, 1.2, u), (1 - u) * (0.27 - s114), lerp(-0.4, -1.3, u));
      stateB.heroB.rotation.y = lerp(0, 2.28, u);
      animateWalk(stateB.heroB, u * Math.PI * 2, 0.3);
    } else {
      stateB.heroB.position.set(1.2, 0, -1.3);
      stateB.heroB.rotation.y = 2.28;
      animateWalk(stateB.heroB, 0, 0);
    }
    resolveHeroExpression(stateB.heroB, t);

    const colVal = samp(phys.COL, t);
    stateB.colMesh.scale.y = Math.max(0.001, colVal);
    if (t >= 30.9 && t <= 38.3) {
      const beat = Math.pow(Math.abs(Math.sin((t - 30.9) * Math.PI * 1.1)), 6);
      stateB.heartGroup.scale.setScalar(1 + beat * 0.09);
    } else {
      stateB.heartGroup.scale.setScalar(1);
    }

    // Camera (A1-A4, T1, B1-B5)
    const cam = typeof window !== 'undefined' && window.__app && window.__app.camera;
    if (cam) {
      const pos = new THREE.Vector3();
      const look = new THREE.Vector3();
      let fov = 42;

      if (t < 3.4) {
        const u = ssRange(t, 0.0, 3.4);
        pos.set(lerp(0.9, 0.55, u), lerp(1.15, 1.3, u), lerp(4.6, 3.4, u));
        look.set(0, 1.75, 1.2);
      } else if (t < 7.4) {
        const u = ssRange(t, 3.4, 7.4);
        pos.set(lerp(2.6, 2.7, u), lerp(1.5, 1.45, u), lerp(2.6, -0.9, u));
        look.set(0, stateA.hero.userData.head.position.y, stateA.hero.position.z);
      } else if (t < 11.2) {
        const u = ssRange(t, 7.4, 11.2);
        pos.set(lerp(2.7, 3.4, u), lerp(1.45, 2.6, u), lerp(-0.9, 3.4, u));
        look.set(0, 2.3, 0.4);
      } else if (t < 14.6) {
        const u = ssRange(t, 11.2, 14.6);
        pos.set(lerp(3.4, 0.4, u), lerp(2.6, 1.6, u), lerp(3.4, 3.2, u));
        look.set(0, 1.9, 0.6);
      } else if (t < 16.4) {
        // T1 A -> B fly-through door
        const u = ssRange(t, 14.6, 16.4);
        pos.set(
          lerp(SET_OFFSET.A + 0.4, SET_OFFSET.B + 0.4, u),
          1.6,
          lerp(3.2, 5.4, u)
        );
        look.set(pos.x, 1.6, pos.z - 5.0);
        fov = 42 + Math.sin(u * Math.PI) * 16;
      } else if (t < 19.4) {
        const u = ssRange(t, 16.4, 19.4);
        pos.set(SET_OFFSET.B + lerp(0.6, 0.4, u), lerp(1.7, 1.65, u), lerp(5.2, 3.0, u));
        look.set(SET_OFFSET.B - 3.6, 1.4, -1.5);
      } else if (t < 24.6) {
        const u = ssRange(t, 19.4, 24.6);
        pos.set(SET_OFFSET.B + lerp(0.4, 3.4, u), lerp(1.65, 1.6, u), lerp(3.0, 1.8, u));
        look.set(SET_OFFSET.B - 0.8, 0.5, -0.6);
      } else if (t < 30.4) {
        const u = ssRange(t, 24.6, 30.4);
        pos.set(SET_OFFSET.B + lerp(3.4, -3.2, u), lerp(1.6, 1.1, u), lerp(1.8, 2.2, u));
        look.set(SET_OFFSET.B - 2.2, 0.6, -1.2);
      } else if (t < 34.8) {
        const u = ssRange(t, 30.4, 34.8);
        pos.set(SET_OFFSET.B + lerp(-3.2, 2.2, u), lerp(1.1, 1.4, u), lerp(2.2, 1.6, u));
        look.set(SET_OFFSET.B + 1.9, 1.05, -1.9);
      } else {
        const u = ssRange(t, 34.8, 37.6);
        pos.set(SET_OFFSET.B + lerp(2.2, 3.6, u), lerp(1.4, 2.2, u), lerp(1.6, 3.2, u));
        look.set(SET_OFFSET.B + 4.8, 1.8, -2.0);
      }

      cam.position.copy(pos);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
      cam.lookAt(look);
    }
  }

  function recordFrame(tt) {
    applyFrame(tt + TOFF);
  }

  function update(dt, elapsed) {
    applyFrame(elapsed + TOFF);
  }

  if (typeof window !== 'undefined') {
    window.__physicsReport = phys.REPORT;
  }

function asphaltTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(606);
    ctx.fillStyle = '#585654';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const x = r() * w;
      const y = r() * h;
      const v = r();
      ctx.fillStyle = v < 0.35 ? '#4c4a48' : v < 0.7 ? '#666360' : '#736f6a';
      ctx.fillRect(x, y, 2 + r() * 3, 2 + r() * 3);
    }
    // Dashed center line
    ctx.fillStyle = '#f0dfa8';
    ctx.fillRect(w * 0.5 - 6, 24, 12, 95);
    ctx.fillRect(w * 0.5 - 6, 195, 12, 95);
    ctx.fillRect(w * 0.5 - 6, 365, 12, 95);
  }, 1, 5);
}

function facadeTexture(style = 0, baseHex = '#d8b48a', accentHex = '#9c5a3c') {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(700 + style * 31);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    if (style === 0) {
      // Vertical wood planks
      const cols = 12;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,225,0.08)' : 'rgba(60,35,15,0.08)';
        ctx.fillRect(i * cw, 0, cw, h);
        ctx.strokeStyle = 'rgba(70,42,20,0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(i * cw, 0);
        ctx.lineTo(i * cw, h);
        ctx.stroke();
      }
    } else if (style === 1) {
      // Brick pattern
      const rows = 16;
      const cols = 8;
      const rh = h / rows;
      const cw = w / cols;
      for (let y = 0; y < rows; y++) {
        const off = (y % 2) * (cw * 0.5);
        for (let x = -1; x <= cols; x++) {
          ctx.fillStyle = r() > 0.4 ? accentHex : baseHex;
          ctx.fillRect(x * cw + off + 3, y * rh + 3, cw - 6, rh - 6);
        }
      }
    } else {
      // Warm plaster with horizontal band & windows
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, h * 0.46, w, 18);
      ctx.fillRect(0, h * 0.92, w, 24);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const wx = 55 + col * 155;
          const wy = 55 + row * 235;
          ctx.fillStyle = '#4e5d6c';
          ctx.fillRect(wx, wy, 92, 118);
          ctx.strokeStyle = '#f5ebd8';
          ctx.lineWidth = 6;
          ctx.strokeRect(wx, wy, 92, 118);
        }
      }
    }
  }, 1, 1);
}

function goldenGrassTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    const r = rng(808);
    ctx.fillStyle = '#caa64f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = r() * w;
      const y = r() * h;
      const v = r();
      ctx.fillStyle = v < 0.35 ? '#b9933e' : v < 0.72 ? '#d9b862' : '#e4c878';
      ctx.fillRect(x, y, 2 + r() * 4, 2 + r() * 5);
    }
  }, 10, 6);
}

function sunsetHillsTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#f29f58');
    sky.addColorStop(0.55, '#fbd188');
    sky.addColorStop(1, '#d99b4e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun glow
    ctx.fillStyle = 'rgba(255,246,214,0.65)';
    ctx.beginPath();
    ctx.arc(w * 0.65, h * 0.44, 46, 0, Math.PI * 2);
    ctx.fill();

    // 3 layered hills
    const hills = [
      { yBase: 0.56, amp: 28, freq: 0.011, phase: 0.4, col: '#c48347' },
      { yBase: 0.68, amp: 24, freq: 0.015, phase: 2.1, col: '#a96b38' },
      { yBase: 0.80, amp: 18, freq: 0.019, phase: 4.0, col: '#8d562b' },
    ];
    hills.forEach((hl) => {
      ctx.fillStyle = hl.col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const y = h * hl.yBase - Math.sin(x * hl.freq + hl.phase) * hl.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
  });
}

function buildSetC(gC) {
  const matRoad = new THREE.MeshStandardMaterial({
    map: asphaltTexture(),
    roughness: 0.88,
    metalness: 0.02,
  });
  const matSidewalk = new THREE.MeshStandardMaterial({
    map: tileTexture('#cbb59a'),
    roughness: 0.78,
    metalness: 0.02,
  });
  const matWood = makeMat(0x8a5a33, 0.65);
  const matSeatBlue = makeMat(0x2e5f8a, 0.58, 0.08);

  // Asphalt road running along z (width 5, length 26)
  const road = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.05, 26), matRoad);
  road.position.set(0, -0.02, -2.0);
  road.receiveShadow = true;
  gC.add(road);

  // Sidewalks on both sides
  const walkL = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 26), matSidewalk);
  walkL.position.set(-4.75, 0.04, -2.0);
  walkL.receiveShadow = true;

  const walkR = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 26), matSidewalk);
  walkR.position.set(4.75, 0.04, -2.0);
  walkR.receiveShadow = true;
  gC.add(walkL, walkR);

  // 3 storefronts on left side (x = -4.2) with distinct facades & awnings
  const shops = [
    { z: 2.2, style: 0, base: '#c99663', acc: '#8c5832', awning: 0xb03a2e },
    { z: -0.6, style: 1, base: '#b85a3a', acc: '#944329', awning: 0x2e5f8a },
    { z: -3.4, style: 2, base: '#ebd5b3', acc: '#c99e67', awning: 0x4b833b },
  ];
  shops.forEach((sh) => {
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.6, 2.7),
      new THREE.MeshStandardMaterial({
        map: facadeTexture(sh.style, sh.base, sh.acc),
        roughness: 0.75,
      })
    );
    facade.position.set(-5.4, 1.9, sh.z);
    facade.castShadow = true;
    facade.receiveShadow = true;

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.14, 2.6),
      makeMat(sh.awning, 0.72)
    );
    awning.position.set(-3.75, 2.35, sh.z);
    awning.rotation.z = -0.22;
    awning.castShadow = true;
    gC.add(facade, awning);
  });

  // Food stall at (-3.6, z=2.2): table + 3 giant plates with stacked white rice balls (r=0.16) + stools
  const stallGroup = new THREE.Group();
  stallGroup.position.set(-3.6, 0.1, 2.2);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 1.95), matWood);
  counter.position.set(0, 0.39, 0);
  counter.castShadow = true;
  stallGroup.add(counter);

  [-0.58, 0, 0.58].forEach((pz, idx) => {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.04, 18),
      makeMat(0xf8f9fa, 0.35)
    );
    plate.position.set(0.05, 0.8, pz);
    stallGroup.add(plate);

    const ballPositions = [
      [0.05, 0.94, pz],
      [-0.06, 0.94, pz + 0.09],
      [0.14, 0.94, pz - 0.08],
      [0.04, 1.15, pz + (idx % 2 === 0 ? 0.02 : -0.02)],
    ];
    ballPositions.forEach(([bx, by, bz]) => {
      const riceBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 14),
        makeMat(0xffffff, 0.55)
      );
      riceBall.position.set(bx, by, bz);
      riceBall.castShadow = true;
      stallGroup.add(riceBall);
    });

    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.44, 14),
      matWood
    );
    stool.position.set(0.68, 0.22, pz);
    stallGroup.add(stool);
  });
  gC.add(stallGroup);

  // Furniture display bed at (-3.6, z=-0.6): wooden frame 2.0x0.95, white mattress 0.18 (top y=0.55 on sidewalk), pillow at +z
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-3.55, 0.1, -0.6);
  const bedFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.37, 2.0),
    matWood
  );
  bedFrame.position.y = 0.185;
  bedFrame.castShadow = true;

  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.78, 0.08),
    matWood
  );
  headboard.position.set(0, 0.39, 0.98);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.18, 1.94),
    makeMat(0xfafafa, 0.85)
  );
  mattress.position.y = 0.37 + 0.09; // top = 0.55 above sidewalk
  mattress.castShadow = true;

  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.11, 0.34),
    makeMat(0xebeef2, 0.82)
  );
  pillow.position.set(0, 0.6, 0.74);
  bedGroup.add(bedFrame, headboard, mattress, pillow);
  gC.add(bedGroup);

  // Separate lying hero on display bed (head at +z, feet overhanging -z by 0.25m)
  const heroLie = makeHero();
  heroLie.rotation.x = -Math.PI * 0.5;
  heroLie.rotation.z = Math.PI;
  // Local +Y of hero points towards -z in world when rotated -90 deg around X;
  // Head is at local y=1.8..2.0 -> place root at z=+0.75 so head is at z=+0.75 (pillow) and feet (y=0) reach z=-1.25 (0.25m past bed -z edge at -1.0)
  heroLie.position.set(-3.55, 0.1 + 0.55 + 0.12, -1.85);
  heroLie.visible = false;
  gC.add(heroLie);

  // Airplane seats on right side (3.1, z=-2.6): 2 rows of 2 blue seats, pitch 0.76m marked by floor rails
  const seatCluster = new THREE.Group();
  seatCluster.position.set(3.1, 0.1, -2.6);

  [-0.36, 0.36].forEach((rx) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.025, 1.65),
      makeMat(0x95a5a6, 0.35, 0.75)
    );
    rail.position.set(rx, 0.0125, -0.35);
    seatCluster.add(rail);
  });

  // Front row at z = -0.76, back row at z = 0.0 (facing -z)
  [-0.76, 0.0].forEach((rz) => {
    [-0.26, 0.26].forEach((sx) => {
      const seat = new THREE.Group();
      seat.position.set(sx, 0, rz);
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.1, 0.46),
        matSeatBlue
      );
      cushion.position.set(0, 0.4, 0);
      cushion.castShadow = true;

      const backrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.65, 0.1),
        matSeatBlue
      );
      backrest.position.set(0, 0.725, 0.2);
      backrest.castShadow = true;

      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.35, 0.32),
        makeMat(0x34495e, 0.5, 0.5)
      );
      leg.position.set(0, 0.175, 0);
      seat.add(cushion, backrest, leg);
      seatCluster.add(seat);
    });
  });
  gC.add(seatCluster);

  // Seated hero in back row (3.1 - 0.26, z = -2.6), knees bent touching front backrest
  const heroSit = makeHero();
  heroSit.position.set(3.1 - 0.26, 0.1 + 0.06, -2.6 + 0.02);
  heroSit.rotation.y = Math.PI;
  // Bend hips forward & knees downward so knees touch front row backrest at z = -0.56
  heroSit.userData.legL.rotation.x = -Math.PI * 0.46;
  heroSit.userData.legR.rotation.x = -Math.PI * 0.46;
  heroSit.userData.armL.rotation.x = -0.35;
  heroSit.userData.armR.rotation.x = -0.35;
  heroSit.visible = false;
  gC.add(heroSit);

  // Walking hero in Set C
  const heroWalk = makeHero();
  heroWalk.position.set(-1.6, 0.1, 4.2);
  heroWalk.rotation.y = Math.PI;
  gC.add(heroWalk);

  // High jump bar at road end (0, z=-7.5): sand pit 3x2 + two standards + horizontal bar at 2.45m
  const jumpGroup = new THREE.Group();
  jumpGroup.position.set(0, 0, -7.5);
  const sandPit = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.12, 2.0),
    makeMat(0xe6c88a, 0.92)
  );
  sandPit.position.set(0, 0.04, -0.8);
  sandPit.receiveShadow = true;
  jumpGroup.add(sandPit);

  [-1.55, 1.55].forEach((px) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.28),
      makeMat(0x2c3e50, 0.5, 0.6)
    );
    base.position.set(px, 0.04, 0);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 2.65, 10),
      makeMat(0xecf0f1, 0.35, 0.7)
    );
    pole.position.set(px, 1.325, 0);
    pole.castShadow = true;
    jumpGroup.add(base, pole);
  });

  const crossBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 3.1, 12),
    makeMat(0xe74c3c, 0.4)
  );
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 2.45, 0);
  crossBar.castShadow = true;
  jumpGroup.add(crossBar);
  gC.add(jumpGroup);

  // Background buildings (3 distinct facades) on far right
  [
    { x: 6.4, z: 2.6, h: 4.8, style: 2, base: '#e6c79c', acc: '#b8844c' },
    { x: 6.5, z: -0.8, h: 5.6, style: 1, base: '#b56345', acc: '#8c462e' },
    { x: 6.4, z: -4.2, h: 4.4, style: 0, base: '#c29b70', acc: '#7c5530' },
  ].forEach((bg) => {
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, bg.h, 3.1),
      new THREE.MeshStandardMaterial({
        map: facadeTexture(bg.style, bg.base, bg.acc),
        roughness: 0.78,
      })
    );
    bMesh.position.set(bg.x, bg.h * 0.5, bg.z);
    bMesh.castShadow = true;
    gC.add(bMesh);
  });

  // 3 trees, 2 street lamps, flagpole with sinusoidal flag
  const t1 = makeTree(71, 0.95);
  t1.position.set(4.5, 0.1, 3.8);
  const t2 = makeTree(72, 1.05);
  t2.position.set(4.6, 0.1, -5.2);
  const t3 = makeTree(73, 0.9);
  t3.position.set(-4.4, 0.1, -6.2);
  gC.add(t1, t2, t3);

  [6.4, -4.4].forEach((lz) => {
    const lamp = new THREE.Group();
    lamp.position.set(2.75, 0.1, lz);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.06, 3.4, 10),
      makeMat(0x2f3640, 0.4, 0.75)
    );
    post.position.y = 1.7;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
    );
    globe.position.y = 3.45;
    lamp.add(post, globe);
    gC.add(lamp);
  });

  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 3.8, 10),
    makeMat(0xdcdde1, 0.35, 0.8)
  );
  flagPole.position.set(-2.75, 1.9, -6.6);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.52, 8, 2),
    makeMat(0xe89b3c, 0.7, 0.0, { side: THREE.DoubleSide })
  );
  flag.position.set(-2.32, 3.45, -6.6);
  gC.add(flagPole, flag);

  // 3 slow sidewalk pedestrians
  const walkerSpecs = [
    { x: -2.9, z: 5.2, dir: -1, shirt: 0x4b7bec, baseZ: 5.2 },
    { x: 3.9, z: 1.5, dir: -1, shirt: 0x20bf6b, baseZ: 1.5 },
    { x: -3.1, z: -4.8, dir: 1, shirt: 0xf7b731, baseZ: -4.8 },
  ];
  const walkers = walkerSpecs.map((ws) => {
    const fig = makeFigure(0xdba882, ws.shirt, 0x2f3542, 1.7);
    fig.position.set(ws.x, 0.1, ws.z);
    fig.rotation.y = ws.dir < 0 ? Math.PI : 0;
    fig.userData.walkSpec = ws;
    gC.add(fig);
    return fig;
  });

  // 3 evening clouds
  const cloudMat = makeMat(0xffe1b8, 0.9);
  [
    [-3.5, 6.2, -9.5],
    [1.8, 6.8, -11.0],
    [5.2, 5.9, -8.5],
  ].forEach(([cx, cy, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.65 - i * 0.1, 12, 10), cloudMat);
      puff.position.set((i - 1) * 0.55, (i % 2) * 0.15, 0);
      cg.add(puff);
    }
    gC.add(cg);
  });

  return {
    heroWalk,
    heroLie,
    heroSit,
    flag,
    walkers,
  };
}

function buildSetD(gD) {
  // Golden hour grass floor 30x14m
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.06, 14),
    new THREE.MeshStandardMaterial({
      map: goldenGrassTexture(),
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  floor.position.set(0, -0.02, 0);
  floor.receiveShadow = true;
  gD.add(floor);

  // Old door frame 2.03m at (-1.9, 0, 0.6) tilted z = 0.03
  const oldFrame = makeDoorFrame(2.03, 0x7a6248, null);
  oldFrame.position.set(-1.9, 0, 0.6);
  oldFrame.rotation.z = 0.03;
  gD.add(oldFrame);

  // New door frame 2.45m at (0.4, 0, 0.4) with wide open door leaf (105 deg)
  const newFrame = makeDoorFrame(2.45, 0xa9743f, 105);
  newFrame.position.set(0.4, 0, 0.4);
  gD.add(newFrame);

  // Giant stylized heart statue 1.6m tall at (2.6, 0, 0.9) on low stone pedestal 0.3m
  const heartPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.68, 0.3, 24),
    makeMat(0x95a5a6, 0.72)
  );
  heartPedestal.position.set(1.15, 0.15, 0.35);
  heartPedestal.receiveShadow = true;
  gD.add(heartPedestal);

  const heart = new THREE.Group();
  heart.position.set(1.15, 0.3, 0.35);
  const matGlossHeart = makeMat(0xc22f3d, 0.25, 0.12);
  const lobeL = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), matGlossHeart);
  lobeL.position.set(-0.31, 1.12, 0);
  lobeL.castShadow = true;
  const lobeR = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), matGlossHeart);
  lobeR.position.set(0.31, 1.12, 0);
  lobeR.castShadow = true;
  const bottomCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.05, 24), matGlossHeart);
  bottomCone.rotation.x = Math.PI;
  bottomCone.position.set(0, 0.56, 0);
  bottomCone.castShadow = true;
  heart.add(lobeL, lobeR, bottomCone);
  gD.add(heart);

  // Large golden-edged tree at (-4.5, -2)
  const bigTree = makeTree(909, 1.55);
  bigTree.position.set(-4.5, 0, -2.0);
  bigTree.traverse((obj) => {
    if (obj.isMesh && obj.geometry.type === 'IcosahedronGeometry') {
      obj.material = makeMat(0xb58b2a, 0.75);
    }
  });
  gD.add(bigTree);

  // Wooden fence along z = -3.2
  const fenceMat = makeMat(0x9c6b3b, 0.75);
  for (let fx = -10; fx <= 10; fx += 1.6) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), fenceMat);
    post.position.set(fx, 0.475, -3.2);
    post.castShadow = true;
    gD.add(post);
  }
  [0.35, 0.75].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.07, 0.05), fenceMat);
    rail.position.set(0, ry, -3.2);
    gD.add(rail);
  });

  // 3-layer sunset hills backdrop plane at z = -9
  const hillBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 14),
    new THREE.MeshBasicMaterial({ map: sunsetHillsTexture() })
  );
  hillBackdrop.position.set(0, 6.2, -9.0);
  gD.add(hillBackdrop);

  // 2 lit park lamps (emissive sphere + pole)
  [-3.2, 4.4].forEach((lx) => {
    const pLamp = new THREE.Group();
    pLamp.position.set(lx, 0, -1.6);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 2.7, 10),
      makeMat(0x3d352e, 0.5, 0.6)
    );
    pole.position.y = 1.35;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff0c2,
        emissive: 0xffb84d,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    bulb.position.y = 2.78;
    pLamp.add(pole, bulb);
    gD.add(pLamp);
  });

  // 8 shrubs
  const rShrub = rng(912);
  for (let i = 0; i < 8; i++) {
    const sx = -6.5 + i * 1.9 + (rShrub() - 0.5) * 0.5;
    const sz = -2.4 + (rShrub() - 0.5) * 0.9;
    const shrub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.36 + rShrub() * 0.16, 1),
      makeMat(i % 2 === 0 ? 0x7b8c32 : 0x999c38, 0.85)
    );
    shrub.position.set(sx, 0.28, sz);
    shrub.castShadow = true;
    gD.add(shrub);
  }

  // 60 instanced colored flowers
  const rFlw = rng(925);
  const flowerCount = 60;
  const flowerInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    flowerCount
  );
  const dummy = new THREE.Object3D();
  const fColors = [0xff6b6b, 0xffd93d, 0xff9f43, 0xffffff, 0xf368e0];
  for (let i = 0; i < flowerCount; i++) {
    dummy.position.set(
      (rFlw() - 0.5) * 14.0,
      0.03,
      (rFlw() - 0.5) * 8.0
    );
    dummy.scale.set(0.8 + rFlw() * 0.6, 0.45, 0.8 + rFlw() * 0.6);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    flowerInst.setColorAt(i, new THREE.Color(fColors[i % fColors.length]));
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  gD.add(flowerInst);

  // Park bench
  const bench = new THREE.Group();
  bench.position.set(-3.4, 0, 2.2);
  bench.rotation.y = 0.45;
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.45), fenceMat);
  bSeat.position.y = 0.44;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.45, 0.06), fenceMat);
  bBack.position.set(0, 0.68, -0.2);
  bench.add(bSeat, bBack);
  gD.add(bench);

  // 3 slow-moving sunset clouds
  const clouds = [];
  const dCloudMat = makeMat(0xffcfa0, 0.92);
  [
    [-5.0, 5.4, -7.2],
    [0.8, 6.0, -7.8],
    [5.8, 5.2, -7.0],
  ].forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.userData.baseX = cx;
    cg.userData.speed = 0.14 + idx * 0.03;
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.75 - k * 0.12, 12, 10), dCloudMat);
      m.position.set((k - 1) * 0.65, (k % 2) * 0.16, 0);
      cg.add(m);
    }
    gD.add(cg);
    clouds.push(cg);
  });

  // Hero D at (0.4, 0, 3.4) initially facing -z towards new doorway
  const hero = makeHero();
  hero.position.set(0.4, 0, 3.4);
  hero.rotation.y = Math.PI;
  gD.add(hero);

  // Normal figure at (1.8, 0, 1.4)
  const guest = makeFigure(0xdba882, 0x3c6e8f, 0x2f3542, 1.7);
  guest.position.set(1.8, 0, 1.4);
  guest.rotation.y = -0.35;
  gD.add(guest);

  return {
    hero,
    guest,
    heart,
    clouds,
  };
}

const stateC = buildSetC(gC);
const stateD = buildSetD(gD);

const CAM_SEGS = [
    // Set A
    {
      t0: 0.0,
      t1: 3.4,
      p0: [SET_OFFSET.A + 0.9, 1.35, 4.3],
      p1: [SET_OFFSET.A + 0.55, 1.45, 3.4],
      g0: [SET_OFFSET.A + 0.0, 1.78, 1.15],
      g1: [SET_OFFSET.A + 0.0, 1.78, 1.15],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 3.4,
      t1: 7.4,
      p0: [SET_OFFSET.A + 1.2, 1.6, 2.5],
      p1: [SET_OFFSET.A + 1.25, 1.58, 1.3],
      g0: [SET_OFFSET.A + 0.0, 1.8, 1.2],
      g1: [SET_OFFSET.A + 0.0, 1.64, -0.6],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 7.4,
      t1: 9.3,
      p0: [SET_OFFSET.A + 1.25, 1.58, 1.3],
      p1: [SET_OFFSET.A + 0.1, 1.6, 1.5],
      g0: [SET_OFFSET.A + 0.0, 1.64, -0.6],
      g1: [SET_OFFSET.A + 0.0, 1.6, -0.9],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 9.3,
      t1: 11.2,
      p0: [SET_OFFSET.A + 0.1, 1.6, 1.5],
      p1: [SET_OFFSET.A - 3.3, 1.85, -1.9],
      g0: [SET_OFFSET.A + 0.0, 1.6, -0.9],
      g1: [SET_OFFSET.A + 0.0, 1.62, -0.7],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 11.2,
      t1: 14.6,
      p0: [SET_OFFSET.A - 3.3, 1.85, -1.9],
      p1: [SET_OFFSET.A + 0.3, 1.65, -0.6],
      g0: [SET_OFFSET.A + 0.0, 1.62, -0.7],
      g1: [SET_OFFSET.A + 0.05, 1.7, -0.1],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    // T1: A -> B dolly-zoom fly through doorway
    {
      t0: 14.6,
      t1: 16.4,
      p0: [SET_OFFSET.A + 0.3, 1.65, -0.6],
      p1: [SET_OFFSET.B + 0.4, 1.6, 5.4],
      g0: [SET_OFFSET.A + 0.2, 1.7, 2.0],
      g1: [SET_OFFSET.B + 0.4, 1.6, 0.0],
      fov0: 42,
      fov1: 42,
      fovPulse: 16,
      ease: 'ss',
    },
    // Set B
    {
      t0: 16.4,
      t1: 19.4,
      p0: [SET_OFFSET.B + 0.4, 1.6, 5.4],
      p1: [SET_OFFSET.B - 0.2, 1.6, 3.0],
      g0: [SET_OFFSET.B - 1.8, 1.5, -1.2],
      g1: [SET_OFFSET.B - 3.35, 1.3, -1.35],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 19.4,
      t1: 24.6,
      p0: [SET_OFFSET.B - 0.2, 1.6, 3.0],
      p1: [SET_OFFSET.B + 3.4, 1.7, 1.8],
      g0: [SET_OFFSET.B - 3.35, 1.3, -1.35],
      g1: [SET_OFFSET.B - 0.8, 0.5, -0.6],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 24.6,
      t1: 30.4,
      p0: [SET_OFFSET.B + 3.4, 1.7, 1.8],
      p1: [SET_OFFSET.B + 0.2, 2.3, 2.6],
      g0: [SET_OFFSET.B - 0.8, 0.5, -0.6],
      g1: [SET_OFFSET.B - 2.3, 0.4, -1.3],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 30.4,
      t1: 34.8,
      p0: [SET_OFFSET.B + 0.2, 2.3, 2.6],
      p1: [SET_OFFSET.B + 2.5, 1.4, 1.35],
      g0: [SET_OFFSET.B + 0.9, 0.85, -1.5],
      g1: [SET_OFFSET.B + 1.85, 1.0, -1.85],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 34.8,
      t1: 37.6,
      p0: [SET_OFFSET.B + 2.5, 1.4, 1.35],
      p1: [SET_OFFSET.B - 0.9, 1.7, 2.6],
      g0: [SET_OFFSET.B + 2.6, 1.2, -1.9],
      g1: [SET_OFFSET.B + 4.88, 1.8, -2.0],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    // T2: B -> C whip-pan
    {
      t0: 37.6,
      t1: 38.83,
      p0: [SET_OFFSET.B - 0.9, 1.7, 2.6],
      p1: [SET_OFFSET.C + 1.2, 1.7, 5.6],
      g0: [SET_OFFSET.B + 4.88, 1.8, -2.0],
      g1: [SET_OFFSET.C + 1.2, 1.5, 0.6],
      fov0: 42,
      fov1: 42,
      fovPulse: 18,
      whipYaw: true,
      ease: 'ss',
    },
    // Set C
    {
      t0: 38.83,
      t1: 41.4,
      p0: [SET_OFFSET.C + 3.9, 1.7, 5.6],
      p1: [SET_OFFSET.C + 3.8, 1.6, 2.0],
      g0: [SET_OFFSET.C + 1.7, 1.3, 4.4],
      g1: [SET_OFFSET.C + 0.7, 1.2, 0.8],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 41.4,
      t1: 42.9,
      p0: [SET_OFFSET.C + 3.8, 1.6, 2.0],
      p1: [SET_OFFSET.C - 2.4, 1.25, 1.4],
      g0: [SET_OFFSET.C - 3.0, 0.8, -0.2],
      g1: [SET_OFFSET.C - 3.55, 0.5, -1.1],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 42.9,
      t1: 44.0,
      p0: [SET_OFFSET.C - 2.4, 1.25, 1.4],
      p1: [SET_OFFSET.C - 0.6, 1.3, 0.2],
      g0: [SET_OFFSET.C - 3.55, 0.5, -1.1],
      g1: [SET_OFFSET.C + 2.9, 1.0, -2.55],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 44.0,
      t1: 45.3,
      p0: [SET_OFFSET.C - 0.6, 1.3, 0.2],
      p1: [SET_OFFSET.C + 0.9, 1.3, -0.6],
      g0: [SET_OFFSET.C + 2.9, 1.0, -2.55],
      g1: [SET_OFFSET.C + 2.9, 1.0, -2.55],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    // T3: C -> D fly-through over 2.45m high-jump bar
    {
      t0: 45.3,
      t1: 46.4,
      p0: [SET_OFFSET.C + 0.9, 1.3, -0.6],
      p1: [SET_OFFSET.D + 1.6, 1.9, 6.2],
      g0: [SET_OFFSET.C + 0.0, 2.45, -7.5],
      g1: [SET_OFFSET.D + 0.4, 1.6, 0.6],
      fov0: 42,
      fov1: 42,
      fovPulse: 10,
      jumpArc: true,
      ease: 'ss',
    },
    // Set D
    {
      t0: 46.4,
      t1: 49.7,
      p0: [SET_OFFSET.D + 3.2, 1.8, 4.6],
      p1: [SET_OFFSET.D + 2.2, 1.7, 3.4],
      g0: [SET_OFFSET.D - 0.5, 1.5, 0.6],
      g1: [SET_OFFSET.D - 0.3, 1.55, 0.6],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 49.7,
      t1: 54.5,
      p0: [SET_OFFSET.D + 2.6, 1.75, 4.6],
      p1: [SET_OFFSET.D + 1.2, 1.65, 4.3],
      g0: [SET_OFFSET.D + 0.0, 1.5, 1.2],
      g1: [SET_OFFSET.D + 0.4, 1.5, 1.9],
      fov0: 42,
      fov1: 42,
      ease: 'ss',
    },
    {
      t0: 54.5,
      t1: TOTAL,
      p0: [SET_OFFSET.D + 1.2, 1.65, 4.3],
      p1: [SET_OFFSET.D - 0.55, 1.42, 4.6],
      g0: [SET_OFFSET.D + 0.15, 1.55, 0.55],
      g1: [SET_OFFSET.D + 0.15, 1.55, 0.55],
      fov0: 42,
      fov1: 42,
      ease: 'lin',
    },
  ];

  const ALL_CARDS = [
    ['card-hook', 0.0, 7.0],
    ['card-pintu', 7.7, 15.2],
    ['card-belanda', 15.9, 21.0],
    ['card-kubus', 22.8, 30.2],
    ['card-jantung', 30.8, 38.3],
    ['card-ranjang', 38.9, 45.0],
    ['card-berkesan', 46.3, 49.6],
    ['card-tanya', 50.6, 54.4],
    ['card-tease', 55.1, 59.63],
  ];

  function card(id, t0, t1, t) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    if (!el) return;
    if (t >= t0 && t <= t1) {
      const dt = t - t0;
      let sc = 1.0;
      let op = 1.0;
      if (dt < 0.25) {
        const u = dt / 0.25;
        op = clamp(u * 1.4, 0, 1);
        sc = u < 0.65 ? lerp(0.6, 1.08, u / 0.65) : lerp(1.08, 1.0, (u - 0.65) / 0.35);
      }
      el.style.opacity = op.toFixed(3);
      el.style.transform = `scale(${sc.toFixed(4)})`;
    } else {
      el.style.opacity = '0';
      el.style.transform = 'scale(0.6)';
    }
  }

  let prevExprName = 'normal';
  let currExprName = 'normal';
  let exprSwitchTime = -10;

  function applyHeroExpression(hero, t) {
    const exprWins = [
      ['kaget', 1.6, 3.8],
      ['berusaha', 4.4, 7.4],
      ['kagum', 31.2, 35.0],
      ['berusaha', 43.4, 45.2],
      ['lega', 47.6, 59.63],
    ];
    let targetName = 'normal';
    for (let i = 0; i < exprWins.length; i++) {
      const [nm, a, b] = exprWins[i];
      if (t >= a && t <= b) {
        targetName = nm;
        break;
      }
    }
    if (targetName !== currExprName) {
      prevExprName = currExprName;
      currExprName = targetName;
      exprSwitchTime = t;
    }

    const blend = ssRange(t, exprSwitchTime, exprSwitchTime + 0.35);
    const fromSt = EXPR_TABLE[prevExprName] || EXPR_TABLE.normal;
    const toSt = EXPR_TABLE[currExprName] || EXPR_TABLE.normal;

    hero.userData.exprState.browY = lerp(fromSt.browY, toSt.browY, blend);
    hero.userData.exprState.browRot = lerp(fromSt.browRot, toSt.browRot, blend);
    hero.userData.exprState.lidCover = lerp(fromSt.lidCover, toSt.lidCover, blend);
    hero.userData.exprState.eyeScale = lerp(fromSt.eyeScale, toSt.eyeScale, blend);
    setExpression(hero, currExprName, blend);
  }

  function applyFrame(rawT) {
    const t = clamp(rawT, 0, TOTAL);

    // 1. Update DOM cards
    if (typeof document !== 'undefined') {
      const seriesEl = document.getElementById('card-series');
      if (seriesEl) {
        seriesEl.style.opacity = '1';
        seriesEl.style.transform = 'scale(1)';
      }
    }
    for (let i = 0; i < ALL_CARDS.length; i++) {
      card(ALL_CARDS[i][0], ALL_CARDS[i][1], ALL_CARDS[i][2], t);
    }

    // 2. Set A choreography
    const lampTheta = samp(phys.THETA, t);
    stateA.lampPivot.rotation.x = lampTheta;
    stateA.curtain.children[0].rotation.z = Math.sin(t * 1.45) * 0.032;
    stateA.curtain.children[1].rotation.z = Math.sin(t * 1.45 + 0.9) * 0.032;

    if (t < 3.4) {
      stateA.hero.position.set(0, 0, 1.2);
      stateA.hero.rotation.y = 0;
      stateA.hero.rotation.x = 0;
      stateA.hero.userData.head.position.y = 1.8;
      stateA.hero.userData.head.rotation.x = 0;
      animateWalk(stateA.hero, 0, 0);
    } else if (t < 7.4) {
      const u = ssRange(t, 3.4, 7.4);
      const hz = lerp(1.2, -0.9, u);
      const duckPhase = clamp((t - 4.4) / 1.2, 0, 1);
      const duckWave = Math.sin(duckPhase * Math.PI); // peak 1.0 at t=6.2
      stateA.hero.position.set(0, -duckWave * 0.1, hz);
      stateA.hero.rotation.y = Math.PI * ssRange(t, 3.4, 4.2);
      stateA.hero.rotation.x = -duckWave * 0.16;
      stateA.hero.userData.head.position.y = 1.8 - duckWave * 0.08;
      stateA.hero.userData.head.rotation.x = -duckWave * 0.25;
      animateWalk(stateA.hero, (t - 3.4) * 6.8, 0.48);
    } else if (t < 11.2) {
      stateA.hero.position.set(0, 0, -0.9);
      stateA.hero.rotation.x = 0;
      stateA.hero.userData.head.position.y = 1.8;
      stateA.hero.userData.head.rotation.x = 0;
      animateWalk(stateA.hero, 0, 0);
    } else {
      const u = ssRange(t, 11.2, 14.2);
      stateA.hero.position.set(lerp(0, -0.85, u), 0, lerp(-0.9, 0.1, u));
      stateA.hero.rotation.y = Math.PI * (1 - u * 0.85);
      stateA.hero.rotation.x = 0;
      stateA.hero.userData.head.position.y = 1.8;
      stateA.hero.userData.head.rotation.x = 0;
      animateWalk(stateA.hero, (t - 11.2) * 5.5, u > 0.02 && u < 0.98 ? 0.4 : 0);
    }

    if (t < 8.5) {
      stateA.guest.position.set(-1.8, 0, 3.0);
      stateA.guest.rotation.y = Math.PI;
      animateWalk(stateA.guest, 0, 0);
    } else if (t <= 10.5) {
      const u = ssRange(t, 8.5, 10.5);
      const gx = u < 0.35 ? lerp(-1.8, 0.0, u / 0.35) : lerp(0.0, -1.2, (u - 0.35) / 0.65);
      const gz = lerp(3.0, -1.6, u);
      stateA.guest.position.set(gx, 0, gz);
      stateA.guest.rotation.y = Math.PI;
      animateWalk(stateA.guest, (t - 8.5) * 7.6, 0.46);
    } else {
      stateA.guest.position.set(-1.2, 0, -1.6);
      animateWalk(stateA.guest, 0, 0);
    }

    // 3. Set B choreography
    const s70 = samp(phys.SCALE70, t);
    const s114 = samp(phys.SCALE114, t);
    stateB.platN.topGroup.position.y = 0.25 - s70;
    stateB.platN.needle.rotation.z = -(s70 / 0.15) * 2.1;
    stateB.platH.topGroup.position.y = 0.25 - s114;
    stateB.platH.needle.rotation.z = -(s114 / 0.15) * 2.1;

    if (t < 20.3) {
      stateB.guestB.position.set(-1.9, 0, -0.4);
      animateWalk(stateB.guestB, 0, 0);
    } else if (t < 20.6) {
      const u = ssRange(t, 20.3, 20.6);
      stateB.guestB.position.set(
        lerp(-1.9, -1.1, u),
        Math.sin(u * Math.PI) * 0.28 + u * 0.27,
        -0.4
      );
      animateWalk(stateB.guestB, u * Math.PI, 0.35);
    } else {
      stateB.guestB.position.set(-1.1, 0.27 - s70, -0.4);
      animateWalk(stateB.guestB, 0, 0);
    }

    if (t < 20.9) {
      stateB.heroB.position.set(1.4, 0, -0.4);
      animateWalk(stateB.heroB, 0, 0);
    } else if (t < 21.2) {
      const u = ssRange(t, 20.9, 21.2);
      stateB.heroB.position.set(
        lerp(1.4, 0.6, u),
        Math.sin(u * Math.PI) * 0.3 + u * 0.27,
        -0.4
      );
      animateWalk(stateB.heroB, u * Math.PI, 0.36);
    } else if (t < 30.4) {
      stateB.heroB.position.set(0.6, 0.27 - s114, -0.4);
      animateWalk(stateB.heroB, 0, 0);
    } else if (t < 31.2) {
      const u = ssRange(t, 30.4, 31.2);
      stateB.heroB.position.set(lerp(0.6, 1.2, u), (1 - u) * (0.27 - s114), lerp(-0.4, -1.3, u));
      stateB.heroB.rotation.y = lerp(0, 2.28, u);
      animateWalk(stateB.heroB, u * Math.PI * 2, 0.3);
    } else {
      stateB.heroB.position.set(1.2, 0, -1.3);
      stateB.heroB.rotation.y = 2.28;
      animateWalk(stateB.heroB, 0, 0);
    }

    if (t >= 31.0 && t <= 35.0) {
      const lookU = Math.min(ssRange(t, 31.0, 31.5), 1 - ssRange(t, 34.5, 35.0));
      stateB.heroB.userData.head.rotation.y = -0.68 * lookU;
    } else {
      stateB.heroB.userData.head.rotation.y = 0;
    }

    const colVal = samp(phys.COL, t);
    const colNext = samp(phys.COL, Math.min(TOTAL, t + 1 / FPS));
    const dColDt = Math.max(0, (colNext - colVal) * FPS);
    stateB.colMesh.scale.y = Math.max(0.001, colVal);
    stateB.heartGroup.scale.setScalar(1 + clamp(0.1 * dColDt, 0, 0.14));

    // 4. Set C choreography
    for (let i = 0; i < stateC.walkers.length; i++) {
      const wFig = stateC.walkers[i];
      const spec = wFig.userData.walkSpec;
      const cycle = ((t * 0.55 + i * 2.1) % 8.0);
      const forward = cycle < 4.0;
      const segU = forward ? cycle / 4.0 : (8.0 - cycle) / 4.0;
      const zPos = spec.baseZ + (segU - 0.5) * 4.2 * spec.dir;
      wFig.position.z = zPos;
      const movingDir = forward ? spec.dir : -spec.dir;
      wFig.rotation.y = movingDir < 0 ? Math.PI : 0;
      animateWalk(wFig, t * 5.2 + i, 0.38);
    }

    stateC.flag.rotation.y = Math.sin(t * 5.5) * 0.22;
    stateC.flag.scale.x = 1 + Math.sin(t * 7.0) * 0.05;

    const showWalk = t < 41.2;
    const showLie = t >= 41.2 && t < 42.9;
    const showSit = t >= 42.9;

    stateC.heroWalk.visible = showWalk;
    stateC.heroLie.visible = showLie;
    stateC.heroSit.visible = showSit;

    if (showWalk) {
      const u = ssRange(t, 38.83, 41.2);
      stateC.heroWalk.position.set(lerp(1.8, 0.6, u), 0.1, lerp(4.6, 0.6, u));
      animateWalk(stateC.heroWalk, (t - 38.83) * 6.4, 0.45);
    } else if (showLie) {
      const swing = Math.sin((t - 41.2) * 3.8) * 0.14;
      stateC.heroLie.userData.legL.rotation.x = swing;
      stateC.heroLie.userData.legR.rotation.x = -swing;
    } else if (showSit) {
      // Knees bent touching front seat backrest (0.76m pitch)
      stateC.heroSit.userData.legL.rotation.x = -Math.PI * 0.47;
      stateC.heroSit.userData.legR.rotation.x = -Math.PI * 0.47;
      stateC.heroSit.userData.armL.rotation.x = -0.38;
      stateC.heroSit.userData.armR.rotation.x = -0.38;
      stateC.heroSit.userData.head.rotation.x = 0.08 + Math.sin(t * 3.2) * 0.03;
    }

    // 5. Set D choreography
    for (let i = 0; i < stateD.clouds.length; i++) {
      const cl = stateD.clouds[i];
      cl.position.x = cl.userData.baseX + ((t - 46.2) * cl.userData.speed);
    }

    if (t >= 55.1) {
      const env = ssRange(t, 55.1, 55.4);
      const pulse = 1 + 0.07 * Math.sin(2 * Math.PI * 2.2 * (t - 55.1)) * env;
      stateD.heart.scale.setScalar(pulse);
    } else {
      stateD.heart.scale.setScalar(1);
    }

    if (t < 49.7) {
      // D1: standing between old frame (-1.9) and new frame (0.4), glancing left then right
      stateD.hero.position.set(-0.75, 0, 1.4);
      stateD.hero.rotation.y = Math.PI;
      const u = ssRange(t, 46.4, 49.7);
      stateD.hero.userData.head.rotation.y = lerp(0.42, -0.45, u);
      stateD.hero.userData.armR.rotation.z = 0;
      animateWalk(stateD.hero, 0, 0);
    } else if (t < 54.5) {
      // D2: inviting wave gesture with right arm
      stateD.hero.position.set(0.4, 0, 2.2);
      stateD.hero.rotation.y = 0;
      stateD.hero.userData.head.rotation.y = 0;
      const waveEnv = Math.min(ssRange(t, 49.7, 50.2), 1 - ssRange(t, 54.0, 54.5));
      stateD.hero.userData.armR.rotation.z = (2.35 + Math.sin((t - 49.7) * 5.2) * 0.32) * waveEnv;
      animateWalk(stateD.hero, 0, 0);
    } else {
      // D3: walking upright through new 2.45m frame toward camera (z 2.2 -> 1.15)
      const u = clamp((t - 54.5) / (TOTAL - 54.5), 0, 1);
      stateD.hero.position.set(0.4, 0, lerp(2.2, 0.55, u));
      stateD.hero.rotation.y = 0;
      stateD.hero.userData.head.rotation.y = 0;
      stateD.hero.userData.armR.rotation.z = 0;
      animateWalk(stateD.hero, (t - 54.5) * 5.8, 0.42);

      // Guest clapping symmetrically during D3
      const clap = Math.abs(Math.sin((t - 54.5) * 9.5)) * 0.24;
      stateD.guest.userData.armL.rotation.x = -0.85;
      stateD.guest.userData.armR.rotation.x = -0.85;
      stateD.guest.userData.armL.rotation.z = -0.35 + clap;
      stateD.guest.userData.armR.rotation.z = 0.35 - clap;
    }

    // 6. Active hero expression
    const activeHero =
      t < SEG.B
        ? stateA.hero
        : t < SEG.C
        ? stateB.heroB
        : t < SEG.D
        ? showLie
          ? stateC.heroLie
          : showSit
          ? stateC.heroSit
          : stateC.heroWalk
        : stateD.hero;
    applyHeroExpression(activeHero, t);

    // 7. Camera keyframe engine
    const cam = typeof window !== 'undefined' && window.__app && window.__app.camera;
    if (cam) {
      let seg = CAM_SEGS[CAM_SEGS.length - 1];
      for (let i = 0; i < CAM_SEGS.length; i++) {
        if (t >= CAM_SEGS[i].t0 && t <= CAM_SEGS[i].t1) {
          seg = CAM_SEGS[i];
          break;
        }
      }
      const rawU = clamp((t - seg.t0) / Math.max(1e-6, seg.t1 - seg.t0), 0, 1);
      const u = seg.ease === 'lin' ? rawU : ss(rawU);

      let px = lerp(seg.p0[0], seg.p1[0], u);
      let py = lerp(seg.p0[1], seg.p1[1], u);
      let pz = lerp(seg.p0[2], seg.p1[2], u);

      let gx = lerp(seg.g0[0], seg.g1[0], u);
      let gy = lerp(seg.g0[1], seg.g1[1], u);
      let gz = lerp(seg.g0[2], seg.g1[2], u);

      // T3 parabolic arc over 2.45m high-jump crossbar
      if (seg.jumpArc) {
        py += Math.sin(u * Math.PI) * 1.95;
      }

      // T2 whip-pan rapid 100-deg yaw sweep during middle 0.7s
      if (seg.whipYaw) {
        const yawSweep = Math.sin(u * Math.PI) * THREE.MathUtils.degToRad(100);
        const dx = gx - px;
        const dz = gz - pz;
        gx = px + dx * Math.cos(yawSweep) - dz * Math.sin(yawSweep);
        gz = pz + dx * Math.sin(yawSweep) + dz * Math.cos(yawSweep);
      }

      let fov = lerp(seg.fov0, seg.fov1, u);
      if (seg.fovPulse) {
        fov += seg.fovPulse * Math.sin(Math.PI * u);
      }

      cam.position.set(px, py, pz);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
      cam.lookAt(gx, gy, gz);
    }
  }

  function recordFrame(tt) {
    applyFrame(tt + TOFF);
  }

  function update(now) {
    applyFrame((now % TOTAL) + TOFF);
  }

  if (typeof window !== 'undefined') {
    window.__physicsReport = phys.REPORT;
  }

  return { group, recordFrame, update };
}
