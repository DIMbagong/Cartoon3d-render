import * as THREE from 'three';
import { Kit, place, lathe, canvasTex, rng } from './kit.js';

export function buildScene() {
  const TOTAL = 59.75;
  const FPS = 30;
  const N_FRAMES = Math.ceil(TOTAL * FPS); // 1793
  const TOFF = (() => {
    const p = new URLSearchParams(window.location.search);
    const v = parseFloat(p.get('toff'));
    return Number.isFinite(v) ? v : 0;
  })();

  const rand = rng(20261210);
  const root = new THREE.Group();

  // Set X offsets
  const SET_X = { A: 0, B: 120, C: 240, D: 360 };
  const gA = new THREE.Group(); gA.position.x = SET_X.A;
  const gB = new THREE.Group(); gB.position.x = SET_X.B;
  const gC = new THREE.Group(); gC.position.x = SET_X.C;
  const gD = new THREE.Group(); gD.position.x = SET_X.D;
  root.add(gA, gB, gC, gD);

  // Global ground plane (500x60 m) covering entire world including inter-set transitions
  const groundTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7e9468';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      const gSize = 2 + rand() * 5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(98, 120, 78, 0.35)' : 'rgba(155, 172, 125, 0.3)';
      ctx.fillRect(gx, gy, gSize, gSize);
    }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(60, 8);
  const globalGround = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 60),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
  );
  globalGround.rotation.x = -Math.PI / 2;
  globalGround.position.set(180, -0.02, 0);
  globalGround.receiveShadow = true;
  root.add(globalGround);

  // Shared refs across parts
  const refs = window.__refs = {
    SET_X, gA, gB, gC, gD,
    TOTAL, FPS, N_FRAMES,
    hero: null,
    // Set A
    giantHeartA: null,
    heartRingA: null,
    odometerDrums: [],
    curtainsA: [],
    dustMotesA: [],
    // Set B
    whaleOrb: null,
    mouseWheel: null,
    mouseBody: null,
    hummingWings: [],
    hummingOrb: null,
    ekgCanvas: null,
    ekgCtx: null,
    ekgTex: null,
    coffeeRings: [],
    gaugeLiquid: null,
    compHeartB: null,
    // Placeholders for Set C & D (populated in Part 2)
    heroHeartC: null,
    statueHeartC: null,
    statueHeartD: null
  };

  // =========================================================================
  // PRECOMPUTED PHYSICS (dt = 1/240, semi-implicit Euler, 30 fps arrays)
  // =========================================================================
  const DT = 1 / 240;
  const STEPS_PER_FRAME = Math.round((1 / FPS) / DT); // 8
  const TURBO_HZ = 140 / 60; // 2.333333... Hz
  const NORMAL_HZ = 70 / 60; // 1.166666... Hz

  const beatTurboWave = new Float32Array(N_FRAMES);
  const beatTurboPhase = new Float32Array(N_FRAMES);
  const beatNormalWave = new Float32Array(N_FRAMES);
  const beatNormalPhase = new Float32Array(N_FRAMES);
  const wheelAngleArr = new Float32Array(N_FRAMES);
  const ripplePhaseArr = new Float32Array(N_FRAMES);

  function pulseWave(phase) {
    const p = phase - Math.floor(phase);
    if (p < 0.15) {
      return p / 0.15;
    }
    return Math.exp(-5.2 * (p - 0.15));
  }

  let phTurbo = 0;
  let phNormal = 0;
  let wheelOmega = 0;
  let wheelTheta = 0;
  let phRipple = 0;
  let wheelOmega249 = 0;
  let tSim = 0;

  for (let f = 0; f < N_FRAMES; f++) {
    for (let s = 0; s < STEPS_PER_FRAME; s++) {
      // P1: Oscillators
      phTurbo += TURBO_HZ * DT;
      phNormal += NORMAL_HZ * DT;

      // P2: Mouse wheel (starts at t=17.0 with omega0 = 14 rad/s, friction 0.25/s)
      if (tSim >= 17.0 && tSim - DT < 17.0) {
        wheelOmega = 14.0;
      }
      if (tSim >= 17.0) {
        wheelOmega += (-0.25 * wheelOmega) * DT;
        wheelTheta += wheelOmega * DT;
      }
      if (Math.abs(tSim - 24.9) < DT * 0.6) {
        wheelOmega249 = wheelOmega;
      }

      // P3: Coffee ripple phase starts at t=25.4 at turbo frequency
      if (tSim >= 25.4) {
        phRipple += TURBO_HZ * DT;
      }

      tSim += DT;
    }

    beatTurboPhase[f] = phTurbo;
    beatTurboWave[f] = pulseWave(phTurbo);
    beatNormalPhase[f] = phNormal;
    beatNormalWave[f] = pulseWave(phNormal);
    wheelAngleArr[f] = wheelTheta;
    ripplePhaseArr[f] = phRipple;
  }

  const totalSimTime = N_FRAMES * STEPS_PER_FRAME * DT;
  const measuredTurboHz = phTurbo / totalSimTime;
  const measuredNormalHz = phNormal / totalSimTime;
  const rippleDuration = Math.max(0.001, totalSimTime - 25.4);
  const measuredRippleHz = phRipple / rippleDuration;

  window.__physicsReport = {
    beat: {
      turboHz: Number(measuredTurboHz.toFixed(3)),
      normalHz: Number(measuredNormalHz.toFixed(3)),
      turboBeats60: Math.round(measuredTurboHz * 60)
    },
    wheel: {
      omega0: 14.0,
      omegaAkhir: Number(wheelOmega249.toFixed(3)),
      putaranTotal: Number((wheelTheta / (Math.PI * 2)).toFixed(3))
    },
    coffee: {
      rippleHz: Number(measuredRippleHz.toFixed(3))
    }
  };

  refs.physics = {
    beatTurboWave,
    beatTurboPhase,
    beatNormalWave,
    beatNormalPhase,
    wheelAngleArr,
    ripplePhaseArr
  };

  // =========================================================================
  // HELPERS: FIGURE, HERO EXPRESSIONS, HEART
  // =========================================================================
  function makeFigure(skinHex, shirtHex, pantsHex, H = 1.7) {
    const g = new THREE.Group();
    const matSkin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });
    const matShirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
    const matPants = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.78 });
    const matShoe = new THREE.MeshStandardMaterial({ color: 0x262629, roughness: 0.8 });

    // Legs (cylinder length 0.48H)
    const legLen = 0.48 * H;
    const legRad = 0.046 * H;
    const legGeo = new THREE.CylinderGeometry(legRad, legRad * 0.85, legLen, 14);
    legGeo.translate(0, -legLen / 2, 0);

    const legL = new THREE.Group();
    legL.position.set(-0.068 * H, legLen, 0);
    const meshLegL = new THREE.Mesh(legGeo, matPants);
    meshLegL.castShadow = true;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.085 * H, 0.045 * H, 0.145 * H), matShoe);
    shoeL.position.set(0, -legLen + 0.022 * H, 0.028 * H);
    legL.add(meshLegL, shoeL);

    const legR = new THREE.Group();
    legR.position.set(0.068 * H, legLen, 0);
    const meshLegR = new THREE.Mesh(legGeo, matPants);
    meshLegR.castShadow = true;
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.085 * H, 0.045 * H, 0.145 * H), matShoe);
    shoeR.position.set(0, -legLen + 0.022 * H, 0.028 * H);
    legR.add(meshLegR, shoeR);

    // Torso (capsule from 0.44H to 0.82H -> height 0.38H, center y=0.63H)
    const torsoH = 0.38 * H;
    const torsoR = 0.105 * H;
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(torsoR, Math.max(0.01, torsoH - 2 * torsoR), 10, 18),
      matShirt
    );
    torso.scale.set(1.12, 1.0, 0.72);
    torso.position.y = 0.63 * H;
    torso.castShadow = true;

    // Neck
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034 * H, 0.04 * H, 0.06 * H, 12),
      matSkin
    );
    neck.position.y = 0.835 * H;

    // Head (sphere r=0.064H at center y=0.90H)
    const head = new THREE.Group();
    head.position.set(0, 0.90 * H, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.064 * H, 20, 18), matSkin);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Arms (cylinders pivoted at shoulder y=0.79H)
    const armLen = 0.33 * H;
    const armRad = 0.032 * H;
    const armGeo = new THREE.CylinderGeometry(armRad, armRad * 0.84, armLen, 12);
    armGeo.translate(0, -armLen / 2, 0);

    const armL = new THREE.Group();
    armL.position.set(-0.145 * H, 0.79 * H, 0);
    const meshArmL = new THREE.Mesh(armGeo, matShirt);
    meshArmL.castShadow = true;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.031 * H, 10, 10), matSkin);
    handL.position.y = -armLen;
    armL.add(meshArmL, handL);

    const armR = new THREE.Group();
    armR.position.set(0.145 * H, 0.79 * H, 0);
    const meshArmR = new THREE.Mesh(armGeo, matShirt);
    meshArmR.castShadow = true;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.031 * H, 10, 10), matSkin);
    handR.position.y = -armLen;
    armR.add(meshArmR, handR);

    g.add(legL, legR, torso, neck, head, armL, armR);
    g.userData = { head, armL, armR, legL, legR, H };
    return g;
  }

  function makeHero() {
    const H = 1.72;
    const hero = makeFigure(0xe8b08a, 0xb03a2e, 0x2b3245, H);
    const head = hero.userData.head;

    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const matIris = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.3 });
    const matPupil = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.2 });
    const matBrow = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.75 });
    const matLid = new THREE.MeshStandardMaterial({ color: 0xe8b08a, roughness: 0.65, side: THREE.DoubleSide });

    function buildEye(side) {
      // side: -1 for left (viewer's left, -x), +1 for right (+x)
      const eyeGrp = new THREE.Group();
      eyeGrp.position.set(side * 0.047, 0.004, 0.090);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 14), matWhite);
      eyeGrp.add(sclera);

      const iris = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), matIris);
      iris.position.z = 0.0256;
      eyeGrp.add(iris);

      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.007, 14), matPupil);
      pupil.position.z = 0.0261;
      eyeGrp.add(pupil);

      const hi = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 10), matWhite);
      hi.position.set(0.004, 0.004, 0.0265);
      eyeGrp.add(hi);

      // Eyelid hemisphere/cap pivoted at top edge of eye
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.026, 0.004);
      const lidGeo = new THREE.SphereGeometry(0.028, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const lidMesh = new THREE.Mesh(lidGeo, matLid);
      lidMesh.position.set(0, -0.026, 0);
      lidPivot.add(lidMesh);
      eyeGrp.add(lidPivot);

      head.add(eyeGrp);
      return { eyeGrp, lidPivot };
    }

    const leftEye = buildEye(-1);
    const rightEye = buildEye(1);

    // Eyebrows pivoted at inner end
    function buildBrow(side) {
      const browPivot = new THREE.Group();
      // Inner end near x = side * 0.015
      browPivot.position.set(side * 0.015, 0.042, 0.098);
      const browMesh = new THREE.Mesh(new THREE.BoxGeometry(0.069, 0.013, 0.010), matBrow);
      browMesh.position.set(side * (0.069 * 0.5), 0, 0);
      browPivot.add(browMesh);
      head.add(browPivot);
      return browPivot;
    }

    const browL = buildBrow(-1);
    const browR = buildBrow(1);

    Object.assign(hero.userData, {
      eyeL: leftEye.eyeGrp,
      eyeR: rightEye.eyeGrp,
      browL,
      browR,
      lidL: leftEye.lidPivot,
      lidR: rightEye.lidPivot,
      exprState: { browY: 0, browRot: 0, lidCover: 0.12, eyeScale: 1.0 }
    });

    setExpression(hero, 'normal', 1.0);
    return hero;
  }

  const EXPR_TARGETS = {
    normal: { browY: 0.0, browRot: 0.0, lidCover: 0.12, eyeScale: 1.0 },
    kaget: { browY: 0.014, browRot: 0.24, lidCover: 0.0, eyeScale: 1.3 },
    berusaha: { browY: -0.008, browRot: -0.26, lidCover: 0.45, eyeScale: 0.9 },
    kagum: { browY: 0.009, browRot: 0.12, lidCover: 0.05, eyeScale: 1.18 },
    lega: { browY: 0.009, browRot: 0.05, lidCover: 0.15, eyeScale: 1.0 }
  };

  function setExpression(hero, name, k = 1.0) {
    const tgt = EXPR_TARGETS[name] || EXPR_TARGETS.normal;
    const base = EXPR_TARGETS.normal;
    const st = hero.userData.exprState;
    const alpha = Math.max(0, Math.min(1, k));

    st.browY = base.browY + (tgt.browY - base.browY) * alpha;
    st.browRot = base.browRot + (tgt.browRot - base.browRot) * alpha;
    st.lidCover = base.lidCover + (tgt.lidCover - base.lidCover) * alpha;
    st.eyeScale = base.eyeScale + (tgt.eyeScale - base.eyeScale) * alpha;

    const { browL, browR, lidL, lidR, eyeL, eyeR } = hero.userData;
    browL.position.y = 0.042 + st.browY;
    browR.position.y = 0.042 + st.browY;
    // Positive browRot tilts outer end upward (left brow -z rot, right brow +z rot)
    browL.rotation.z = -st.browRot;
    browR.rotation.z = st.browRot;

    const lidAngle = (st.lidCover - 0.5) * 1.15;
    lidL.rotation.x = lidAngle;
    lidR.rotation.x = lidAngle;

    eyeL.scale.setScalar(st.eyeScale);
    eyeR.scale.setScalar(st.eyeScale);
  }

  refs.makeFigure = makeFigure;
  refs.makeHero = makeHero;
  refs.setExpression = setExpression;
  refs.EXPR_TARGETS = EXPR_TARGETS;

  function makeHeart(sk = 1.0) {
    const grp = new THREE.Group();
    const matHeart = new THREE.MeshStandardMaterial({
      color: 0xc22f3d,
      roughness: 0.32,
      metalness: 0.08
    });
    const matVessel = new THREE.MeshStandardMaterial({
      color: 0x99202c,
      roughness: 0.4
    });

    // Parametric 3D heart surface via deformed sphere
    const geo = new THREE.SphereGeometry(0.5, 36, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Normalize y in [-0.5, 0.5] -> u in [-1, 1]
      const u = y * 2;
      if (u >= 0) {
        // Two upper lobes + central cleft
        const lobe = Math.sin(Math.min(1, Math.abs(x) * 2.4) * Math.PI * 0.5);
        y += 0.16 * lobe * (1 - u * 0.35) - 0.14 * Math.exp(-x * x * 42) * u;
        x *= 1.15;
      } else {
        // Taper sharply toward bottom apex
        const taper = Math.pow(Math.max(0, 1 + u), 0.72);
        x *= taper * 1.08;
        z *= taper * 0.92;
        y -= 0.12 * (-u);
      }
      z *= 0.78;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();

    const body = new THREE.Mesh(geo, matHeart);
    body.castShadow = true;
    grp.add(body);

    // Subtle anatomical aorta/vena cava stubs on top
    const vessel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.22, 12), matVessel);
    vessel1.position.set(-0.07, 0.46, 0.02);
    vessel1.rotation.z = 0.18;
    const vessel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.18, 12), matVessel);
    vessel2.position.set(0.09, 0.44, -0.02);
    vessel2.rotation.z = -0.22;
    grp.add(vessel1, vessel2);

    grp.scale.setScalar(sk);
    grp.userData = { baseScale: sk };
    return grp;
  }
  refs.makeHeart = makeHeart;

  // Instantiate main Hero (repositioned across sets in applyFrame)
  const hero = makeHero();
  root.add(hero);
  refs.hero = hero;

  // =========================================================================
  // SET A — KAMAR PAGI (x = 0, window 0 - 15.79s)
  // =========================================================================
  (function buildSetA() {
    // 1. Wood plank floor texture
    const woodTex = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#c89b6e';
      ctx.fillRect(0, 0, w, h);
      const planks = 8;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#c39364' : '#cfa376';
        ctx.fillRect(i * pw, 0, pw - 2, h);
        ctx.fillStyle = '#8b633c';
        ctx.fillRect(i * pw + pw - 2, 0, 2, h);
        for (let g = 0; g < 18; g++) {
          ctx.fillStyle = 'rgba(120, 80, 42, 0.14)';
          ctx.fillRect(i * pw + rand() * (pw - 6), rand() * h, 2, 40 + rand() * 80);
        }
      }
    });
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.repeat.set(4, 4);

    const floorA = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 8),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 })
    );
    floorA.rotation.x = -Math.PI / 2;
    floorA.receiveShadow = true;
    gA.add(floorA);

    const wallMatA = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.88 });
    const trimMatA = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.65 });

    // Ceiling
    const ceilA = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbf6ec, roughness: 0.9 })
    );
    ceilA.rotation.x = Math.PI / 2;
    ceilA.position.y = 3.0;
    gA.add(ceilA);

    // Back wall z = -3.2 with doorway opening at x=0 (width 0.95, height 2.1)
    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.525, 3.0, 0.18), wallMatA);
    backWallLeft.position.set(-2.7375, 1.5, -3.2);
    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(4.525, 3.0, 0.18), wallMatA);
    backWallRight.position.set(2.7375, 1.5, -3.2);
    const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.18), wallMatA);
    backWallTop.position.set(0, 2.55, -3.2);
    gA.add(backWallLeft, backWallRight, backWallTop);

    // Door frame (0.95 x 2.1 m) at (0, 0, -3.2) for T1 fly-through
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.14, 0.24), trimMatA);
    frameL.position.set(-0.515, 1.07, -3.2);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.14, 0.24), trimMatA);
    frameR.position.set(0.515, 1.07, -3.2);
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(1.11, 0.08, 0.24), trimMatA);
    frameT.position.set(0, 2.14, -3.2);
    gA.add(frameL, frameR, frameT);

    // Right wall x = 5
    const rightWallA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 8.0), wallMatA);
    rightWallA.position.set(5.0, 1.5, 0);
    gA.add(rightWallA);

    // Left wall x = -5 with large window opening (z in [-1.6, 1.6], y in [0.85, 2.45])
    const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 2.4), wallMatA);
    leftWallBack.position.set(-5.0, 1.5, -2.8);
    const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 2.4), wallMatA);
    leftWallFront.position.set(-5.0, 1.5, 2.8);
    const leftWallLow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 3.2), wallMatA);
    leftWallLow.position.set(-5.0, 0.425, 0);
    const leftWallHigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 3.2), wallMatA);
    leftWallHigh.position.set(-5.0, 2.725, 0);
    gA.add(leftWallBack, leftWallFront, leftWallLow, leftWallHigh);

    // Window mullions & morning garden backdrop outside x = -5.8
    const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), trimMatA);
    winMullionV.position.set(-5.0, 1.65, 0);
    const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.2), trimMatA);
    winMullionH.position.set(-5.0, 1.65, 0);
    gA.add(winMullionV, winMullionH);

    const gardenTex = canvasTex(512, 256, (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#a8d8f0');
      sky.addColorStop(0.65, '#ffe7ba');
      sky.addColorStop(1, '#93b874');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Warm sun glow
      ctx.fillStyle = 'rgba(255, 245, 195, 0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.35, h * 0.32, 34, 0, Math.PI * 2);
      ctx.fill();
      // Rolling hills & trees (pure painting, no text)
      ctx.fillStyle = '#6f9c54';
      ctx.beginPath();
      ctx.ellipse(w * 0.25, h * 0.85, 170, 55, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.75, h * 0.88, 190, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let t = 0; t < 7; t++) {
        const tx = 45 + t * 72;
        const ty = h * 0.62 + (t % 2) * 14;
        ctx.fillStyle = '#4e7a39';
        ctx.beginPath();
        ctx.arc(tx, ty, 24 + (t % 3) * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const gardenBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 3.6),
      new THREE.MeshBasicMaterial({ map: gardenTex })
    );
    gardenBackdrop.rotation.y = Math.PI / 2;
    gardenBackdrop.position.set(-6.2, 1.7, 0);
    gA.add(gardenBackdrop);

    // 2. Bed at (0, 0, 0.6) facing +z
    const bedGrp = new THREE.Group();
    bedGrp.position.set(0, 0, 0.6);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 2.15), trimMatA);
    bedFrame.position.y = 0.14;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.05, 0.12), trimMatA);
    headboard.position.set(0, 0.525, -1.04);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.22, 2.04),
      new THREE.MeshStandardMaterial({ color: 0xfaf6ef, roughness: 0.85 })
    );
    mattress.position.y = 0.36;
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.25, 1.32),
      new THREE.MeshStandardMaterial({ color: 0xd96b38, roughness: 0.82 })
    );
    blanket.position.set(0, 0.37, 0.36);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.14, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.8 })
    );
    pillow.position.set(0, 0.52, -0.72);
    bedGrp.add(bedFrame, headboard, mattress, blanket, pillow);
    gA.add(bedGrp);

    // 3. Nightstand + glowing lamp at (-1.15, 0, -0.1)
    const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.54, 0.48), trimMatA);
    nightstand.position.set(-1.15, 0.27, -0.1);
    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.10, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9a760, metalness: 0.4, roughness: 0.4 })
    );
    lampBase.position.set(-1.15, 0.63, -0.1);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.18, 0.22, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xffe4b5,
        emissive: 0xffb347,
        emissiveIntensity: 0.65,
        side: THREE.DoubleSide
      })
    );
    lampShade.position.set(-1.15, 0.79, -0.1);
    gA.add(nightstand, lampBase, lampShade);

    // 4. Alarm clock on nightstand
    const clockBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.045, 18),
      new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.4 })
    );
    clockBody.rotation.x = Math.PI / 2;
    clockBody.position.set(-1.04, 0.615, 0.06);
    gA.add(clockBody);

    // 5. Mechanical Odometer Drum Box at right wall (x=3.4, y=1.9, z=-1.2)
    const odoGrp = new THREE.Group();
    odoGrp.position.set(3.4, 1.9, -1.2);
    odoGrp.rotation.y = -Math.PI / 2;
    const odoHousing = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.52, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.5, metalness: 0.35 })
    );
    odoGrp.add(odoHousing);

    const digitTex = canvasTex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f6efe2';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1f1d1b';
      ctx.font = 'bold 64px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const step = w / 10;
      for (let d = 0; d < 10; d++) {
        ctx.fillText(String(d), d * step + step * 0.5, h * 0.52);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(d * step, 0, 2, h);
        ctx.fillStyle = '#1f1d1b';
      }
    });
    digitTex.wrapS = THREE.RepeatWrapping;

    for (let d = 0; d < 3; d++) {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.26, 24),
        new THREE.MeshStandardMaterial({ map: digitTex, roughness: 0.45 })
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.set(-0.32 + d * 0.32, 0, 0.06);
      odoGrp.add(drum);
      refs.odometerDrums.push(drum);
    }
    gA.add(odoGrp);

    // 6. Wardrobe at (-3.4, 0, -2.5)
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.05, 0.62), trimMatA);
    wardrobe.position.set(-3.4, 1.025, -2.5);
    gA.add(wardrobe);

    // 7. Round rug under bed/hero
    const rugA = new THREE.Mesh(
      new THREE.CircleGeometry(1.65, 32),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.92 })
    );
    rugA.rotation.x = -Math.PI / 2;
    rugA.position.set(0.3, 0.008, 0.9);
    gA.add(rugA);

    // 8. Chair at (2.8, 0, 0.9)
    const chairGrp = new THREE.Group();
    chairGrp.position.set(2.8, 0, 0.9);
    chairGrp.rotation.y = -0.5;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), trimMatA);
    seat.position.y = 0.45;
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.06), trimMatA);
    chairBack.position.set(0, 0.70, -0.20);
    chairGrp.add(seat, chairBack);
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.45, 8), trimMatA);
        leg.position.set(lx, 0.225, lz);
        chairGrp.add(leg);
      }
    }
    gA.add(chairGrp);

    // 9. Potted plant at (-3.8, 0, 2.1)
    const potA = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0xb85d3b, roughness: 0.75 })
    );
    potA.position.set(-3.8, 0.17, 2.1);
    const foliageA = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.36, 1),
      new THREE.MeshStandardMaterial({ color: 0x4f7d42, roughness: 0.8 })
    );
    foliageA.position.set(-3.8, 0.56, 2.1);
    gA.add(potA, foliageA);

    // 10. Wavy curtains flanking left window
    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0xf7e3c6,
      roughness: 0.85,
      side: THREE.DoubleSide
    });
    for (const cz of [-1.45, 1.45]) {
      const cGeo = new THREE.PlaneGeometry(0.75, 1.95, 10, 8);
      const pos = cGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        pos.setZ(i, Math.sin(px * 16) * 0.045);
      }
      cGeo.computeVertexNormals();
      const curtain = new THREE.Mesh(cGeo, curtainMat);
      curtain.rotation.y = Math.PI / 2;
      curtain.position.set(-4.84, 1.68, cz);
      gA.add(curtain);
      refs.curtainsA.push(curtain);
    }

    // 11. Plain abstract poster on back wall (-1.75, 1.75, -3.09)
    const posterA = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.92, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xe29578, roughness: 0.7 })
    );
    posterA.position.set(-1.75, 1.75, -3.09);
    gA.add(posterA);

    // 12. Pair of slippers beside bed (-0.45, 0, 1.45)
    for (let s = 0; s < 2; s++) {
      const slip = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.05, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x5c6b73, roughness: 0.85 })
      );
      slip.position.set(-0.52 + s * 0.16, 0.025, 1.45);
      gA.add(slip);
    }

    // 13. Stack of books on floor at (1.15, 0, -0.25)
    const bookColors = [0x8d493a, 0x4b6e58, 0xd4a373];
    for (let b = 0; b < 3; b++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.32 - b * 0.02, 0.06, 0.24),
        new THREE.MeshStandardMaterial({ color: bookColors[b], roughness: 0.75 })
      );
      bk.position.set(1.15, 0.03 + b * 0.06, -0.25);
      bk.rotation.y = b * 0.22;
      gA.add(bk);
    }

    // 14. Round wall mirror at (1.75, 1.75, -3.09)
    const mirrorFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24),
      trimMatA
    );
    mirrorFrame.rotation.x = Math.PI / 2;
    mirrorFrame.position.set(1.75, 1.75, -3.09);
    const mirrorGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.37, 24),
      new THREE.MeshStandardMaterial({ color: 0xdcebf2, metalness: 0.65, roughness: 0.15 })
    );
    mirrorGlass.position.set(1.75, 1.75, -3.065);
    gA.add(mirrorFrame, mirrorGlass);

    // Giant floating heart at (1.35, 1.35, 0.9) (~0.95 m tall) + glowing base ring
    const giantHeartA = makeHeart(0.62);
    giantHeartA.position.set(0.55, 1.45, 1.55);
    gA.add(giantHeartA);
    refs.giantHeartA = giantHeartA;

    const heartRingA = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.50, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff6b7a,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      })
    );
    heartRingA.rotation.x = -Math.PI / 2;
    heartRingA.position.set(0.55, 0.02, 1.55);
    gA.add(heartRingA);
    refs.heartRingA = heartRingA;

    // Floating morning dust motes in window sunbeam
    const moteGeo = new THREE.SphereGeometry(0.012, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.7 });
    for (let m = 0; m < 26; m++) {
      const mote = new THREE.Mesh(moteGeo, moteMat);
      const bx = -4.2 + rand() * 4.5;
      const by = 0.7 + rand() * 1.9;
      const bz = -1.4 + rand() * 2.8;
      mote.position.set(bx, by, bz);
      mote.userData = { bx, by, bz, phase: rand() * Math.PI * 2, speed: 0.6 + rand() * 0.8 };
      gA.add(mote);
      refs.dustMotesA.push(mote);
    }

    // Morning sunlight entering from left window (-x -> +x)
    const sunLightA = new THREE.DirectionalLight(0xffe9c2, 1.85);
    sunLightA.position.set(-7.5, 4.2, 0.8);
    sunLightA.target.position.set(0.5, 0.6, 0.4);
    sunLightA.castShadow = true;
    gA.add(sunLightA, sunLightA.target);

    const fillLightA = new THREE.HemisphereLight(0xfff5e4, 0xc99c72, 0.85);
    gA.add(fillLightA);
  })();

  // =========================================================================
  // SET B — LAB JANTUNG (x = 120, window 15.79 - 36.99s)
  // =========================================================================
  (function buildSetB() {
    // Cool blue-white laboratory palette
    const tileTex = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#b7cbdd';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8fa9c0';
      ctx.lineWidth = 3;
      const step = w / 4;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(w, i * step); ctx.stroke();
      }
    });
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(6, 5);

    const floorB = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 9),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.45, metalness: 0.08 })
    );
    floorB.rotation.x = -Math.PI / 2;
    floorB.receiveShadow = true;
    gB.add(floorB);

    const wallMatB = new THREE.MeshStandardMaterial({ color: 0xc3d5e6, roughness: 0.72 });
    const panelAccentB = new THREE.MeshStandardMaterial({ color: 0x9bb7cf, roughness: 0.6 });
    const metalMatB = new THREE.MeshStandardMaterial({ color: 0x7c8f9e, metalness: 0.55, roughness: 0.35 });

    // Back wall z = -4.5, Left wall x = -6, Right wall x = 6 (with large window), +z open
    const backWallB = new THREE.Mesh(new THREE.BoxGeometry(12, 3.6, 0.2), wallMatB);
    backWallB.position.set(0, 1.8, -4.5);
    const leftWallB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 9), wallMatB);
    leftWallB.position.set(-6.0, 1.8, 0);
    const ceilB = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 9),
      new THREE.MeshStandardMaterial({ color: 0xf2f7fb, roughness: 0.85 })
    );
    ceilB.rotation.x = Math.PI / 2;
    ceilB.position.y = 3.6;
    gB.add(backWallB, leftWallB, ceilB);

    // Right wall x = 6 with large field window (z in [-2.6, 0.8], y in [1.0, 2.8])
    const rWallBackB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 1.9), wallMatB);
    rWallBackB.position.set(6.0, 1.8, -3.55);
    const rWallFrontB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 3.7), wallMatB);
    rWallFrontB.position.set(6.0, 1.8, 2.65);
    const rWallLowB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 3.4), wallMatB);
    rWallLowB.position.set(6.0, 0.5, -0.9);
    const rWallHighB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 3.4), wallMatB);
    rWallHighB.position.set(6.0, 3.2, -0.9);
    gB.add(rWallBackB, rWallFrontB, rWallLowB, rWallHighB);

    // Field painting backdrop outside right window
    const fieldTexB = canvasTex(512, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#8cc8f2');
      grad.addColorStop(0.62, '#d8eefc');
      grad.addColorStop(0.63, '#6ea356');
      grad.addColorStop(1, '#4e7d3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5a8f45';
      ctx.beginPath();
      ctx.ellipse(w * 0.4, h * 0.64, 210, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    const fieldBackdropB = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 3.8),
      new THREE.MeshBasicMaterial({ map: fieldTexB })
    );
    fieldBackdropB.rotation.y = -Math.PI / 2;
    fieldBackdropB.position.set(7.2, 1.9, -0.9);
    gB.add(fieldBackdropB);

    // 1. ANIMAL DIORAMA on long table at z = -1.6
    const dioramaTable = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.85, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x7d99b5, roughness: 0.45 })
    );
    dioramaTable.position.set(0.8, 0.425, -1.6);
    gB.add(dioramaTable);

    // (a) Giant Whale silhouette backdrop (7 m long) + slow pulse orb
    const whaleTex = canvasTex(1024, 384, (ctx, w, h) => {
      ctx.fillStyle = '#cfe3f5';
      ctx.fillRect(0, 0, w, h);
      // Deep blue whale silhouette (pure illustration, no text)
      ctx.fillStyle = '#1d436b';
      ctx.beginPath();
      ctx.moveTo(w * 0.10, h * 0.55);
      ctx.bezierCurveTo(w * 0.22, h * 0.22, w * 0.58, h * 0.24, w * 0.80, h * 0.48);
      ctx.lineTo(w * 0.93, h * 0.34);
      ctx.lineTo(w * 0.89, h * 0.53);
      ctx.lineTo(w * 0.94, h * 0.70);
      ctx.lineTo(w * 0.80, h * 0.58);
      ctx.bezierCurveTo(w * 0.56, h * 0.78, w * 0.22, h * 0.76, w * 0.10, h * 0.55);
      ctx.closePath();
      ctx.fill();
      // Belly grooves
      ctx.strokeStyle = '#366596';
      ctx.lineWidth = 4;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * (0.58 + g * 0.025));
        ctx.quadraticCurveTo(w * 0.36, h * (0.67 + g * 0.02), w * 0.52, h * (0.61 + g * 0.018));
        ctx.stroke();
      }
    });
    const whalePanel = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 2.3),
      new THREE.MeshStandardMaterial({ map: whaleTex, roughness: 0.65 })
    );
    whalePanel.position.set(-0.2, 1.95, -4.36);
    gB.add(whalePanel);

    const whaleOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 20),
      new THREE.MeshStandardMaterial({
        color: 0xc22f3d,
        emissive: 0x8a1924,
        emissiveIntensity: 0.45,
        roughness: 0.3
      })
    );
    whaleOrb.position.set(-1.3, 1.42, -1.65);
    gB.add(whaleOrb);
    refs.whaleOrb = whaleOrb;

    // (b) Small Mouse on transparent running wheel (r = 0.16 m) at (1.8, 1.0, -1.4)
    const wheelStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.22), metalMatB);
    wheelStand.position.set(1.8, 0.925, -1.4);
    gB.add(wheelStand);

    const mouseWheel = new THREE.Group();
    mouseWheel.position.set(1.8, 1.16, -1.4);
    const rimMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.11, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xd9f0ff,
        transparent: true,
        opacity: 0.45,
        roughness: 0.15,
        side: THREE.DoubleSide
      })
    );
    rimMesh.rotation.x = Math.PI / 2;
    mouseWheel.add(rimMesh);

    const spokeMat = new THREE.MeshStandardMaterial({ color: 0x627d94, roughness: 0.4 });
    for (let sp = 0; sp < 6; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.008, 0.008), spokeMat);
      spoke.rotation.z = (sp * Math.PI) / 6;
      spoke.position.z = -0.052;
      mouseWheel.add(spoke);
    }
    gB.add(mouseWheel);
    refs.mouseWheel = mouseWheel;

    // Mouse figure inside bottom of wheel
    const mouseBody = new THREE.Group();
    mouseBody.position.set(1.8, 1.045, -1.4);
    const mMat = new THREE.MeshStandardMaterial({ color: 0x8e949c, roughness: 0.75 });
    const mTorso = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mMat);
    mTorso.scale.set(1.5, 0.85, 0.9);
    const mEar1 = new THREE.Mesh(new THREE.CircleGeometry(0.015, 10), mMat);
    mEar1.position.set(0.032, 0.024, 0.016);
    const mEar2 = mEar1.clone();
    mEar2.position.z = -0.016;
    const mTail = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.075, 8), mMat);
    mTail.rotation.z = Math.PI / 2.4;
    mTail.position.set(-0.075, 0.01, 0);
    mouseBody.add(mTorso, mEar1, mEar2, mTail);
    gB.add(mouseBody);
    refs.mouseBody = mouseBody;

    // (c) Hovering Hummingbird at (3.1, 1.7, -1.5) + fast pulse orb
    const hummingGrp = new THREE.Group();
    hummingGrp.position.set(3.1, 1.7, -1.5);
    const hbBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e8f63, metalness: 0.55, roughness: 0.25 })
    );
    hbBody.scale.set(1.4, 0.85, 0.85);
    hbBody.rotation.z = 0.45;
    const hbBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.007, 0.075, 8),
      new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.4 })
    );
    hbBeak.rotation.z = -Math.PI / 2 + 0.25;
    hbBeak.position.set(0.075, 0.035, 0);
    hummingGrp.add(hbBody, hbBeak);

    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xcff7ea,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    for (const wz of [-0.03, 0.03]) {
      const wingDisc = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), wingMat);
      wingDisc.scale.set(0.55, 1.25, 1);
      wingDisc.position.set(-0.005, 0.025, wz);
      hummingGrp.add(wingDisc);
      refs.hummingWings.push(wingDisc);
    }
    gB.add(hummingGrp);

    const hummingOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe63946,
        emissive: 0xb01e2b,
        emissiveIntensity: 0.55,
        roughness: 0.25
      })
    );
    hummingOrb.position.set(3.1, 1.25, -1.5);
    gB.add(hummingOrb);
    refs.hummingOrb = hummingOrb;

    // Comparative normal heart on diorama table at (0.35, 1.25, -1.45)
    const compHeartB = makeHeart(0.38);
    compHeartB.position.set(2.45, 1.18, -1.55);
    gB.add(compHeartB);
    refs.compHeartB = compHeartB;

    // 2. LAB BED at (-2.4, 0, -0.6) + EKG Monitor beside it
    const labBed = new THREE.Group();
    labBed.position.set(-4.3, 0, 0.9);
    const lbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 2.05), metalMatB);
    lbFrame.position.y = 0.26;
    const lbPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.90, 0.14, 1.98),
      new THREE.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.65 })
    );
    lbPad.position.y = 0.59;
    const lbPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.11, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })
    );
    lbPillow.position.set(0, 0.71, -0.74);
    labBed.add(lbFrame, lbPad, lbPillow);
    gB.add(labBed);

    // EKG monitor stand at (-3.35, 0, -0.9)
    const ekgStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 1.25, 12), metalMatB);
    ekgStand.position.set(-3.55, 0.625, 0.0);
    const ekgBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.4 })
    );
    ekgBox.position.set(-3.55, 1.38, 0.0);
    ekgBox.rotation.y = -0.9;
    gB.add(ekgStand, ekgBox);

    const ekgCanvas = document.createElement('canvas');
    ekgCanvas.width = 256;
    ekgCanvas.height = 160;
    const ekgCtx = ekgCanvas.getContext('2d');
    const ekgTex = new THREE.CanvasTexture(ekgCanvas);
    const ekgScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.34),
      new THREE.MeshBasicMaterial({ map: ekgTex })
    );
    ekgScreen.position.set(0, 0, 0.072);
    ekgBox.add(ekgScreen);
    refs.ekgCanvas = ekgCanvas;
    refs.ekgCtx = ekgCtx;
    refs.ekgTex = ekgTex;

    // 3. SMALL COFFEE TABLE at (-1.2, 0, -0.1) + cup with ripple discs (P3)
    const coffeeTbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.04, 20),
      new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.4 })
    );
    coffeeTbl.position.set(-1.2, 0.56, -0.1);
    const coffeeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 0.56, 12), metalMatB);
    coffeeLeg.position.set(-1.2, 0.28, -0.1);
    gB.add(coffeeTbl, coffeeLeg);

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.058, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    mug.position.set(-1.2, 0.64, -0.1);
    const coffeeSurface = new THREE.Mesh(
      new THREE.CircleGeometry(0.060, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.2 })
    );
    coffeeSurface.rotation.x = -Math.PI / 2;
    coffeeSurface.position.set(-1.2, 0.692, -0.1);
    gB.add(mug, coffeeSurface);

    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.012, 0.017, 24),
        new THREE.MeshBasicMaterial({
          color: 0x8c5a3c,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(-1.2, 0.694 + r * 0.0005, -0.1);
      gB.add(ring);
      refs.coffeeRings.push(ring);
    }

    // 4. 4-STEP STAIRCASE at (3.0, 0, -0.6) + Vertical Glass Gauge Tube (1.9 m tall)
    const stairGrp = new THREE.Group();
    stairGrp.position.set(3.0, 0, -0.6);
    for (let st = 0; st < 4; st++) {
      const stepH = (st + 1) * 0.22;
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, stepH, 0.36),
        panelAccentB
      );
      stepMesh.position.set(0, stepH * 0.5, -st * 0.36);
      stairGrp.add(stepMesh);
    }
    gB.add(stairGrp);

    // Glass gauge tube beside stairs at (3.85, 0, -1.1)
    const gaugeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 18), metalMatB);
    gaugeBase.position.set(3.85, 0.06, -1.1);
    const gaugeGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 1.9, 20),
      new THREE.MeshStandardMaterial({
        color: 0xe3f4ff,
        transparent: true,
        opacity: 0.32,
        roughness: 0.12
      })
    );
    gaugeGlass.position.set(3.85, 1.07, -1.1);

    const liquidGeo = new THREE.CylinderGeometry(0.078, 0.078, 1.85, 18);
    liquidGeo.translate(0, 0.925, 0);
    const gaugeLiquid = new THREE.Mesh(
      liquidGeo,
      new THREE.MeshStandardMaterial({
        color: 0xd62839,
        emissive: 0x7a121c,
        emissiveIntensity: 0.4,
        roughness: 0.25
      })
    );
    gaugeLiquid.position.set(3.85, 0.12, -1.1);
    gaugeLiquid.scale.y = 0.22;
    refs.gaugeLiquid = gaugeLiquid;

    // Red maximum marker ring near top of tube (pure geometry, no text)
    const maxMarkerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.016, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0x991b27, emissiveIntensity: 0.5 })
    );
    maxMarkerRing.rotation.x = Math.PI / 2;
    maxMarkerRing.position.set(3.85, 1.78, -1.1);
    gB.add(gaugeBase, gaugeGlass, gaugeLiquid, maxMarkerRing);

    // 5. DINING TABLE at (-0.6, 0, -2.6) with oversized food pile
    const foodTbl = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.76, 0.92),
      new THREE.MeshStandardMaterial({ color: 0xedf4fa, roughness: 0.5 })
    );
    foodTbl.position.set(-2.2, 0.38, -2.6);
    gB.add(foodTbl);

    // Mound of rice on large plate
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    plate.position.set(-2.45, 0.775, -2.55);
    const riceMound = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfcfbf7, roughness: 0.85 })
    );
    riceMound.position.set(-2.45, 0.78, -2.55);
    gB.add(plate, riceMound);

    // Whole roasted chicken
    const chicken = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xb8652a, roughness: 0.55 })
    );
    chicken.scale.set(1.45, 0.9, 1.0);
    chicken.position.set(-1.92, 0.86, -2.62);
    gB.add(chicken);

    // Eggs pile + large glass
    for (let e = 0; e < 4; e++) {
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf5e6d3, roughness: 0.6 })
      );
      egg.scale.set(0.85, 1.2, 0.85);
      egg.position.set(-2.15 + (e % 2) * 0.09, 0.81 + Math.floor(e / 2) * 0.06, -2.36);
      gB.add(egg);
    }
    const bigGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.07, 0.26, 16),
      new THREE.MeshStandardMaterial({ color: 0xffe082, transparent: true, opacity: 0.75, roughness: 0.2 })
    );
    bigGlass.position.set(-1.7, 0.89, -2.42);
    gB.add(bigGlass);

    // 6-15. Additional lab interior dressing (total >= 14 items)
    // Second lab bench + microscope at (-4.5, 0, -3.2)
    const bench2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.82, 0.85), panelAccentB);
    bench2.position.set(-4.5, 0.41, -3.2);
    const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.22), metalMatB);
    scopeBase.position.set(-4.3, 0.845, -3.1);
    const scopeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.28, 10), metalMatB);
    scopeArm.position.set(-4.3, 0.98, -3.14);
    scopeArm.rotation.x = 0.28;
    gB.add(bench2, scopeBase, scopeArm);

    // Bottle rack at (-4.8, 0.82, -3.35)
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.16), metalMatB);
    rack.position.set(-4.85, 0.96, -3.35);
    gB.add(rack);

    // 2 Swivel stools at (-1.5, 0, 0.8) and (1.2, 0, 0.9)
    for (const [sx, sz] of [[-1.5, 0.8], [1.2, 0.9]]) {
      const stoolTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.20, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0x3c5a78, roughness: 0.6 })
      );
      stoolTop.position.set(sx, 0.52, sz);
      const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.18, 0.52, 12), metalMatB);
      stoolStem.position.set(sx, 0.26, sz);
      gB.add(stoolTop, stoolStem);
    }

    // Lab desk lamp at (-4.0, 0.82, -3.0)
    const labLamp = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdbeeff, emissiveIntensity: 0.4 })
    );
    labLamp.position.set(-4.0, 1.15, -3.0);
    labLamp.rotation.z = 0.5;
    gB.add(labLamp);

    // Storage cabinet at (-5.4, 0, 1.4)
    const cabinetB = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.95, 1.2), panelAccentB);
    cabinetB.position.set(-5.5, 0.975, -0.9);
    gB.add(cabinetB);

    // Wall clock at (-4.2, 2.75, -4.36)
    const clockB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    clockB.rotation.x = Math.PI / 2;
    clockB.position.set(-4.2, 2.75, -4.36);
    gB.add(clockB);

    // Plain whiteboard at (4.5, 1.85, -4.36)
    const boardB = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 1.05, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.35 })
    );
    boardB.position.set(4.5, 1.85, -4.36);
    gB.add(boardB);

    // Potted lab plant at (5.1, 0, 2.1)
    const potB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.38, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2ebf2, roughness: 0.5 })
    );
    potB.position.set(5.1, 0.19, 2.1);
    const leafB = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38, 1),
      new THREE.MeshStandardMaterial({ color: 0x3d7a5d, roughness: 0.75 })
    );
    leafB.position.set(5.1, 0.62, 2.1);
    gB.add(potB, leafB);

    // Wire basket at (-3.6, 0, 0.4)
    const basketB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.34, 14, 1, true),
      metalMatB
    );
    basketB.position.set(-3.6, 0.17, 0.4);
    gB.add(basketB);

    // 2 Plain geometric wall posters on left wall (-5.88, 1.95, -1.6) & (-5.88, 1.95, -0.3)
    for (let p = 0; p < 2; p++) {
      const pMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.85, 0.62),
        new THREE.MeshStandardMaterial({ color: p === 0 ? 0x6ea4bf : 0xd96b6b, roughness: 0.6 })
      );
      pMesh.position.set(-5.88, 1.95, -1.6 + p * 1.15);
      gB.add(pMesh);
    }

    // Oxygen cylinder at (-5.35, 0, -1.8)
    const oxyTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 1.28, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b7a9e, metalness: 0.45, roughness: 0.35 })
    );
    oxyTank.position.set(-5.35, 0.64, -1.8);
    gB.add(oxyTank);

    // Cool lab lighting
    const dirLightB = new THREE.DirectionalLight(0xeef6ff, 1.55);
    dirLightB.position.set(6.5, 4.8, 2.5);
    dirLightB.target.position.set(0, 0.8, -1.2);
    dirLightB.castShadow = true;
    gB.add(dirLightB, dirLightB.target);

    const hemiLightB = new THREE.HemisphereLight(0xf0f7ff, 0x9fb6c9, 0.95);
    gB.add(hemiLightB);
  })();
  // =========================================================================
  // SET C — TAMAN KOTA SORE (x = 240, window 36.99 - 49.16s)
  // =========================================================================
  Object.assign(refs, {
    parkLampsC: [],
    cloudsC: [],
    bgWalkersC: [],
    fallingLeavesC: [],
    parkLampsD: [],
    cloudsD: [],
    coinsD: []
  });

  (function buildSetC() {
    // Golden afternoon warm grass & curved path
    const grassTexC = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#6e944b';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3600; i++) {
        const gx = rand() * w;
        const gy = rand() * h;
        ctx.fillStyle = rand() > 0.45 ? 'rgba(139, 173, 78, 0.36)' : 'rgba(79, 117, 52, 0.34)';
        ctx.fillRect(gx, gy, 3, 5);
      }
    });
    grassTexC.wrapS = grassTexC.wrapT = THREE.RepeatWrapping;
    grassTexC.repeat.set(8, 8);

    const lawnC = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 22),
      new THREE.MeshStandardMaterial({ map: grassTexC, roughness: 0.88 })
    );
    lawnC.rotation.x = -Math.PI / 2;
    lawnC.receiveShadow = true;
    gC.add(lawnC);

    // Curved park pathway (ribbon mesh along smooth S-curve)
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.015, 6.5),
      new THREE.Vector3(0.28, 0.015, 3.2),
      new THREE.Vector3(-0.18, 0.015, 0.4),
      new THREE.Vector3(0.45, 0.015, -2.0),
      new THREE.Vector3(1.85, 0.015, -5.2)
    ]);
    const pathPoints = pathCurve.getPoints(48);
    const pathVerts = [];
    const pathIndices = [];
    const halfW = 1.05;
    for (let i = 0; i < pathPoints.length; i++) {
      const pt = pathPoints[i];
      const tan = pathCurve.getTangent(i / (pathPoints.length - 1));
      const perpX = -tan.z;
      const perpZ = tan.x;
      pathVerts.push(pt.x - perpX * halfW, pt.y, pt.z - perpZ * halfW);
      pathVerts.push(pt.x + perpX * halfW, pt.y, pt.z + perpZ * halfW);
      if (i < pathPoints.length - 1) {
        const idx = i * 2;
        pathIndices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
      }
    }
    const pathGeo = new THREE.BufferGeometry();
    pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathVerts, 3));
    pathGeo.setIndex(pathIndices);
    pathGeo.computeVertexNormals();
    const pathMeshC = new THREE.Mesh(
      pathGeo,
      new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.85 })
    );
    pathMeshC.receiveShadow = true;
    gC.add(pathMeshC);

    // 5 Park Trees (trunk + layered sphere crowns)
    const trunkMatC = new THREE.MeshStandardMaterial({ color: 0x6b482e, roughness: 0.85 });
    const leafShadesC = [0x5b8c3e, 0x76a346, 0x8fb34d];
    const treeSpecsC = [
      [-3.8, -1.5, 1.15],
      [3.9, -1.2, 1.25],
      [-4.6, 2.4, 1.05],
      [4.5, 2.6, 1.1],
      [-2.4, -5.4, 1.3]
    ];
    for (let t = 0; t < treeSpecsC.length; t++) {
      const [tx, tz, sc] = treeSpecsC[t];
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14 * sc, 0.22 * sc, 1.9 * sc, 10),
        trunkMatC
      );
      trunk.position.y = 0.95 * sc;
      trunk.castShadow = true;
      tree.add(trunk);

      const crownOffsets = [
        [0, 2.35 * sc, 0, 0.92 * sc],
        [-0.52 * sc, 2.05 * sc, 0.28 * sc, 0.68 * sc],
        [0.54 * sc, 2.1 * sc, -0.24 * sc, 0.66 * sc],
        [0.05 * sc, 2.85 * sc, 0.1 * sc, 0.62 * sc]
      ];
      crownOffsets.forEach(([cx, cy, cz, cr], idx) => {
        const sph = new THREE.Mesh(
          new THREE.SphereGeometry(cr, 14, 12),
          new THREE.MeshStandardMaterial({
            color: leafShadesC[(t + idx) % leafShadesC.length],
            roughness: 0.8
          })
        );
        sph.position.set(cx, cy, cz);
        sph.castShadow = true;
        tree.add(sph);
      });
      gC.add(tree);
    }

    // 3 Park Lamps (post + emissive globe pulsing with TURBO P1)
    const poleMatC = new THREE.MeshStandardMaterial({ color: 0x353b3c, metalness: 0.5, roughness: 0.4 });
    const lampCoordsC = [
      [-1.45, 2.1],
      [1.55, 0.3],
      [-1.35, -1.9]
    ];
    for (let l = 0; l < lampCoordsC.length; l++) {
      const [lx, lz] = lampCoordsC[l];
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 2.55, 12), poleMatC);
      pole.position.set(lx, 1.275, lz);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.09, 12), poleMatC);
      collar.position.set(lx, 2.54, lz);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff3cc,
        emissive: 0xffaa3b,
        emissiveIntensity: 1.0,
        roughness: 0.2
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bulbMat);
      bulb.position.set(lx, 2.72, lz);
      gC.add(pole, collar, bulb);
      refs.parkLampsC.push(bulb);
    }

    // 2 Park Benches
    const benchWoodC = new THREE.MeshStandardMaterial({ color: 0x9c6236, roughness: 0.72 });
    const benchSpecsC = [
      [-1.75, 1.05, 0.42],
      [1.85, 1.65, -0.48]
    ];
    for (const [bx, bz, bry] of benchSpecsC) {
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, 0, bz);
      bGrp.rotation.y = bry;
      const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.44), benchWoodC);
      bSeat.position.y = 0.44;
      const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.06), benchWoodC);
      bBack.position.set(0, 0.68, -0.19);
      bBack.rotation.x = -0.15;
      const bLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.42), poleMatC);
      bLegL.position.set(-0.55, 0.22, 0);
      const bLegR = bLegL.clone();
      bLegR.position.x = 0.55;
      bGrp.add(bSeat, bBack, bLegL, bLegR);
      gC.add(bGrp);
    }

    // Colorful flower bushes
    const flowerPaletteC = [0xf26444, 0xf7b538, 0xf4e285, 0xe85d75];
    const bushCoordsC = [
      [-2.3, 2.8], [2.4, 2.7], [-2.5, -0.6], [2.6, -0.8], [-1.9, -3.5], [2.2, -3.4]
    ];
    bushCoordsC.forEach(([fx, fz], idx) => {
      const shrub = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 0.85 })
      );
      shrub.scale.set(1.25, 0.72, 1.1);
      shrub.position.set(fx, 0.24, fz);
      gC.add(shrub);
      for (let b = 0; b < 6; b++) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshStandardMaterial({
            color: flowerPaletteC[(idx + b) % flowerPaletteC.length],
            roughness: 0.6
          })
        );
        const ang = (b / 6) * Math.PI * 2;
        fl.position.set(fx + Math.cos(ang) * 0.34, 0.44 + (b % 2) * 0.07, fz + Math.sin(ang) * 0.30);
        gC.add(fl);
      }
    });

    // 3 Background City Buildings (distinct warm afternoon facades)
    const bldgSpecsC = [
      { x: -6.5, z: -10.5, w: 4.8, h: 9.2, d: 3.6, base: '#e8cfa6', win: '#ffcb77' },
      { x: -0.5, z: -11.8, w: 5.6, h: 11.5, d: 4.0, base: '#d9b38c', win: '#ffd98e' },
      { x: 6.2, z: -10.2, w: 5.0, h: 8.6, d: 3.8, base: '#f0dec2', win: '#ffc46b' }
    ];
    for (const bd of bldgSpecsC) {
      const bTex = canvasTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = bd.base;
        ctx.fillRect(0, 0, w, h);
        const cols = 4;
        const rows = 8;
        const cw = w / (cols + 1);
        const rh = h / (rows + 1);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 3 === 0 ? bd.win : '#7a6855';
            ctx.fillRect((c + 0.65) * cw, (r + 0.55) * rh, cw * 0.62, rh * 0.56);
          }
        }
      });
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bd.w, bd.h, bd.d),
        new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.78 })
      );
      bMesh.position.set(bd.x, bd.h * 0.5, bd.z);
      gC.add(bMesh);
    }

    // Small park cafe with striped awning on left (-5.2, 0, -2.8)
    const cafeBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xf7ebd4, roughness: 0.75 })
    );
    cafeBody.position.set(-5.2, 1.25, -2.8);
    const awningTex = canvasTex(256, 128, (ctx, w, h) => {
      const stripes = 8;
      const sw = w / stripes;
      for (let s = 0; s < stripes; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#d95d39' : '#fff8eb';
        ctx.fillRect(s * sw, 0, sw, h);
      }
    });
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 2.35),
      new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.7 })
    );
    awning.position.set(-3.65, 1.95, -2.8);
    awning.rotation.z = -0.32;
    gC.add(cafeBody, awning);

    // Parked bicycle at (-3.1, 0, 1.5)
    const bikeGrp = new THREE.Group();
    bikeGrp.position.set(-3.1, 0, 1.5);
    bikeGrp.rotation.y = 0.35;
    const wheelGeo = new THREE.TorusGeometry(0.32, 0.025, 8, 20);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x222426, roughness: 0.8 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xc23b2b, metalness: 0.4, roughness: 0.4 });
    const wFront = new THREE.Mesh(wheelGeo, tireMat);
    wFront.position.set(0.52, 0.34, 0);
    const wRear = new THREE.Mesh(wheelGeo, tireMat);
    wRear.position.set(-0.52, 0.34, 0);
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.78, 8), frameMat);
    topTube.rotation.z = Math.PI / 2;
    topTube.position.set(0, 0.66, 0);
    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), frameMat);
    seatTube.position.set(-0.22, 0.52, 0);
    seatTube.rotation.z = 0.25;
    bikeGrp.add(wFront, wRear, topTube, seatTube);
    gC.add(bikeGrp);

    // Moving afternoon clouds
    const cloudMatC = new THREE.MeshStandardMaterial({ color: 0xfff0d6, roughness: 0.9 });
    for (let c = 0; c < 4; c++) {
      const cGrp = new THREE.Group();
      const bx = -7 + c * 4.8;
      const by = 6.2 + (c % 2) * 0.8;
      const bz = -9.5 - (c % 2) * 1.4;
      cGrp.position.set(bx, by, bz);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85 - Math.abs(p - 1) * 0.22, 12, 10), cloudMatC);
        puff.scale.set(1.4, 0.75, 0.9);
        puff.position.set((p - 1) * 0.75, (p === 1 ? 0.18 : 0), 0);
        cGrp.add(puff);
      }
      cGrp.userData = { bx, by, bz, speed: 0.22 + c * 0.04 };
      gC.add(cGrp);
      refs.cloudsC.push(cGrp);
    }

    // 1. PARK HEART STATUE at (0, 0, -2.6): 2.2 m tall makeHeart on pedestal, TURBO pulse
    const pedBaseC = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.28, 1.55),
      new THREE.MeshStandardMaterial({ color: 0xd9cfc1, roughness: 0.75 })
    );
    pedBaseC.position.set(0, 0.14, -2.6);
    const pedColC = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.64, 0.52, 20),
      new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.68 })
    );
    pedColC.position.set(0, 0.54, -2.6);
    gC.add(pedBaseC, pedColC);

    const statueHeartC = refs.makeHeart(2.2);
    statueHeartC.position.set(0, 1.92, -2.6);
    gC.add(statueHeartC);
    refs.statueHeartC = statueHeartC;

    // 2. HERO FLOATING COMPANION HEART (scales from 0.45 m to 0.85 m during L6)
    const heroHeartC = refs.makeHeart(0.45);
    heroHeartC.position.set(-0.62, 1.35, 3.4);
    gC.add(heroHeartC);
    refs.heroHeartC = heroHeartC;

    // 3. 2 Background strolling figures
    const bg1 = refs.makeFigure(0xd99b72, 0x4b778d, 0x2f3640, 1.7);
    bg1.position.set(-2.6, 0, -0.8);
    bg1.userData.walkCfg = { startX: -4.2, endX: 4.2, z: -0.9, speed: 0.45, phase: 0 };
    const bg2 = refs.makeFigure(0xe5b592, 0xd48c46, 0x3b4252, 1.7);
    bg2.position.set(3.2, 0, -1.5);
    bg2.userData.walkCfg = { startX: 4.5, endX: -4.5, z: -1.6, speed: 0.38, phase: 1.8 };
    gC.add(bg1, bg2);
    refs.bgWalkersC.push(bg1, bg2);

    // Deterministic falling leaves
    const leafGeoC = new THREE.PlaneGeometry(0.09, 0.055);
    const leafColorsC = [0xd97b29, 0xe8a838, 0xb85228];
    for (let lf = 0; lf < 28; lf++) {
      const leaf = new THREE.Mesh(
        leafGeoC,
        new THREE.MeshStandardMaterial({
          color: leafColorsC[lf % leafColorsC.length],
          side: THREE.DoubleSide,
          roughness: 0.75
        })
      );
      const lx = -3.8 + rand() * 7.6;
      const ly = 0.4 + rand() * 2.8;
      const lz = -2.5 + rand() * 5.5;
      leaf.position.set(lx, ly, lz);
      leaf.userData = {
        bx: lx,
        by: ly,
        bz: lz,
        phase: rand() * Math.PI * 2,
        fallSpeed: 0.28 + rand() * 0.22,
        swayAmp: 0.22 + rand() * 0.25
      };
      gC.add(leaf);
      refs.fallingLeavesC.push(leaf);
    }

    // Dressing: 4 flower pots, trash bin, plain textless park signpost, low fence, reflective pond
    const potMatC = new THREE.MeshStandardMaterial({ color: 0xc26a4a, roughness: 0.75 });
    for (const [px, pz] of [[-0.95, -2.05], [0.95, -2.05], [-3.2, -2.1], [-3.2, -3.5]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.26, 12), potMatC);
      pot.position.set(px, 0.13, pz);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.20, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe66c5c, roughness: 0.7 })
      );
      bloom.position.set(px, 0.34, pz);
      gC.add(pot, bloom);
    }

    // Park trash bin at (1.55, 0, 2.35)
    const binC = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.56, 14),
      new THREE.MeshStandardMaterial({ color: 0x456355, roughness: 0.65 })
    );
    binC.position.set(1.55, 0.28, 2.35);
    gC.add(binC);

    // Plain colored park signpost (NO text) at (1.28, 0, -1.2)
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.65, 10), poleMatC);
    signPost.position.set(1.28, 0.825, -1.2);
    const signBoard1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xd97b38, roughness: 0.6 })
    );
    signBoard1.position.set(1.48, 1.46, -1.2);
    const signBoard2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.14, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x5c8d58, roughness: 0.6 })
    );
    signBoard2.position.set(1.12, 1.26, -1.2);
    signBoard2.rotation.y = 0.35;
    gC.add(signPost, signBoard1, signBoard2);

    // Low wooden fence segments along park perimeter
    for (let f = 0; f < 6; f++) {
      const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.52, 0.09), benchWoodC);
      fPost.position.set(-2.9 + f * 1.15, 0.26, -4.3);
      gC.add(fPost);
      if (f < 5) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.04), benchWoodC);
        rail.position.set(-2.325 + f * 1.15, 0.42, -4.3);
        gC.add(rail);
      }
    }

    // Small reflective pond at (3.2, 0.012, 0.5)
    const pondRim = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.12, 28),
      new THREE.MeshStandardMaterial({ color: 0x99958c, roughness: 0.85, side: THREE.DoubleSide })
    );
    pondRim.rotation.x = -Math.PI / 2;
    pondRim.position.set(3.2, 0.012, 0.5);
    const pondWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.96, 28),
      new THREE.MeshStandardMaterial({
        color: 0x6ba6b8,
        metalness: 0.72,
        roughness: 0.12
      })
    );
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(3.2, 0.016, 0.5);
    gC.add(pondRim, pondWater);

    // Golden afternoon lighting
    const sunC = new THREE.DirectionalLight(0xffcb80, 1.95);
    sunC.position.set(-7.5, 4.4, 3.5);
    sunC.target.position.set(0, 0.8, -0.5);
    sunC.castShadow = true;
    gC.add(sunC, sunC.target);

    const hemiC = new THREE.HemisphereLight(0xffe6bd, 0x6e854d, 0.9);
    gC.add(hemiC);
  })();

  // =========================================================================
  // SET D — LAPANGAN SENJA (x = 360, window 49.16 - 59.75s)
  // =========================================================================
  (function buildSetD() {
    // Deep golden sunset meadow + dirt path toward camera
    const meadowTexD = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#9c7c38';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3500; i++) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(214, 168, 72, 0.34)' : 'rgba(112, 88, 36, 0.34)';
        ctx.fillRect(x, y, 3, 5);
      }
    });
    meadowTexD.wrapS = meadowTexD.wrapT = THREE.RepeatWrapping;
    meadowTexD.repeat.set(9, 9);

    const groundD = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 26),
      new THREE.MeshStandardMaterial({ map: meadowTexD, roughness: 0.9 })
    );
    groundD.rotation.x = -Math.PI / 2;
    groundD.receiveShadow = true;
    gD.add(groundD);

    // Dirt footpath toward camera along x=0
    const dirtPathD = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 13.5),
      new THREE.MeshStandardMaterial({ color: 0xb88c52, roughness: 0.92 })
    );
    dirtPathD.rotation.x = -Math.PI / 2;
    dirtPathD.position.set(0, 0.015, 0.8);
    dirtPathD.receiveShadow = true;
    gD.add(dirtPathD);

    // 3 Layered Sunset Hills + Horizon Tree Silhouettes backdrop
    const hillTexD = canvasTex(1024, 512, (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0.0, '#3d2c56');
      sky.addColorStop(0.32, '#9e4756');
      sky.addColorStop(0.62, '#e8873d');
      sky.addColorStop(0.84, '#f7c552');
      sky.addColorStop(1.0, '#7d5b28');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Glowing sunset disc
      ctx.fillStyle = 'rgba(255, 236, 168, 0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.64, 58, 0, Math.PI * 2);
      ctx.fill();

      // Layer 1 (far hill)
      ctx.fillStyle = '#6b4238';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.66);
      ctx.quadraticCurveTo(w * 0.28, h * 0.52, w * 0.55, h * 0.65);
      ctx.quadraticCurveTo(w * 0.82, h * 0.54, w, h * 0.64);
      ctx.lineTo(w, h);
      ctx.fill();

      // Layer 2 (mid hill)
      ctx.fillStyle = '#4a2e28';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.74);
      ctx.quadraticCurveTo(w * 0.35, h * 0.62, w * 0.68, h * 0.75);
      ctx.quadraticCurveTo(w * 0.88, h * 0.68, w, h * 0.76);
      ctx.lineTo(w, h);
      ctx.fill();

      // Layer 3 (near silhouette ridge + horizon trees)
      ctx.fillStyle = '#2b1b18';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.82);
      ctx.quadraticCurveTo(w * 0.5, h * 0.76, w, h * 0.83);
      ctx.lineTo(w, h);
      ctx.fill();

      for (let t = 0; t < 18; t++) {
        const tx = 28 + t * 56;
        const ty = h * 0.78 + Math.sin(t * 0.7) * 8;
        ctx.beginPath();
        ctx.arc(tx, ty, 14 + (t % 3) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const horizonBackdropD = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 16),
      new THREE.MeshBasicMaterial({ map: hillTexD })
    );
    horizonBackdropD.position.set(0, 7.6, -13.5);
    gD.add(horizonBackdropD);

    // Wooden fence across background
    const fenceMatD = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85 });
    for (let i = -7; i <= 7; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.82, 0.11), fenceMatD);
      post.position.set(i * 1.15, 0.41, -4.8);
      gD.add(post);
      if (i < 7) {
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.05), fenceMatD);
        railTop.position.set(i * 1.15 + 0.575, 0.66, -4.8);
        const railBot = railTop.clone();
        railBot.position.y = 0.36;
        gD.add(railTop, railBot);
      }
    }

    // 2 Warm glowing park lamps
    const lampPoleMatD = new THREE.MeshStandardMaterial({ color: 0x2e2624, metalness: 0.45, roughness: 0.45 });
    for (const [lx, lz] of [[-1.65, -2.2], [1.75, -2.5]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.65, 12), lampPoleMatD);
      post.position.set(lx, 1.325, lz);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 16, 14),
        new THREE.MeshStandardMaterial({
          color: 0xffe8b3,
          emissive: 0xff9d2e,
          emissiveIntensity: 1.35,
          roughness: 0.2
        })
      );
      globe.position.set(lx, 2.8, lz);
      const ptLight = new THREE.PointLight(0xffa838, 1.2, 6.5);
      ptLight.position.set(lx, 2.8, lz);
      gD.add(post, globe, ptLight);
      refs.parkLampsD.push(globe);
    }

    // Bushes & 40 small wildflowers
    const bushCoordsD = [
      [-3.5, 1.6], [3.6, 1.4], [-3.8, -1.8], [3.9, -2.2], [-1.9, -3.8], [2.1, -3.9]
    ];
    for (const [bx, bz] of bushCoordsD) {
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x4b5928, roughness: 0.88 })
      );
      bush.scale.set(1.3, 0.75, 1.1);
      bush.position.set(bx, 0.26, bz);
      gD.add(bush);
    }

    const stemMatD = new THREE.MeshStandardMaterial({ color: 0x566b2d, roughness: 0.8 });
    const petalColorsD = [0xffcf56, 0xf78c45, 0xfff1a8, 0xe86850];
    for (let fl = 0; fl < 40; fl++) {
      let fx = (rand() - 0.5) * 9.2;
      if (Math.abs(fx) < 1.05) fx += fx >= 0 ? 1.15 : -1.15;
      const fz = -3.8 + rand() * 7.2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.22, 6), stemMatD);
      stem.position.set(fx, 0.11, fz);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 8, 8),
        new THREE.MeshStandardMaterial({
          color: petalColorsD[fl % petalColorsD.length],
          emissive: 0x593408,
          emissiveIntensity: 0.25,
          roughness: 0.5
        })
      );
      head.position.set(fx, 0.23, fz);
      gD.add(stem, head);
    }

    // 3 Slow-moving sunset clouds
    const cloudMatD = new THREE.MeshStandardMaterial({
      color: 0xffb36b,
      emissive: 0x8f3d1e,
      emissiveIntensity: 0.3,
      roughness: 0.9
    });
    for (let c = 0; c < 3; c++) {
      const cGrp = new THREE.Group();
      const cx = -6.5 + c * 6.2;
      const cy = 5.8 + (c % 2) * 0.9;
      const cz = -10.5 - c * 0.7;
      cGrp.position.set(cx, cy, cz);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95 - Math.abs(p - 1) * 0.24, 12, 10), cloudMatD);
        puff.scale.set(1.55, 0.68, 0.85);
        puff.position.set((p - 1) * 0.85, p === 1 ? 0.2 : 0, 0);
        cGrp.add(puff);
      }
      cGrp.userData = { bx: cx, by: cy, bz: cz, speed: 0.14 + c * 0.03 };
      gD.add(cGrp);
      refs.cloudsD.push(cGrp);
    }

    // Large golden rim-lit tree on right (4.4, 0, -2.4)
    const bigTreeD = new THREE.Group();
    bigTreeD.position.set(4.4, 0, -2.4);
    const trunkD = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.38, 2.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b2418, roughness: 0.88 })
    );
    trunkD.position.y = 1.4;
    bigTreeD.add(trunkD);

    const foliageDarkD = new THREE.MeshStandardMaterial({ color: 0x454f22, roughness: 0.85 });
    const foliageGoldRimD = new THREE.MeshStandardMaterial({
      color: 0xd99b38,
      emissive: 0x8c4d12,
      emissiveIntensity: 0.45,
      roughness: 0.7
    });
    const spheresD = [
      [0, 3.4, 0, 1.45, foliageDarkD],
      [-0.85, 3.05, 0.35, 1.05, foliageGoldRimD],
      [0.75, 3.15, -0.25, 1.0, foliageDarkD],
      [-0.35, 4.15, 0.25, 0.95, foliageGoldRimD]
    ];
    for (const [sx, sy, sz, sr, sMat] of spheresD) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 16, 14), sMat);
      sp.position.set(sx, sy, sz);
      bigTreeD.add(sp);
    }
    gD.add(bigTreeD);

    // 2. GIANT HEART STATUE on right of frame (2.6, 0, -0.8): 2.6 m tall makeHeart on low pedestal, TURBO pulse
    const lowPedD = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.92, 0.42, 24),
      new THREE.MeshStandardMaterial({ color: 0x8c7762, roughness: 0.78 })
    );
    lowPedD.position.set(2.6, 0.21, -0.8);
    gD.add(lowPedD);

    const statueHeartD = refs.makeHeart(1.9);
    statueHeartD.position.set(1.55, 1.6, -0.7);
    gD.add(statueHeartD);
    refs.statueHeartD = statueHeartD;

    // 3. GIANT GOLD COINS STACK on left of frame (-2.4, 0, -0.4):
    // 5 stacked tilted gold coins (r=0.55, thickness 0.12) + 2 standing coins
    const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32);
    const stackedSpecs = [
      { x: -1.05, y: 0.06, z: 0.30, rx: 0, rz: 0, ry: 0.1 },
      { x: -1.01, y: 0.26, z: 0.32, rx: 0.02, rz: -0.03, ry: 0.5 },
      { x: -1.09, y: 0.46, z: 0.28, rx: -0.02, rz: 0.04, ry: 1.1 },
      { x: -1.03, y: 0.66, z: 0.31, rx: 0.03, rz: -0.02, ry: 1.7 },
      { x: -1.07, y: 0.86, z: 0.29, rx: -0.03, rz: 0.03, ry: 2.3 }
    ];
    for (let c = 0; c < stackedSpecs.length; c++) {
      const sp = stackedSpecs[c];
      const cMat = new THREE.MeshStandardMaterial({
        color: 0xf5c542,
        emissive: 0x7a5208,
        emissiveIntensity: 0.28,
        metalness: 0.78,
        roughness: 0.24,
        transparent: true,
        opacity: 1.0
      });
      const coin = new THREE.Mesh(coinGeo, cMat);
      coin.position.set(sp.x, sp.y, sp.z);
      coin.rotation.set(sp.rx, sp.ry, sp.rz);
      coin.castShadow = true;
      coin.userData = {
        bx: sp.x,
        by: sp.y,
        bz: sp.z,
        brx: sp.rx,
        bry: sp.ry,
        brz: sp.rz,
        liftRate: 0.42 + c * 0.07,
        phase: c * 0.9
      };
      gD.add(coin);
      refs.coinsD.push(coin);
    }

    // 2 Standing gold coins leaning beside the stack
    const standingSpecs = [
      { x: -1.72, y: 0.55, z: -0.28, rx: Math.PI / 2, ry: 0.38, rz: 0.14 },
      { x: -2.98, y: 0.55, z: -0.22, rx: Math.PI / 2, ry: -0.42, rz: -0.12 }
    ];
    for (let s = 0; s < standingSpecs.length; s++) {
      const sp = standingSpecs[s];
      const cMat = new THREE.MeshStandardMaterial({
        color: 0xf7cf52,
        emissive: 0x7a5208,
        emissiveIntensity: 0.28,
        metalness: 0.78,
        roughness: 0.24,
        transparent: true,
        opacity: 1.0
      });
      const coin = new THREE.Mesh(coinGeo, cMat);
      coin.position.set(sp.x, sp.y, sp.z);
      coin.rotation.set(sp.rx, sp.ry, sp.rz);
      coin.castShadow = true;
      coin.userData = {
        bx: sp.x,
        by: sp.y,
        bz: sp.z,
        brx: sp.rx,
        bry: sp.ry,
        brz: sp.rz,
        liftRate: 0.55 + s * 0.09,
        phase: 3.8 + s * 1.1
      };
      gD.add(coin);
      refs.coinsD.push(coin);
    }

    // Deep golden sunset lighting
    const sunD = new THREE.DirectionalLight(0xffa94d, 2.15);
    sunD.position.set(-4.5, 3.2, -7.5);
    sunD.target.position.set(0, 0.9, 0.4);
    sunD.castShadow = true;
    gD.add(sunD, sunD.target);

    const frontWarmD = new THREE.DirectionalLight(0xffd28a, 0.95);
    frontWarmD.position.set(2.5, 3.5, 6.0);
    frontWarmD.target.position.set(0, 1.0, 0);
    gD.add(frontWarmD, frontWarmD.target);

    const hemiD = new THREE.HemisphereLight(0xffb870, 0x4f3822, 0.85);
    gD.add(hemiD);
  })();
  // =========================================================================
  // INTERPOLATION HELPERS & CAMERA / CHOREOGRAPHY / DOM / APPLYFRAME
  // =========================================================================
  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, k) {
    return a + (b - a) * k;
  }

  // Smootherstep (Ken Perlin 6t^5 - 15t^4 + 10t^3)
  function ss(t) {
    const x = clamp01(t);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }

  function stepWindow(t, start, end, ramp = 0.4) {
    const up = ss((t - start) / ramp);
    const down = 1 - ss((t - (end - ramp)) / ramp);
    return clamp01(Math.min(up, down));
  }

  function sampleArray(arr, t) {
    const f = Math.max(0, Math.min(N_FRAMES - 1, t * FPS));
    const i0 = Math.floor(f);
    const i1 = Math.min(N_FRAMES - 1, i0 + 1);
    const frac = f - i0;
    return arr[i0] + (arr[i1] - arr[i0]) * frac;
  }

  // =========================================================================
  // DOM CARDS CONTROLLER
  // =========================================================================
  const CARD_WINDOWS = [
    { id: 'card-hook', start: 0.0, end: 7.4 },
    { id: 'card-hitung', start: 7.9, end: 15.3 },
    { id: 'card-hewan', start: 15.8, end: 24.9 },
    { id: 'card-tidur', start: 25.4, end: 30.8 },
    { id: 'card-tangga', start: 31.2, end: 36.5 },
    { id: 'card-adaptasi', start: 37.0, end: 43.1 },
    { id: 'card-berkesan', start: 43.6, end: 48.7 },
    { id: 'card-tanya', start: 49.2, end: 54.4 },
    { id: 'card-tease', start: 54.9, end: 59.75 }
  ];

  function updateCards(t) {
    const seriesEl = document.getElementById('card-series');
    if (seriesEl) {
      seriesEl.style.opacity = '1';
      seriesEl.style.transform = 'scale(1)';
    }

    for (let i = 0; i < CARD_WINDOWS.length; i++) {
      const cw = CARD_WINDOWS[i];
      const el = document.getElementById(cw.id);
      if (!el) continue;

      if (t < cw.start || t > cw.end) {
        el.style.opacity = '0';
        el.style.transform = 'scale(0.6)';
        continue;
      }

      const age = t - cw.start;
      const rem = cw.end - t;

      // Pop-in over first 0.25s: 0.6 -> 1.08 -> 1.0
      let sc = 1.0;
      let op = 1.0;
      if (age < 0.25) {
        if (age < 0.16) {
          const k = ss(age / 0.16);
          sc = lerp(0.6, 1.08, k);
        } else {
          const k = ss((age - 0.16) / 0.09);
          sc = lerp(1.08, 1.0, k);
        }
        op = clamp01(age / 0.12);
      } else if (rem < 0.20 && cw.end < TOTAL - 0.05) {
        op = clamp01(rem / 0.20);
        sc = lerp(0.96, 1.0, op);
      }

      el.style.opacity = op.toFixed(3);
      el.style.transform = `scale(${sc.toFixed(4)})`;
    }
  }

  // =========================================================================
  // EKG MONITOR CANVAS RENDERER (Set B)
  // =========================================================================
  function drawEKG(turboPhase, isActive) {
    const { ekgCanvas, ekgCtx, ekgTex } = refs;
    if (!ekgCtx) return;
    const w = ekgCanvas.width;
    const h = ekgCanvas.height;

    ekgCtx.fillStyle = '#0a1922';
    ekgCtx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ekgCtx.strokeStyle = 'rgba(46, 196, 182, 0.16)';
    ekgCtx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 20) {
      ekgCtx.beginPath(); ekgCtx.moveTo(gx, 0); ekgCtx.lineTo(gx, h); ekgCtx.stroke();
    }
    for (let gy = 0; gy < h; gy += 20) {
      ekgCtx.beginPath(); ekgCtx.moveTo(0, gy); ekgCtx.lineTo(w, gy); ekgCtx.stroke();
    }

    // Moving P-QRS-T waveform synced to turboPhase (140 bpm)
    ekgCtx.strokeStyle = isActive ? '#39ff88' : '#2ec4b6';
    ekgCtx.lineWidth = 3;
    ekgCtx.beginPath();
    const midY = h * 0.54;
    const cyclesVisible = 3.2;
    for (let px = 0; px <= w; px += 2) {
      const u = px / w;
      const ph = (turboPhase - (1 - u) * cyclesVisible);
      const c = ph - Math.floor(ph);
      let sig = 0;
      if (c > 0.05 && c < 0.14) {
        sig = 0.16 * Math.sin(((c - 0.05) / 0.09) * Math.PI); // P wave
      } else if (c >= 0.18 && c < 0.21) {
        sig = -0.22 * Math.sin(((c - 0.18) / 0.03) * Math.PI); // Q dip
      } else if (c >= 0.21 && c < 0.26) {
        sig = 0.95 * Math.sin(((c - 0.21) / 0.05) * Math.PI); // R peak
      } else if (c >= 0.26 && c < 0.30) {
        sig = -0.34 * Math.sin(((c - 0.26) / 0.04) * Math.PI); // S dip
      } else if (c >= 0.38 && c < 0.52) {
        sig = 0.28 * Math.sin(((c - 0.38) / 0.14) * Math.PI); // T wave
      }
      const py = midY - sig * (h * 0.38);
      if (px === 0) ekgCtx.moveTo(px, py);
      else ekgCtx.lineTo(px, py);
    }
    ekgCtx.stroke();
    ekgTex.needsUpdate = true;
  }

  // =========================================================================
  // HERO CHOREOGRAPHY & EXPRESSIONS
  // =========================================================================
  function updateHeroExpression(t) {
    const RAMP = 0.35;
    let targetName = 'normal';
    let k = 0;

    const windows = [
      { name: 'kaget', s: 0.0, e: 4.2 },
      { name: 'kagum', s: 17.0, e: 24.0 },
      { name: 'berusaha', s: 25.4, e: 30.8 },
      { name: 'berusaha', s: 31.6, e: 35.8 },
      { name: 'kagum', s: 38.0, e: 43.0 },
      { name: 'lega', s: 43.6, e: 59.75 }
    ];

    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      if (t >= w.s - RAMP && t <= w.e + RAMP) {
        const up = ss((t - (w.s - RAMP)) / RAMP);
        const down = w.e >= 59.7 ? 1.0 : (1 - ss((t - w.e) / RAMP));
        const val = clamp01(Math.min(up, down));
        if (val > k) {
          k = val;
          targetName = w.name;
        }
      }
    }
    refs.setExpression(refs.hero, targetName, k);
  }

  function updateHeroChoreography(t, turboWave) {
    const h = refs.hero;
    const { head, armL, armR, legL, legR } = h.userData;

    // Reset default joint angles before blending pose
    h.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    armL.rotation.set(0, 0, 0);
    armR.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);

    // -----------------------------------------------------------------------
    // SET A (0 - 15.79s)
    // -----------------------------------------------------------------------
    if (t < 15.79) {
      const standBlend = 1.0; // hero stands on the floor beside the bed for all of Set A
      const px = -0.30;
      const py = Math.abs(Math.sin(t * 2.2)) * 0.012;
      const pz = 1.95;
      h.position.set(SET_X.A + px, py, pz);
      legL.rotation.x = 0;
      legR.rotation.x = 0;

      // Turn alternately toward camera (0) and odometer (+x, ry ~ 0.95) after standing
      const lookOdo = standBlend * stepWindow(t, 7.3, 12.2, 0.45);
      h.rotation.y = lerp(0.12, 0.98, lookOdo);
      head.rotation.y = lerp(0.0, 0.25, lookOdo);

      // Seated: both hands pressed to chest, torso leaning slightly with heartbeat
      h.rotation.x = 0.05 + turboWave * 0.03;
      armL.rotation.set(-1.02, 0.06, 0.18);
      armR.rotation.set(-1.02, -0.06, -0.18);
      return;
    }

    // -----------------------------------------------------------------------
    // SET B (15.79 - 36.99s)
    // -----------------------------------------------------------------------
    if (t < 36.99) {
      // Sub-phase B1/B2: observing diorama (15.79 - 24.95)
      if (t < 24.95) {
        const drift = ss((t - 16.5) / 8.0);
        const px = lerp(-0.55, 0.35, drift);
        const pz = -2.78;
        h.position.set(SET_X.B + px, 0, pz);
        h.rotation.y = 0.15 - drift * 0.1; // presenter behind the diorama table, facing camera (+z)

        // Pointing down at the animal row on 20.5 - 22.5
        const pointK = stepWindow(t, 20.5, 22.5, 0.4);
        armR.rotation.set(lerp(-0.15, -0.72, pointK), lerp(0, 0.3, pointK), -0.12);
        armL.rotation.set(-0.12, 0, 0.10);
        head.rotation.x = -0.06;
        return;
      }

      // Sub-phase B3/B4: lying on lab bed (-2.4, 0, -0.6) 24.95 - 29.6, then sitting up 29.6 - 31.3
      if (t < 31.3) {
        const sitUp = ss((t - 29.5) / 0.45);
        // Lying supine on bed pad (top y ~ 0.66), head near pillow (-z), feet toward +z
        const px = lerp(-4.3, -3.75, sitUp);
        const py = lerp(0.76, 0.34, sitUp);
        const pz = lerp(1.71, 0.75, sitUp);
        h.position.set(SET_X.B + px, py, pz);

        // Lying: rotated -PI/2 around X (head at -z, feet at +z); sitting: upright facing +x toward coffee
        h.rotation.x = lerp(-Math.PI / 2, 0.0, sitUp);
        h.rotation.y = lerp(0.0, Math.PI / 2, sitUp);

        // Rapid chest rise/fall synced to TURBO array while lying
        h.position.y += (1 - sitUp) * turboWave * 0.024;
        armL.rotation.set(lerp(0.05, -0.35, sitUp), 0, lerp(0.14, 0.12, sitUp));
        armR.rotation.set(lerp(0.05, -0.35, sitUp), 0, lerp(-0.14, -0.12, sitUp));
        legL.rotation.x = lerp(0.0, -1.35, sitUp);
        legR.rotation.x = lerp(0.0, -1.35, sitUp);
        return;
      }

      // Sub-phase B5: climbing 4-step staircase at (3.0, 0, -0.6) during 31.3 - 35.4
      if (t < 35.4) {
        const climbProg = clamp01((t - 31.5) / 3.2);
        const stepIdx = Math.min(4, climbProg * 4.2);
        const curY = Math.min(0.88, stepIdx * 0.22);
        const curZ = -0.45 - Math.min(1.08, stepIdx * 0.27);
        const isClimbing = t >= 31.5 && t < 34.7 ? 1 : 0;
        const gait = Math.sin(t * 7.5) * isClimbing;

        h.position.set(SET_X.B + 3.0, curY + Math.abs(gait) * 0.02, curZ);
        h.rotation.y = Math.PI; // facing up stairs (-z)
        h.rotation.x = 0.14 * isClimbing;

        legL.rotation.x = gait * 0.55;
        legR.rotation.x = -gait * 0.55;
        // Hand holding stair rail / reaching forward
        armR.rotation.set(-0.65 - gait * 0.25, 0, -0.22);
        armL.rotation.set(-0.35 + gait * 0.35, 0, 0.16);
        return;
      }

      // Sub-phase B6: descending and standing near dining table (-0.6, 0, -2.6) during 35.4 - 36.99
      const toTable = ss((t - 35.4) / 0.45);
      h.position.set(
        SET_X.B + lerp(2.2, -1.55, toTable),
        lerp(0.44, 0.0, toTable),
        lerp(-0.9, -2.05, toTable)
      );
      h.rotation.y = -2.27; // facing dining table
      armL.rotation.set(-0.25, 0, 0.14);
      armR.rotation.set(-0.45, 0, -0.14);
      return;
    }

    // -----------------------------------------------------------------------
    // SET C (36.99 - 49.16s)
    // -----------------------------------------------------------------------
    if (t < 49.16) {
      // L6 jogging 37.44 - 40.6, stopping to admire growing heart 40.6 - 43.13, relaxed standing 43.13+
      const jogBlend = 1 - ss((t - 40.45) / 0.4);
      const jogProgress = clamp01((t - 37.44) / (40.6 - 37.44));
      const pz = lerp(3.4, 0.45, ss(jogProgress));
      const jogFreq = 9.2;
      const swing = Math.sin(t * jogFreq) * jogBlend;
      const bounce = Math.abs(Math.sin(t * jogFreq)) * 0.045 * jogBlend;

      h.position.set(SET_X.C + 0.0, bounce, pz);

      // Facing -z slightly angled while jogging, turning toward floating heart (-x) in C2, then +z/park in C3/C4
      const lookHeart = stepWindow(t, 40.5, 43.3, 0.4);
      const relaxedTurn = ss((t - 43.15) / 0.45);
      h.rotation.y = lerp(Math.PI - 0.25, -Math.PI * 0.45, lookHeart);
      if (relaxedTurn > 0) {
        h.rotation.y = lerp(h.rotation.y, 0.25 + Math.sin(t * 0.6) * 0.25, relaxedTurn);
        head.rotation.y = Math.sin(t * 0.85) * 0.28 * relaxedTurn; // glancing at pulsing park lamps
      }

      legL.rotation.x = swing * 0.68;
      legR.rotation.x = -swing * 0.68;
      armL.rotation.set(-0.55 * jogBlend - swing * 0.62, 0, 0.16);
      armR.rotation.set(-0.55 * jogBlend + swing * 0.62, 0, -0.16);
      h.rotation.x = 0.08 * jogBlend;
      return;
    }

    // -----------------------------------------------------------------------
    // SET D (49.16 - 59.75s)
    // -----------------------------------------------------------------------
    h.position.set(SET_X.D + 0.0, 0.0, 0.95);
    h.rotation.y = 0.0; // facing camera (+z)

    const proudPose = ss((t - 54.75) / 0.45);
    // L8 questioning gesture (alternating open palms) -> L9 proud closing pose pointing gently toward statue/coins
    const askWave = Math.sin(t * 2.8) * (1 - proudPose);
    armL.rotation.set(
      lerp(-0.48 + askWave * 0.18, -0.18, proudPose),
      0,
      lerp(0.28 + Math.max(0, askWave) * 0.14, 0.16, proudPose)
    );
    armR.rotation.set(
      lerp(-0.48 - askWave * 0.18, -0.78, proudPose),
      lerp(0, -0.45, proudPose),
      lerp(-0.28 - Math.max(0, -askWave) * 0.14, -0.35, proudPose)
    );
    head.rotation.y = lerp(Math.sin(t * 1.1) * 0.08, 0.06, proudPose);
  }

  // =========================================================================
  // CAMERA TABLE & CONTINUOUS TRANSITIONS (T1, T2, T3)
  // =========================================================================
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  function evaluateCamera(t) {
    let fov = 42;

    // --- SET A & T1 ---
    if (t < 3.6) {
      // A1 0.0 - 3.6 low push-in (Frame 0 = Poster)
      const k = ss(t / 3.6);
      camPos.set(
        SET_X.A + lerp(0.10, 0.05, k),
        lerp(1.35, 1.42, k),
        lerp(5.6, 4.8, k)
      );
      camLook.set(SET_X.A + 0.05, 1.30, 1.60);
    } else if (t < 7.5) {
      // A2 3.6 - 7.5 gentle orbit
      const k = ss((t - 3.6) / (7.5 - 3.6));
      camPos.set(
        SET_X.A + lerp(0.05, 1.6, k),
        lerp(1.42, 1.55, k),
        lerp(4.8, 3.6, k)
      );
      camLook.set(SET_X.A + lerp(0.05, -0.30, k), lerp(1.30, 1.3, k), lerp(1.60, 1.90, k));
    } else if (t < 11.5) {
      // A3 7.5 - 11.5 crane sweep across hero to mechanical odometer
      const k = ss((t - 7.5) / (11.5 - 7.5));
      camPos.set(
        SET_X.A + lerp(1.6, -2.3, k),
        lerp(1.55, 2.0, k),
        lerp(3.6, 3.4, k)
      );
      camLook.set(
        SET_X.A + lerp(-0.30, 3.4, k),
        lerp(1.3, 1.9, k),
        lerp(1.9, -1.2, k)
      );
    } else if (t < 15.35) {
      // A4 11.5 - 15.35 push toward doorway (0, 1.7, -3.2)
      const k = ss((t - 11.5) / (15.35 - 11.5));
      camPos.set(
        SET_X.A + lerp(-2.3, 0.3, k),
        lerp(2.0, 1.6, k),
        lerp(3.4, 2.6, k)
      );
      camLook.set(
        SET_X.A + lerp(3.4, 0.0, k),
        lerp(1.9, 1.7, k),
        lerp(-1.2, -3.2, k)
      );
    } else if (t < 16.24) {
      // T1 15.35 - 16.24 DOLLY-ZOOM FLY-THROUGH DOORWAY A -> B+(0.3, 1.6, 5.2)
      const u = clamp01((t - 15.35) / (16.24 - 15.35));
      const k = ss(u);
      // FOV 42 -> 58 -> 42
      fov = 42 + 16 * Math.sin(u * Math.PI);

      if (u < 0.45) {
        // Dash straight through Set A doorway (x=0, y=1.6, z: 2.6 -> -4.2)
        const u1 = ss(u / 0.45);
        camPos.set(
          SET_X.A + lerp(0.3, 0.0, u1),
          1.6,
          lerp(2.6, -4.2, u1)
        );
        camLook.set(SET_X.A + 0.0, 1.62, camPos.z - 4.5);
      } else {
        // Sweep across world X from A to B+(0.3, 1.6, 5.2) looking forward into lab
        const u2 = ss((u - 0.45) / 0.55);
        camPos.set(
          lerp(SET_X.A, SET_X.B + 0.3, u2),
          1.6,
          lerp(-4.2, 5.2, u2)
        );
        camLook.set(
          lerp(SET_X.A + 4.0, SET_X.B + 1.0, u2),
          lerp(1.6, 1.25, u2),
          lerp(-4.2, -1.6, u2)
        );
      }
    }

    // --- SET B & T2 ---
    else if (t < 19.6) {
      // B1 16.24 - 19.6 push-in lab (continuous from T1 end B+(0.3, 1.6, 5.2))
      const k = ss((t - 16.24) / (19.6 - 16.24));
      camPos.set(
        SET_X.B + lerp(0.3, -0.5, k),
        lerp(1.6, 1.45, k),
        lerp(5.2, 2.6, k)
      );
      camLook.set(SET_X.B + -0.7, 1.2, -1.8);
    } else if (t < 24.9) {
      // B2 19.6 - 24.9 pan along the diorama row (pow ease: row enters early)
      const k = Math.pow(clamp01((t - 19.6) / (24.9 - 19.6)), 0.75);
      camPos.set(
        SET_X.B + lerp(-0.5, 2.7, k),
        lerp(1.45, 1.4, k),
        lerp(2.6, 2.2, k)
      );
      camLook.set(
        SET_X.B + lerp(-0.7, 2.85, k),
        lerp(1.2, 1.3, k),
        lerp(-1.8, -1.5, k)
      );
    } else if (t < 28.4) {
      // B3 24.9 - 28.4 two-phase: fast approach to bedside, slow side drift
      const u3 = clamp01((t - 24.9) / (28.4 - 24.9));
      if (u3 < 0.37) {
        const k = ss(u3 / 0.37);
        camPos.set(
          SET_X.B + lerp(2.7, -5.6, k),
          lerp(1.4, 2.05, k),
          lerp(2.2, 2.6, k)
        );
        camLook.set(
          SET_X.B + lerp(2.85, -4.25, k),
          lerp(1.3, 0.7, k),
          lerp(-1.5, 0.85, k)
        );
      } else {
        const k = ss((u3 - 0.37) / 0.63);
        camPos.set(
          SET_X.B + lerp(-5.6, -5.9, k),
          lerp(2.05, 1.95, k),
          lerp(2.6, 2.0, k)
        );
        camLook.set(
          SET_X.B + -4.25,
          lerp(0.7, 0.68, k),
          lerp(0.85, 0.8, k)
        );
      }
    } else if (t < 31.2) {
      // B4 28.4 - 31.2 two-phase: hold on sitting hero, push to coffee cup
      const u4 = clamp01((t - 28.4) / (31.2 - 28.4));
      if (u4 < 0.4) {
        const k = ss(u4 / 0.4);
        camPos.set(
          SET_X.B + lerp(-5.9, -4.7, k),
          lerp(1.95, 1.5, k),
          lerp(2.0, 2.05, k)
        );
        camLook.set(
          SET_X.B + lerp(-4.25, -3.8, k),
          lerp(0.68, 1.3, k),
          lerp(0.8, 0.8, k)
        );
      } else {
        const k = ss((u4 - 0.4) / 0.6);
        camPos.set(
          SET_X.B + lerp(-4.7, -0.9, k),
          lerp(1.5, 1.3, k),
          lerp(2.05, 1.4, k)
        );
        camLook.set(
          SET_X.B + lerp(-3.8, -1.2, k),
          lerp(1.3, 0.98, k),
          lerp(0.8, -0.1, k)
        );
      }
    } else if (t < 34.6) {
      // B5 31.2 - 34.6 tracking staircase + vertical liquid gauge
      const k = ss((t - 31.2) / (34.6 - 31.2));
      camPos.set(
        SET_X.B + lerp(1.6, 2.2, k),
        lerp(1.25, 1.75, k),
        lerp(2.8, 0.8, k)
      );
      camLook.set(SET_X.B + 3.25, lerp(0.9, 1.1, k), -0.75);
    } else if (t < 36.55) {
      // B6 34.6 - 36.55 orbit up to dining table
      const k = ss((t - 34.6) / (36.55 - 34.6));
      camPos.set(
        SET_X.B + lerp(2.2, 0.6, k),
        lerp(1.75, 2.0, k),
        lerp(0.8, 3.6, k)
      );
      camLook.set(
        SET_X.B + lerp(3.25, -2.2, k),
        lerp(1.1, 0.9, k),
        lerp(-0.75, -2.6, k)
      );
    } else if (t < 37.44) {
      // T2 36.55 - 37.44 WHIP-PAN (100 deg fast yaw in 0.7s, FOV 42 -> 60 -> 42)
      const u = clamp01((t - 36.55) / (37.44 - 36.55));
      const k = ss(u);
      fov = 42 + 18 * Math.sin(u * Math.PI);

      camPos.set(
        lerp(SET_X.B + 0.6, SET_X.C + 1.4, k),
        lerp(2.0, 1.7, k),
        lerp(3.6, 5.4, k)
      );

      // Whip yaw sweep (100 deg = 1.745 rad)
      const whipYaw = ss(clamp01(u / 0.78)) * 1.745;
      const baseLookX = lerp(SET_X.B - 0.6, SET_X.C + 0.0, k);
      const baseLookY = lerp(0.9, 1.25, k);
      const baseLookZ = lerp(-2.6, 2.8, k);
      const dx = baseLookX - camPos.x;
      const dz = baseLookZ - camPos.z;
      const sweepOffset = Math.sin(whipYaw) * 3.8 * (1 - k);
      camLook.set(
        camPos.x + dx + sweepOffset,
        baseLookY,
        camPos.z + dz
      );
    }

    // --- SET C & T3 ---
    else if (t < 40.6) {
      // C1 37.44 - 40.6 tracking jogging + growing floating heart
      const k = ss((t - 37.44) / (40.6 - 37.44));
      camPos.set(
        SET_X.C + lerp(1.4, 2.7, k),
        lerp(1.7, 1.55, k),
        lerp(5.4, 1.6, k)
      );
      const heroZ = lerp(3.4, 0.45, k);
      camLook.set(SET_X.C - 0.25, 1.25, heroZ);
    } else if (t < 43.13) {
      // C2 40.6 - 43.13 push-in to growing heart
      const k = ss((t - 40.6) / (43.13 - 40.6));
      camPos.set(
        SET_X.C + lerp(2.7, 1.3, k),
        lerp(1.55, 1.5, k),
        lerp(1.6, 2.8, k)
      );
      camLook.set(
        SET_X.C + lerp(-0.25, -0.75, k),
        lerp(1.25, 1.4, k),
        0.45
      );
    } else if (t < 46.2) {
      // C3 43.13 - 46.2 orbit pulsing park
      const k = ss((t - 43.13) / (46.2 - 43.13));
      camPos.set(
        SET_X.C + lerp(1.3, -3.4, k),
        lerp(1.5, 2.3, k),
        lerp(2.8, 5.2, k)
      );
      camLook.set(
        SET_X.C + lerp(-0.3, 0.0, k),
        lerp(1.35, 1.3, k),
        0.35
      );
    } else if (t < 48.72) {
      // C4 46.2 - 48.72 crane rise toward park heart statue C+(0, 2.0, -2.6)
      const k = ss((t - 46.2) / (48.72 - 46.2));
      camPos.set(
        SET_X.C + lerp(-3.4, 0.8, k),
        lerp(2.3, 2.6, k),
        lerp(5.2, 4.8, k)
      );
      camLook.set(
        SET_X.C + 0.0,
        lerp(1.3, 2.0, k),
        lerp(0.4, -2.6, k)
      );
    } else if (t < 49.61) {
      // T3 48.72 - 49.61 FLY-THROUGH OVER HEART STATUE C -> D+(3.0, 1.8, 4.4)
      const u = clamp01((t - 48.72) / (49.61 - 48.72));
      const k = ss(u);
      fov = 42 + 12 * Math.sin(u * Math.PI);
      const arcLift = Math.sin(u * Math.PI) * 2.4;

      camPos.set(
        lerp(SET_X.C + 0.8, SET_X.D + 3.0, k),
        lerp(2.6, 1.8, k) + arcLift,
        lerp(4.8, 4.4, k) - Math.sin(u * Math.PI) * 6.5
      );
      camLook.set(
        lerp(SET_X.C + 2.5, SET_X.D + 0.0, k),
        lerp(2.1, 1.4, k) + arcLift * 0.35,
        lerp(-2.6, 0.4, k)
      );
    }

    // --- SET D ---
    else if (t < 52.2) {
      // D1 49.61 - 52.2 slow orbit
      const k = ss((t - 49.61) / (52.2 - 49.61));
      camPos.set(
        SET_X.D + lerp(3.0, 2.0, k),
        lerp(1.8, 1.65, k),
        lerp(4.4, 3.4, k)
      );
      camLook.set(SET_X.D + 0.1, 1.42, 0.9);
    } else if (t < 54.9) {
      // D2 52.2 - 54.9 push-in
      const k = ss((t - 52.2) / (54.9 - 52.2));
      camPos.set(
        SET_X.D + lerp(2.0, 1.0, k),
        lerp(1.65, 1.55, k),
        3.4
      );
      camLook.set(SET_X.D + 0.15, lerp(1.42, 1.46, k), 0.95);
    } else {
      // D3 54.9 - 59.75 CLOSING POSTER (slow linear drift)
      const k = clamp01((t - 54.9) / (59.75 - 54.9));
      camPos.set(
        SET_X.D + lerp(1.0, 0.35, k),
        lerp(1.55, 1.5, k),
        lerp(3.4, 4.55, k)
      );
      camLook.set(SET_X.D + 0.30, lerp(1.46, 1.47, k), 0.9);
    }

    const app = window.__app;
    if (app && app.camera) {
      app.camera.position.copy(camPos);
      if (Math.abs(app.camera.fov - fov) > 0.01) {
        app.camera.fov = fov;
        app.camera.updateProjectionMatrix();
      }
      app.camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // MAIN FRAME EVALUATION (DETERMINISTIC IN t)
  // =========================================================================
  function applyFrame(rawT) {
    const t = Math.max(0, Math.min(TOTAL, Number.isFinite(rawT) ? rawT : 0));

    // Sample precomputed physics arrays
    const turboWave = sampleArray(beatTurboWave, t);
    const turboPhase = sampleArray(beatTurboPhase, t);
    const normalWave = sampleArray(beatNormalWave, t);
    const normalPhase = sampleArray(beatNormalPhase, t);
    const wheelAngle = sampleArray(wheelAngleArr, t);
    const ripplePhase = sampleArray(ripplePhaseArr, t);

    const turboScale = 1 + 0.09 * turboWave;
    const normalScale = 1 + 0.09 * normalWave;

    // 1. Set A animations (giant heart, odometer drums, curtains, dust motes)
    if (refs.giantHeartA) {
      refs.giantHeartA.scale.setScalar(refs.giantHeartA.userData.baseScale * turboScale);
      refs.giantHeartA.rotation.y = Math.sin(t * 0.75) * 0.22;
      refs.giantHeartA.position.y = 1.45 + Math.sin(t * 1.8) * 0.03;
    }
    if (refs.heartRingA) {
      refs.heartRingA.scale.setScalar(1 + 0.14 * turboWave);
      refs.heartRingA.material.opacity = 0.45 + 0.35 * turboWave;
    }
    if (refs.odometerDrums.length === 3) {
      // Spins progressively faster during L2 (7.92 - 15.35)
      const l2Boost = t > 7.5 ? Math.pow(Math.max(0, t - 7.5), 1.85) * 0.95 : 0;
      const baseRot = t * 1.1 + l2Boost;
      refs.odometerDrums[0].rotation.x = baseRot * 0.1;
      refs.odometerDrums[1].rotation.x = baseRot * 1.0;
      refs.odometerDrums[2].rotation.x = baseRot * 10.0;
    }
    for (let c = 0; c < refs.curtainsA.length; c++) {
      refs.curtainsA[c].rotation.z = Math.sin(t * 1.3 + c * 1.4) * 0.035;
    }
    for (let m = 0; m < refs.dustMotesA.length; m++) {
      const mt = refs.dustMotesA[m];
      const ud = mt.userData;
      mt.position.x = ud.bx + Math.sin(t * ud.speed + ud.phase) * 0.12;
      mt.position.y = ud.by + Math.cos(t * ud.speed * 0.8 + ud.phase) * 0.09;
    }

    // 2. Set B animations (whale orb, mouse wheel, hummingbird, normal heart, EKG, coffee ripples, gauge)
    if (refs.whaleOrb) {
      const whaleWave = pulseWave(normalPhase / 7);
      refs.whaleOrb.scale.setScalar(1 + 0.12 * whaleWave);
    }
    if (refs.mouseWheel) {
      refs.mouseWheel.rotation.z = -wheelAngle;
      if (refs.mouseBody && t >= 17.0) {
        refs.mouseBody.position.y = 1.045 + Math.abs(Math.sin(wheelAngle * 4)) * 0.008;
      }
    }
    if (refs.hummingWings.length > 0) {
      const wingOsc = Math.sin(t * 40 * Math.PI * 2) * 0.65;
      refs.hummingWings[0].rotation.x = wingOsc;
      refs.hummingWings[1].rotation.x = -wingOsc;
    }
    if (refs.hummingOrb) {
      const humWave = pulseWave(turboPhase * 9);
      refs.hummingOrb.scale.setScalar(1 + 0.06 * humWave);
    }
    if (refs.compHeartB) {
      refs.compHeartB.scale.setScalar(refs.compHeartB.userData.baseScale * normalScale);
    }
    if (t >= 15.3 && t <= 37.5) {
      drawEKG(turboPhase, t >= 25.0 && t <= 31.3);
    }
    for (let r = 0; r < refs.coffeeRings.length; r++) {
      const ring = refs.coffeeRings[r];
      const rp = (ripplePhase + r * 0.33) % 1;
      const rScale = 0.6 + rp * 2.5;
      ring.scale.setScalar(rScale);
      ring.position.y = 0.694 + Math.sin(ripplePhase * Math.PI * 2 + r) * 0.004;
      ring.material.opacity = (t >= 25.4 ? 0.75 : 0.15) * (1 - rp);
    }
    if (refs.gaugeLiquid) {
      // Rises following hero effort during L5 (31.24 - 36.55)
      const effortK = ss((t - 31.4) / 3.4) * (1 - 0.18 * ss((t - 35.4) / 1.1));
      refs.gaugeLiquid.scale.y = lerp(0.18, 0.94, effortK);
    }

    // 3. Set C animations (statue heart, hero growing heart, pulsing lamps, clouds, walkers, leaves)
    if (refs.statueHeartC) {
      refs.statueHeartC.scale.setScalar(refs.statueHeartC.userData.baseScale * turboScale);
    }
    if (refs.heroHeartC) {
      const growK = ss((t - 37.44) / (43.0 - 37.44));
      const baseH = lerp(0.45, 0.85, growK);
      const jogZ = lerp(3.4, 0.45, ss(clamp01((t - 37.44) / (40.6 - 37.44))));
      refs.heroHeartC.position.set(-0.68, 1.38 + Math.sin(t * 2.6) * 0.03, jogZ);
      refs.heroHeartC.scale.setScalar(baseH * turboScale);
      refs.heroHeartC.rotation.y = t * 0.65;
    }
    for (let l = 0; l < refs.parkLampsC.length; l++) {
      refs.parkLampsC[l].material.emissiveIntensity = 0.45 + 1.35 * turboWave;
    }
    for (let c = 0; c < refs.cloudsC.length; c++) {
      const cl = refs.cloudsC[c];
      cl.position.x = cl.userData.bx + ((t * cl.userData.speed) % 14) - 2.0;
    }
    for (let w = 0; w < refs.bgWalkersC.length; w++) {
      const wk = refs.bgWalkersC[w];
      const cfg = wk.userData.walkCfg;
      const span = cfg.endX - cfg.startX;
      const cycle = ((t * cfg.speed + cfg.phase) % 2);
      const u = cycle <= 1 ? cycle : 2 - cycle;
      wk.position.set(cfg.startX + span * u, 0, cfg.z);
      wk.rotation.y = (cycle <= 1 ? 1 : -1) * (span >= 0 ? Math.PI / 2 : -Math.PI / 2);
      const stepOsc = Math.sin(t * 5.2 + cfg.phase);
      wk.userData.legL.rotation.x = stepOsc * 0.42;
      wk.userData.legR.rotation.x = -stepOsc * 0.42;
      wk.userData.armL.rotation.x = -stepOsc * 0.32;
      wk.userData.armR.rotation.x = stepOsc * 0.32;
    }
    for (let lf = 0; lf < refs.fallingLeavesC.length; lf++) {
      const leaf = refs.fallingLeavesC[lf];
      const ud = leaf.userData;
      const drop = (t * ud.fallSpeed + ud.phase) % 3.0;
      leaf.position.y = 3.1 - drop;
      leaf.position.x = ud.bx + Math.sin(t * 1.6 + ud.phase) * ud.swayAmp;
      leaf.rotation.set(t * 1.4 + ud.phase, t * 1.1, Math.sin(t * 2 + ud.phase) * 0.6);
    }

    // 4. Set D animations (giant heart statue, sunset clouds, floating fading coins in L9)
    if (refs.statueHeartD) {
      refs.statueHeartD.scale.setScalar(refs.statueHeartD.userData.baseScale * turboScale);
    }
    for (let c = 0; c < refs.cloudsD.length; c++) {
      const cl = refs.cloudsD[c];
      cl.position.x = cl.userData.bx + t * cl.userData.speed * 0.35;
    }
    const coinFloatK = ss((t - 54.9) / 4.2);
    for (let cn = 0; cn < refs.coinsD.length; cn++) {
      const coin = refs.coinsD[cn];
      const ud = coin.userData;
      coin.position.y = ud.by + coinFloatK * (0.65 + ud.liftRate * 1.45) + Math.sin(t * 1.4 + ud.phase) * 0.03 * coinFloatK;
      coin.position.x = ud.bx + coinFloatK * 0.55;
      coin.rotation.y = ud.bry + coinFloatK * 0.85;
      coin.rotation.z = ud.brz + Math.sin(t * 1.2 + ud.phase) * 0.14 * coinFloatK;
      coin.material.opacity = lerp(1.0, 0.25, coinFloatK);
    }

    // 5. Hero pose, expressions, camera, and DOM cards
    updateHeroChoreography(t, turboWave);
    updateHeroExpression(t);
    evaluateCamera(t);
    updateCards(t);
  }

  function recordFrame(tt) {
    applyFrame(tt + TOFF);
  }

  function update(dt, elapsed) {
    if (Number.isFinite(elapsed)) {
      applyFrame((elapsed % TOTAL) + TOFF);
    }
  }

  // Initialize deterministic frame 0
  applyFrame(0);

  return { group: root, recordFrame, update };
}
