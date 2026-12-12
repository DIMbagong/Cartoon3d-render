import * as THREE from 'three';
import {
  PALETTE,
  makeMat,
  roundedBox,
  contactShadow,
  makeLabelPlate,
  makeHero
} from './kit.js';

export function buildScene() {
  const TOTAL = 59.94;
  const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');

  // --- BLOCKOUT & STRUCTURAL: Root and Set Groups ---
  const group = new THREE.Group();
  const gA = new THREE.Group();
  const gB = new THREE.Group();
  const gC = new THREE.Group();
  const gD = new THREE.Group();

  gA.position.set(0, 0, 0);
  gB.position.set(120, 0, 0);
  gC.position.set(240, 0, 0);
  gD.position.set(360, 0, 0);

  group.add(gA, gB, gC, gD);

  // --- DETERMINISTIC PRNG ---
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20261212);

  // --- MATH & SCENE HELPERS ---
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, t) => {
    const x = clamp((t - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const mat = makeMat;

  function addBox(parent, w, h, d, x, y, z, color, kind = 'wood', r = 0.04) {
    const geo = roundedBox(w, h, d, r, 3);
    const mesh = new THREE.Mesh(geo, mat(kind, color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addBall(parent, radius, x, y, z, color, kind = 'toy', seg = 24) {
    const geo = new THREE.SphereGeometry(radius, seg, seg);
    const mesh = new THREE.Mesh(geo, mat(kind, color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCyl(parent, rTop, rBot, h, x, y, z, color, kind = 'wood', seg = 24) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, seg);
    const mesh = new THREE.Mesh(geo, mat(kind, color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeBreadLoaf(parent, x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const body = addBox(g, 0.34, 0.14, 0.18, 0, 0.07, 0, '#D9A05B', 'toy', 0.06);
    body.scale.set(1, 0.9, 1);
    for (let i = -1; i <= 1; i++) {
      const score = addBox(g, 0.025, 0.02, 0.13, i * 0.08, 0.135, 0, '#B57B38', 'toy', 0.01);
      score.rotation.y = 0.25;
    }
    parent.add(g);
    return g;
  }

  function makeTree(parent, x, y, z, scale = 1, leafColor = PALETTE.sage) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    addCyl(g, 0.14, 0.22, 1.3, 0, 0.65, 0, '#7B5438', 'wood', 20);
    addBall(g, 0.78, 0, 1.65, 0, leafColor, 'toy', 24);
    addBall(g, 0.56, -0.45, 1.45, 0.25, '#7E997A', 'toy', 20);
    addBall(g, 0.52, 0.48, 1.5, -0.2, '#9BB597', 'toy', 20);
    parent.add(g);
    return g;
  }

  function makeStreetLamp(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    addCyl(g, 0.08, 0.14, 0.35, 0, 0.175, 0, '#363B42', 'metal', 20);
    addCyl(g, 0.045, 0.06, 2.55, 0, 1.55, 0, '#363B42', 'metal', 20);
    addBox(g, 0.32, 0.06, 0.32, 0, 2.84, 0, '#2B3036', 'metal', 0.02);
    const bulb = new THREE.Mesh(
      roundedBox(0.24, 0.28, 0.24, 0.04, 2),
      new THREE.MeshStandardMaterial({
        color: '#FFF1C1',
        emissive: '#F5C45E',
        emissiveIntensity: 0.65,
        roughness: 0.3
      })
    );
    bulb.position.set(0, 2.98, 0);
    g.add(bulb);
    addBox(g, 0.36, 0.08, 0.36, 0, 3.15, 0, '#2B3036', 'metal', 0.03);
    addCyl(g, 0.02, 0.08, 0.18, 0, 3.26, 0, '#2B3036', 'metal', 20);
    parent.add(g);
    return g;
  }

  function addContact(figGroup, size = 0.75, opacity = 0.32) {
    const sh = contactShadow(size, opacity);
    sh.position.y = 0.005;
    figGroup.add(sh);
    return sh;
  }

  // --- REFS & HERO SPAWNER ---
  const refs = {
    hero: null
  };

  function spawnHero() {
    if (refs.hero && refs.hero.group) {
      group.remove(refs.hero.group);
    }
    const h = makeHero({
      shirt: PALETTE.heroShirt,
      skin: PALETTE.skin,
      hair: PALETTE.hair,
      pants: PALETTE.denim,
      blinkSeed: 7
    });
    addContact(h.group, 0.78, 0.35);
    group.add(h.group);
    refs.hero = h;
    return h;
  }
  spawnHero();

  // ============================================================================
  // SET A: PASAR BASI (x = 0, t = 0.00 - 17.16)
  // ============================================================================
  {
    // 1. Blockout & Ground
    addBox(gA, 14, 0.16, 10, 0, -0.08, 0, '#CBBFA8', 'floor', 0.03);
    const stoneColors = ['#DDD3BE', '#D3C7B0', '#E4DBC8', '#C6B9A1'];
    for (let ix = -6; ix <= 6; ix++) {
      for (let iz = -4; iz <= 4; iz++) {
        if ((ix + iz) % 2 === 0 || rng() > 0.45) {
          const sw = 0.62 + rng() * 0.28;
          const sd = 0.46 + rng() * 0.24;
          const ox = (rng() - 0.5) * 0.22;
          const oz = (rng() - 0.5) * 0.22;
          const col = stoneColors[Math.floor(rng() * stoneColors.length)];
          addBox(gA, sw, 0.05, sd, ix * 0.95 + ox, 0.015, iz * 0.95 + oz, col, 'floor', 0.02);
        }
      }
    }

    // 2. Main Market Stall at (1.8, 0, -1.8)
    const stallA = new THREE.Group();
    stallA.position.set(1.8, 0, -1.8);
    gA.add(stallA);

    // Counter & Posts
    addBox(stallA, 2.4, 1.05, 0.9, 0, 0.525, 0, '#9C6B4E', 'wood', 0.04);
    addBox(stallA, 2.52, 0.08, 1.02, 0, 1.06, 0, '#B3805E', 'wood', 0.03);
    const postPos = [
      [-1.12, 1.35, -0.38],
      [1.12, 1.35, -0.38],
      [-1.12, 1.18, 0.38],
      [1.12, 1.18, 0.38]
    ];
    postPos.forEach(([px, py, pz]) => {
      addBox(stallA, 0.11, py * 2, 0.11, px, py, pz, '#7D5338', 'wood', 0.025);
    });

    // Striped Awning (7 strips alternating emerald green & cream, tilted rotX -0.28)
    const awningG = new THREE.Group();
    awningG.position.set(0, 2.48, 0.12);
    awningG.rotation.x = -0.28;
    stallA.add(awningG);
    const stripW = 2.66 / 7;
    for (let i = 0; i < 7; i++) {
      const col = i % 2 === 0 ? '#2E7D4F' : PALETTE.cream;
      const sx = -1.33 + stripW * (i + 0.5);
      addBox(awningG, stripW - 0.006, 0.06, 1.48, sx, 0, 0.25, col, 'cloth', 0.02);
      // Scalloped front valance drop
      addCyl(awningG, stripW * 0.48, stripW * 0.48, 0.06, sx, -0.04, 0.98, col, 'cloth', 20);
    }
    // Gold trim beam under awning
    addBox(stallA, 2.58, 0.07, 0.08, 0, 2.26, 0.88, '#E9B44C', 'metal', 0.02);

    // Crates on Counter: Bread, Eggs, Veggies
    // Bread Crate
    const crateBread = new THREE.Group();
    crateBread.position.set(-0.72, 1.1, 0.06);
    crateBread.rotation.x = 0.14;
    stallA.add(crateBread);
    addBox(crateBread, 0.68, 0.16, 0.54, 0, 0.08, 0, '#B88456', 'wood', 0.02);
    makeBreadLoaf(crateBread, -0.14, 0.13, -0.06, 0.2);
    makeBreadLoaf(crateBread, 0.15, 0.13, 0.05, -0.15);
    makeBreadLoaf(crateBread, 0.0, 0.22, -0.02, 0.05);
    const plateRoti = makeLabelPlate('ROTI', { w: 0.42, h: 0.16, bg: '#17663C', ink: '#F4F1EA' });
    plateRoti.position.set(0, 0.08, 0.285);
    crateBread.add(plateRoti);

    // Egg Crate
    const crateEgg = new THREE.Group();
    crateEgg.position.set(0.02, 1.1, 0.08);
    crateEgg.rotation.x = 0.14;
    stallA.add(crateEgg);
    addBox(crateEgg, 0.64, 0.16, 0.52, 0, 0.08, 0, '#B88456', 'wood', 0.02);
    for (let ex = -1; ex <= 1; ex++) {
      for (let ez = -1; ez <= 1; ez++) {
        const egg = addBall(crateEgg, 0.065, ex * 0.16, 0.17, ez * 0.13, '#F6EFE2', 'toy', 20);
        egg.scale.set(0.88, 1.18, 0.88);
      }
    }
    const plateTelur = makeLabelPlate('TELUR', { w: 0.44, h: 0.16, bg: '#E9B44C', ink: '#181A20' });
    plateTelur.position.set(0, 0.08, 0.275);
    crateEgg.add(plateTelur);

    // Veggie Crate (right)
    const crateVeg = new THREE.Group();
    crateVeg.position.set(0.74, 1.1, 0.06);
    crateVeg.rotation.x = 0.14;
    stallA.add(crateVeg);
    addBox(crateVeg, 0.62, 0.16, 0.52, 0, 0.08, 0, '#B88456', 'wood', 0.02);
    for (let vx = -1; vx <= 1; vx++) {
      addBall(crateVeg, 0.08, vx * 0.16, 0.17, -0.08, '#D95D39', 'toy', 20);
      addBall(crateVeg, 0.085, vx * 0.15, 0.17, 0.1, '#5D8C4A', 'toy', 20);
    }

    // Hanging 30 HARI Calendar on Right Post
    const calendarA = new THREE.Group();
    calendarA.position.set(1.16, 1.65, 0.52);
    calendarA.rotation.y = -0.18;
    stallA.add(calendarA);
    refs.calendarA = calendarA;

    addBox(calendarA, 0.62, 0.8, 0.04, 0, 0, 0, PALETTE.cream, 'wall', 0.02);
    addBox(calendarA, 0.64, 0.08, 0.055, 0, 0.38, 0.005, '#B3402E', 'metal', 0.02);
    // Binder rings
    addCyl(calendarA, 0.022, 0.022, 0.07, -0.18, 0.42, 0.01, '#4A4E54', 'metal', 16);
    addCyl(calendarA, 0.022, 0.022, 0.07, 0.18, 0.42, 0.01, '#4A4E54', 'metal', 16);

    const plateCal = makeLabelPlate('30 HARI', { w: 0.54, h: 0.19, bg: '#17663C', ink: '#E9B44C' });
    plateCal.position.set(0, 0.22, 0.025);
    calendarA.add(plateCal);

    // Mini grid dots + red ring on day 30
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const dx = -0.18 + col * 0.09;
        const dy = 0.04 - row * 0.1;
        addBox(calendarA, 0.055, 0.055, 0.012, dx, dy, 0.024, '#D9D0C1', 'wall', 0.005);
      }
    }
    const redRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.013, 14, 24),
      mat('toy', '#B3402E')
    );
    redRing.position.set(0.18, -0.26, 0.035);
    calendarA.add(redRing);

    // 3. GIANT WILTING BANKNOTE (refs.giantNoteA) at (-0.55, 1.05, 1.15) rotY 0.35
    const giantNoteA = new THREE.Group();
    giantNoteA.position.set(-0.55, 1.05, 1.15);
    giantNoteA.rotation.y = 0.35;
    gA.add(giantNoteA);
    refs.giantNoteA = giantNoteA;

    const noteW = 1.15;
    const noteH = 1.9;
    const noteGeo = new THREE.PlaneGeometry(noteW, noteH, 20, 14);
    const posAttr = noteGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i); // ranges from -0.95 to +0.95
      const ny = (y + noteH * 0.5) / noteH; // 0 at bottom, 1 at top
      const nx = x / (noteW * 0.5); // -1 to 1

      // Droop forward & touch ground cleanly at bottom edge (pivot y=1.05)
      const droop = Math.pow(1 - ny, 1.75) * 0.58;
      const wave = Math.sin(nx * 2.8 + ny * 3.2) * 0.045;
      const cornerCurl = Math.pow(Math.abs(nx), 2.2) * Math.pow(1 - ny, 1.4) * 0.14;
      const z = droop + wave - cornerCurl;
      // Slight vertical foreshortening so bottom edge rests right on y=0.02
      const yAdj = y + Math.pow(1 - ny, 2.0) * 0.04;
      posAttr.setXYZ(i, x, yAdj, z);
    }
    noteGeo.computeVertexNormals();

    const noteMat = new THREE.MeshStandardMaterial({
      color: '#9DBE8C',
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    const noteMesh = new THREE.Mesh(noteGeo, noteMat);
    noteMesh.castShadow = true;
    noteMesh.receiveShadow = true;
    giantNoteA.add(noteMesh);

    // Decorative border strips & nominal plate on giant banknote
    const topNominal = makeLabelPlate('100.000', { w: 0.56, h: 0.18, bg: '#17663C', ink: '#E9B44C' });
    topNominal.position.set(0, 0.74, 0.035);
    topNominal.rotation.x = -0.08;
    giantNoteA.add(topNominal);

    // Red BASI Stamp Plate tilted rotZ -0.3
    const stampA = makeLabelPlate('BASI', { w: 0.74, h: 0.3, bg: '#B3402E', ink: '#F4F1EA' });
    stampA.position.set(0.04, -0.05, 0.24);
    stampA.rotation.set(-0.34, 0.04, -0.3);
    giantNoteA.add(stampA);
    refs.stampA = stampA;

    // 10 Moss/Mold Discs (#5F7D4F) via PRNG
    const moldA = [];
    for (let m = 0; m < 10; m++) {
      const mx = (rng() - 0.5) * 0.86;
      const my = -0.78 + rng() * 1.45;
      const ny = (my + noteH * 0.5) / noteH;
      const nx = mx / (noteW * 0.5);
      const mz = Math.pow(1 - ny, 1.75) * 0.58 + Math.sin(nx * 2.8 + ny * 3.2) * 0.045 - Math.pow(Math.abs(nx), 2.2) * Math.pow(1 - ny, 1.4) * 0.14 + 0.022;
      const rad = 0.045 + rng() * 0.065;
      const disc = addCyl(giantNoteA, rad, rad * 1.08, 0.014, mx, my, mz, '#5F7D4F', 'toy', 20);
      disc.rotation.x = Math.PI * 0.5 - Math.pow(1 - ny, 1.2) * 0.42;
      moldA.push(disc);
    }
    refs.moldA = moldA;

    // 4. Shopping Basket (refs.basketA) at (-1.9, 0, 1.9) - direct child of gA for pickUp
    const basketA = new THREE.Group();
    basketA.position.set(-1.9, 0, 1.9);
    gA.add(basketA);
    refs.basketA = basketA;

    addBox(basketA, 0.46, 0.24, 0.34, 0, 0.12, 0, '#A87449', 'wood', 0.04);
    addBox(basketA, 0.5, 0.04, 0.38, 0, 0.24, 0, '#8A5B36', 'wood', 0.02);
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.018, 12, 24, Math.PI),
      mat('wood', '#7D5338')
    );
    handle.position.set(0, 0.24, 0);
    basketA.add(handle);
    makeBreadLoaf(basketA, -0.07, 0.2, 0.02, 0.3);
    addBall(basketA, 0.06, 0.12, 0.24, -0.05, '#F6EFE2', 'toy', 20);
    addBall(basketA, 0.06, 0.13, 0.24, 0.07, '#F6EFE2', 'toy', 20);

    // 5. NPCs in Set A (Seller + 3 Panic Shoppers)
    const sellerA = makeHero({
      shirt: PALETTE.sage,
      skin: '#DFAA8B',
      hair: '#3A2A22',
      pants: '#4E5B52',
      blinkSeed: 19
    });
    sellerA.group.position.set(1.8, 0, -2.6);
    addContact(sellerA.group, 0.72, 0.3);
    gA.add(sellerA.group);
    refs.sellerA = sellerA;

    const shopperConfigsA = [
      { pos: [-2.8, 0, -0.4], rotY: 0.75, shirt: PALETTE.denim, hair: '#2E231D', seed: 31 },
      { pos: [3.3, 0, 0.9], rotY: -0.95, shirt: PALETTE.cream, hair: '#5A3E2B', seed: 43 },
      { pos: [-3.2, 0, 2.0], rotY: 1.15, shirt: '#A8483B', hair: '#3B2B23', seed: 57 }
    ];
    refs.shoppersA = shopperConfigsA.map((cfg) => {
      const npc = makeHero({
        shirt: cfg.shirt,
        skin: PALETTE.skin,
        hair: cfg.hair,
        pants: '#4B5563',
        blinkSeed: cfg.seed
      });
      npc.group.position.set(...cfg.pos);
      npc.group.rotation.y = cfg.rotY;
      addContact(npc.group, 0.7, 0.3);
      // Small hand basket attached to right hand / forearm
      const miniB = new THREE.Group();
      addBox(miniB, 0.28, 0.16, 0.22, 0, -0.1, 0.06, '#A87449', 'wood', 0.03);
      makeBreadLoaf(miniB, 0, -0.02, 0.06, 0.2);
      if (npc.parts && npc.parts.handR) {
        npc.parts.handR.add(miniB);
      } else {
        miniB.position.set(0.32, 0.85, 0.25);
        npc.group.add(miniB);
      }
      gA.add(npc.group);
      return npc;
    });

    // 6. Background Houses, Trees, Side Stall, Lamps & Ambient Dressing (12+ items)
    const houseSpecs = [
      { x: -4.2, z: -4.8, w: 2.5, h: 2.3, d: 2.1, rotY: 0.12 },
      { x: 0.2, z: -5.1, w: 2.8, h: 2.6, d: 2.3, rotY: -0.06 },
      { x: 4.5, z: -4.7, w: 2.4, h: 2.2, d: 2.0, rotY: -0.16 }
    ];
    houseSpecs.forEach((hs) => {
      const hg = new THREE.Group();
      hg.position.set(hs.x, 0, hs.z);
      hg.rotation.y = hs.rotY;
      addBox(hg, hs.w, hs.h, hs.d, 0, hs.h * 0.5, 0, PALETTE.cream, 'wall', 0.06);
      // Gable roof prism via rotated cylinder (3 sides)
      const roofGeo = new THREE.ConeGeometry(hs.w * 0.78, hs.w * 0.52, 4);
      const roof = new THREE.Mesh(roofGeo, mat('wood', '#9E5B3C'));
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1, 1, (hs.d + 0.3) / hs.w);
      roof.position.set(0, hs.h + hs.w * 0.26, 0);
      roof.castShadow = true;
      roof.receiveShadow = true;
      hg.add(roof);
      // Door & windows
      addBox(hg, 0.56, 1.05, 0.08, -0.45, 0.525, hs.d * 0.5 + 0.02, '#7D5338', 'wood', 0.02);
      addBox(hg, 0.48, 0.48, 0.08, 0.48, 1.28, hs.d * 0.5 + 0.02, '#6C8496', 'metal', 0.02);
      gA.add(hg);
    });

    // 4 Sage Trees & Bushes
    makeTree(gA, -5.6, 0, -2.8, 1.15, PALETTE.sage);
    makeTree(gA, -2.1, 0, -4.4, 0.95, '#7E997A');
    makeTree(gA, 2.6, 0, -4.3, 1.05, PALETTE.sage);
    makeTree(gA, 5.5, 0, -2.4, 1.1, '#849E80');

    // Bushes & flower pots (dressing)
    addBall(gA, 0.48, -4.8, 0.35, -1.2, '#6E8C69', 'toy', 20);
    addBall(gA, 0.42, 4.9, 0.3, -1.1, '#6E8C69', 'toy', 20);
    addCyl(gA, 0.22, 0.16, 0.28, 3.25, 0.14, -1.4, '#B86446', 'wall', 20);
    addBall(gA, 0.24, 3.25, 0.36, -1.4, '#7E997A', 'toy', 20);

    // Small Left Veggie Cart & Wooden Barrels
    addBox(gA, 1.35, 0.85, 0.75, -4.4, 0.425, 0.6, '#9C6B4E', 'wood', 0.04);
    addBox(gA, 0.52, 0.14, 0.44, -4.65, 0.92, 0.6, '#B88456', 'wood', 0.02);
    addBox(gA, 0.52, 0.14, 0.44, -4.1, 0.92, 0.6, '#B88456', 'wood', 0.02);
    addCyl(gA, 0.26, 0.24, 0.62, 3.35, 0.31, -2.1, '#8A5B36', 'wood', 20);
    addCyl(gA, 0.24, 0.22, 0.55, 3.85, 0.275, -1.9, '#9C6B4E', 'wood', 20);

    // Street Lamps
    makeStreetLamp(gA, -2.9, 0, -2.4);
    makeStreetLamp(gA, 4.1, 0, -1.9);

    // Ambient 1: 24 Floating Calendar Leaves (refs.leavesA)
    const leavesA = [];
    const leafGeo = new THREE.PlaneGeometry(0.14, 0.18);
    const leafMat = new THREE.MeshStandardMaterial({
      color: PALETTE.cream,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 24; i++) {
      const lf = new THREE.Mesh(leafGeo, leafMat);
      const bx = (rng() - 0.5) * 9.5;
      const by = 0.8 + rng() * 3.2;
      const bz = -2.5 + rng() * 5.0;
      lf.position.set(bx, by, bz);
      lf.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      lf.userData = {
        bx,
        by,
        bz,
        phase: rng() * Math.PI * 2,
        speed: 0.6 + rng() * 0.9
      };
      gA.add(lf);
      leavesA.push(lf);
    }
    refs.leavesA = leavesA;

    // Ambient 2: Clay Bird (refs.birdA)
    const birdA = new THREE.Group();
    birdA.position.set(-3.5, 3.6, -2.2);
    addBall(birdA, 0.11, 0, 0, 0, '#E9B44C', 'toy', 20);
    addBall(birdA, 0.075, 0.09, 0.05, 0, '#F4F1EA', 'toy', 20);
    const wingL = addBox(birdA, 0.08, 0.02, 0.18, 0, 0.02, 0.11, '#D95D39', 'toy', 0.01);
    const wingR = addBox(birdA, 0.08, 0.02, 0.18, 0, 0.02, -0.11, '#D95D39', 'toy', 0.01);
    birdA.userData = { wingL, wingR };
    gA.add(birdA);
    refs.birdA = birdA;
  }

  // ============================================================================
  // SET B: BUKTI NYATA WORGL + SHENZHEN (x = 120, t = 17.16 - 31.57)
  // ============================================================================
  {
    // 1. Cool Plaza Floor 14x10
    addBox(gB, 14, 0.16, 10, 0, -0.08, 0, '#D4CFC5', 'floor', 0.03);
    for (let ix = -5; ix <= 5; ix += 2) {
      for (let iz = -3; iz <= 3; iz += 2) {
        addBox(gB, 1.75, 0.02, 1.75, ix, 0.005, iz, '#DFDBD2', 'floor', 0.02);
      }
    }

    // 2. Left Zone: Worgl 1932 Town Hall Stamp Desk (refs.stampDeskB) at (-2.2, 0, -1.2)
    const stampDeskB = new THREE.Group();
    stampDeskB.position.set(-2.2, 0, -1.2);
    gB.add(stampDeskB);
    refs.stampDeskB = stampDeskB;

    addBox(stampDeskB, 2.3, 0.96, 1.05, 0, 0.48, 0, '#8A5B36', 'wood', 0.04);
    addBox(stampDeskB, 2.42, 0.08, 1.16, 0, 0.98, 0, '#A87449', 'wood', 0.03);

    // Front Plate 'WORGL 1932'
    const plateWorgl = makeLabelPlate('WORGL 1932', { w: 1.28, h: 0.34, bg: '#17663C', ink: '#E9B44C' });
    plateWorgl.position.set(0, 0.52, 0.54);
    stampDeskB.add(plateWorgl);

    // Side Post + '-1%/BULAN' Plate
    addBox(stampDeskB, 0.1, 2.1, 0.1, -1.08, 1.05, 0.38, '#7D5338', 'wood', 0.02);
    const platePct = makeLabelPlate('-1%/BULAN', { w: 1.02, h: 0.28, bg: '#B3402E', ink: '#F4F1EA' });
    platePct.position.set(-1.08, 1.88, 0.45);
    stampDeskB.add(platePct);

    // Worgl Scrip Sheet with 12-Box Stamp Grid (4x3) on top of desk (refs.scripB)
    const scripB = new THREE.Group();
    scripB.position.set(-0.15, 1.03, 0.12);
    stampDeskB.add(scripB);
    refs.scripB = scripB;

    addBox(scripB, 0.92, 0.015, 0.66, 0, 0, 0, '#E9E2D0', 'wall', 0.005);
    // 4 columns x 3 rows = 12 stamp grid boxes
    const gridBoxesB = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const gx = -0.3 + c * 0.2;
        const gz = -0.18 + r * 0.18;
        const cell = addBox(scripB, 0.17, 0.012, 0.14, gx, 0.012, gz, '#C9BFA8', 'wall', 0.004);
        // First 4 boxes already stamped emerald
        if (r === 0) {
          addCyl(scripB, 0.048, 0.048, 0.01, gx, 0.02, gz, '#17663C', 'toy', 20);
        }
        gridBoxesB.push(cell);
      }
    }
    scripB.userData = { gridBoxesB };

    // Giant Wooden Stamp Tool on Rear Hinge Pivot (refs.stampToolB)
    const stampToolB = new THREE.Group();
    stampToolB.position.set(0.35, 1.04, -0.32);
    stampToolB.rotation.x = -0.45; // Raised ready to stamp down
    stampDeskB.add(stampToolB);
    refs.stampToolB = stampToolB;

    // Lever arm & giant stamp head + handle
    addBox(stampToolB, 0.1, 0.08, 0.56, 0, 0.18, 0.24, '#7D5338', 'wood', 0.02);
    addCyl(stampToolB, 0.22, 0.24, 0.14, 0, 0.11, 0.48, '#B3402E', 'toy', 24);
    addCyl(stampToolB, 0.25, 0.25, 0.04, 0, 0.03, 0.48, '#17663C', 'metal', 24);
    addCyl(stampToolB, 0.07, 0.09, 0.36, 0, 0.36, 0.48, '#9C6B4E', 'wood', 20);
    addBall(stampToolB, 0.12, 0, 0.56, 0.48, '#E9B44C', 'toy', 20);

    // Officer NPC behind desk (-2.2, 0, -2.1)
    const officerB = makeHero({
      shirt: '#17663C',
      skin: PALETTE.skin,
      hair: '#3E2D24',
      pants: '#2B343B',
      blinkSeed: 61
    });
    officerB.group.position.set(-2.2, 0, -2.1);
    addContact(officerB.group, 0.72, 0.3);
    gB.add(officerB.group);
    refs.officerB = officerB;

    // 3 Queue NPCs holding small scrip notes (refs.queueB)
    const queueSpecs = [
      { pos: [-3.6, 0, 0.6], rotY: 2.6, shirt: PALETTE.cream, seed: 71 },
      { pos: [-2.4, 0, 1.1], rotY: 2.95, shirt: PALETTE.denim, seed: 83 },
      { pos: [-1.2, 0, 0.7], rotY: -2.65, shirt: PALETTE.sage, seed: 97 }
    ];
    refs.queueB = queueSpecs.map((q) => {
      const npc = makeHero({
        shirt: q.shirt,
        skin: '#E3B193',
        hair: '#4A3428',
        pants: '#465261',
        blinkSeed: q.seed
      });
      npc.group.position.set(...q.pos);
      npc.group.rotation.y = q.rotY;
      addContact(npc.group, 0.7, 0.3);
      const smallNote = addBox(npc.group, 0.22, 0.015, 0.14, 0.22, 0.96, 0.28, '#9DBE8C', 'wall', 0.004);
      smallNote.rotation.x = 0.2;
      gB.add(npc.group);
      return npc;
    });

    // 3. Right Zone: Giant Smartphone Shenzhen 2020 (refs.phoneB) at (2.6, 0, -1.4) rotY -0.25
    const phoneB = new THREE.Group();
    phoneB.position.set(2.6, 0, -1.4);
    phoneB.rotation.y = -0.25;
    gB.add(phoneB);
    refs.phoneB = phoneB;

    // Phone Plinth & Body (1.25 x 2.5 x 0.14 dark roundedBox)
    addBox(phoneB, 1.55, 0.18, 0.65, 0, 0.09, 0, '#4B525C', 'metal', 0.04);
    addBox(phoneB, 1.25, 2.5, 0.14, 0, 1.42, 0, '#1E242B', 'metal', 0.08);

    // Light Blue Emissive Screen Plane
    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.11, 2.32),
      new THREE.MeshStandardMaterial({
        color: '#88C9F2',
        emissive: '#4DA6E8',
        emissiveIntensity: 0.55,
        roughness: 0.25
      })
    );
    screenMesh.position.set(0, 1.42, 0.074);
    phoneB.add(screenMesh);

    // '200 YUAN' & '7 HARI' Plates attached to Screen
    const plateYuan = makeLabelPlate('200 YUAN', { w: 0.92, h: 0.32, bg: '#B3402E', ink: '#F4F1EA' });
    plateYuan.position.set(0, 1.78, 0.09);
    phoneB.add(plateYuan);

    const plate7Hari = makeLabelPlate('7 HARI', { w: 0.84, h: 0.28, bg: '#17663C', ink: '#E9B44C' });
    plate7Hari.position.set(0, 1.28, 0.09);
    phoneB.add(plate7Hari);

    // 8 Floating Digital Gold Coins around Phone (refs.digiCoinsB)
    const digiCoinsB = [];
    for (let c = 0; c < 8; c++) {
      const ang = (c / 8) * Math.PI * 2;
      const rad = 0.95 + (c % 2) * 0.25;
      const cx = Math.cos(ang) * rad;
      const cy = 1.15 + Math.sin(ang * 2) * 0.65;
      const cz = Math.sin(ang) * 0.45 + 0.25;
      const coin = addCyl(phoneB, 0.13, 0.13, 0.035, cx, cy, cz, '#E9B44C', 'metal', 24);
      coin.rotation.x = Math.PI * 0.5;
      coin.userData = { ang, rad, baseY: cy, phase: c * 0.78 };
      digiCoinsB.push(coin);
    }
    refs.digiCoinsB = digiCoinsB;

    // 4. Town Hall Building with Clock Tower (z = -4.6), Trees, Lamps, Emerald Flags
    const hallG = new THREE.Group();
    hallG.position.set(0, 0, -4.6);
    gB.add(hallG);

    addBox(hallG, 5.4, 2.7, 2.2, 0, 1.35, 0, PALETTE.cream, 'wall', 0.06);
    // Classical Pediment Roof
    const hallRoofGeo = new THREE.CylinderGeometry(1.65, 1.65, 5.65, 3);
    hallRoofGeo.rotateZ(Math.PI * 0.5);
    const hallRoof = new THREE.Mesh(hallRoofGeo, mat('wood', '#4D6358'));
    hallRoof.position.set(0, 3.1, 0);
    hallG.add(hallRoof);

    // Clock Tower Center
    addBox(hallG, 1.3, 1.6, 1.3, 0, 3.6, 0.1, '#EFECE4', 'wall', 0.05);
    const spireGeo = new THREE.ConeGeometry(0.98, 1.1, 4);
    spireGeo.rotateY(Math.PI * 0.25);
    const spire = new THREE.Mesh(spireGeo, mat('wood', '#17663C'));
    spire.position.set(0, 4.95, 0.1);
    hallG.add(spire);
    // Clock Face
    const clockFace = addCyl(hallG, 0.36, 0.36, 0.06, 0, 3.68, 0.76, '#FFFFFF', 'wall', 24);
    clockFace.rotation.x = Math.PI * 0.5;
    addBox(hallG, 0.03, 0.22, 0.03, 0, 3.76, 0.8, PALETTE.ink, 'metal', 0.01);
    addBox(hallG, 0.18, 0.03, 0.03, 0.08, 3.68, 0.8, PALETTE.ink, 'metal', 0.01);

    // Arched Entrance
    addBox(hallG, 0.9, 1.35, 0.12, 0, 0.675, 1.12, '#6E4930', 'wood', 0.03);

    // 3 Trees & 2 Street Lamps
    makeTree(gB, -5.2, 0, -3.2, 1.05, PALETTE.sage);
    makeTree(gB, 5.1, 0, -3.4, 1.1, '#7E997A');
    makeTree(gB, 0.2, 0, -3.1, 0.85, PALETTE.sage);
    makeStreetLamp(gB, -4.4, 0, -1.8);
    makeStreetLamp(gB, 4.5, 0, -1.8);

    // Small Emerald Flags (refs.flagsB)
    const flagsB = [];
    [-1.85, 1.85].forEach((fx, idx) => {
      const fg = new THREE.Group();
      fg.position.set(fx, 2.75, -3.45);
      addCyl(fg, 0.025, 0.025, 0.85, 0, 0.35, 0, '#E9B44C', 'metal', 16);
      const cloth = addBox(fg, 0.44, 0.28, 0.025, 0.23, 0.62, 0, '#17663C', 'cloth', 0.01);
      fg.userData = { cloth, phase: idx * 1.4 };
      gB.add(fg);
      flagsB.push(fg);
    });
    refs.flagsB = flagsB;
  }

  // __PART2__
// ============================================================================
// SET C: HALAMAN RUMAH + CELENGAN RETAK + KOIN EMAS MELELEH (31.57 - 50.59s)
// ============================================================================
{
  // --- 1. BLOCKOUT & STRUCTURAL: Lantai, Jalan Batu, Rumput, Rumah & Pagar ---
  addBox(gC, 14, 0.24, 10, 0, -0.12, 0, 0xCDBFA5, 'stone', 0.02);
  addBox(gC, 14, 0.28, 3.2, 0, -0.10, -4.1, 0x8FA88B, 'clay', 0.03);
  for (let i = 0; i < 7; i++) {
    const sx = -4.2 + i * 1.4 + (rng() - 0.5) * 0.15;
    const sz = 1.9 + (rng() - 0.5) * 0.35;
    addBox(gC, 1.05, 0.06, 0.72, sx, 0.02, sz, 0xA89E8E, 'stone', 0.03);
  }

  // Rumah krem kiri belakang
  const houseC = new THREE.Group();
  houseC.position.set(-3.6, 0, -3.4);
  gC.add(houseC);
  addBox(houseC, 3.6, 0.22, 2.8, 0, 0.11, 0, 0x9C9283, 'stone', 0.03);
  addBox(houseC, 3.3, 2.1, 2.5, 0, 1.25, 0, 0xF4F1EA, 'clay', 0.05);
  // Atap segitiga cokelat (prisma 3 sisi via CylinderGeometry seg=3)
  const roofGeo = new THREE.CylinderGeometry(0.05, 2.45, 1.35, 4);
  const roofMesh = new THREE.Mesh(roofGeo, makeMat('wood', '#7A4B32'));
  roofMesh.position.set(0, 2.95, 0);
  roofMesh.rotation.y = Math.PI * 0.25;
  roofMesh.scale.set(1.18, 1.0, 0.92);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  houseC.add(roofMesh);
  // Pintu & jendela
  addBox(houseC, 0.68, 1.35, 0.12, -0.65, 0.88, 1.26, 0x9C6B4E, 'wood', 0.02);
  addBall(houseC, 0.045, -0.42, 0.86, 1.34, 0xE9B44C, 'metal', 12);
  addBox(houseC, 0.72, 0.68, 0.12, 0.68, 1.35, 1.26, 0x4A6583, 'glass', 0.02);
  addBox(houseC, 0.80, 0.08, 0.16, 0.68, 0.98, 1.27, 0x9C6B4E, 'wood', 0.02);

  // Pagar kayu rendah
  for (let i = 0; i < 8; i++) {
    const fx = -5.6 + i * 0.75;
    addBox(gC, 0.11, 0.68, 0.11, fx, 0.34, -2.05, 0x9C6B4E, 'wood', 0.02);
  }
  addBox(gC, 5.5, 0.08, 0.07, -3.0, 0.52, -2.05, 0x8B5E3C, 'wood', 0.02);
  addBox(gC, 5.5, 0.08, 0.07, -3.0, 0.25, -2.05, 0x8B5E3C, 'wood', 0.02);

  // --- 2. FORM, MATERIAL & SURFACE: CELENGAN AYAM RAKSASA RETAK ---
  const piggyC = new THREE.Group();
  piggyC.position.set(-1.9, 0, -0.9);
  piggyC.rotation.y = 0.35;
  gC.add(piggyC);
  refs.piggyC = piggyC;

  // Alas batu + plat 'CELENGAN'
  addBox(piggyC, 2.25, 0.16, 1.75, 0, 0.08, 0, 0xB8AE9E, 'stone', 0.04);
  const csPiggy = contactShadow(2.1, 1.6);
  csPiggy.position.y = 0.005;
  piggyC.add(csPiggy);

  const piggyPlate = makeLabelPlate('CELENGAN', {
    title: 'TABUNGAN',
    w: 1.35,
    h: 0.38,
    bg: '#17663C',
    ink: '#F4F1EA'
  });
  piggyPlate.position.set(0, 0.20, 0.92);
  piggyPlate.rotation.x = -0.25;
  piggyC.add(piggyPlate);

  // 4 kaki silinder pendek
  const legCoords = [
    [-0.45, 0.28, 0.36],
    [0.45, 0.28, 0.36],
    [-0.45, 0.28, -0.36],
    [0.45, 0.28, -0.36]
  ];
  for (let i = 0; i < legCoords.length; i++) {
    const [lx, ly, lz] = legCoords[i];
    addCyl(piggyC, 0.14, 0.16, 0.28, lx, ly, lz, 0xDC8E97, 'clay', 16);
  }

  // Badan bola pipih merah muda #E8A0A8 skala (1.15, 0.95, 0.95) radius 0.85
  const pigBody = addBall(piggyC, 0.85, 0, 1.02, 0, 0xE8A0A8, 'clay', 28);
  pigBody.scale.set(1.15, 0.95, 0.95);

  // Jambul ayam kecil merah & ekor kerucut agar siluet "celengan ayam" khas
  addBall(piggyC, 0.13, 0.62, 1.74, 0, 0xB3402E, 'clay', 16);
  addBall(piggyC, 0.10, 0.45, 1.78, 0, 0xB3402E, 'clay', 14);
  const tailCone = addCyl(piggyC, 0.02, 0.18, 0.34, -0.98, 1.24, 0, 0xDC8E97, 'clay', 14);
  tailCone.rotation.z = 0.85;

  // Moncong silinder + lubang hidung
  const snout = addCyl(piggyC, 0.25, 0.28, 0.26, 0.98, 0.98, 0, 0xF2B5BC, 'clay', 20);
  snout.rotation.z = -Math.PI * 0.5;
  addBall(piggyC, 0.035, 1.11, 1.02, 0.09, 0x5C2E35, 'clay', 10);
  addBall(piggyC, 0.035, 1.11, 1.02, -0.09, 0x5C2E35, 'clay', 10);

  // 2 telinga kerucut
  const earL = addCyl(piggyC, 0.02, 0.17, 0.30, 0.56, 1.66, 0.34, 0xDC8E97, 'clay', 14);
  earL.rotation.set(0.28, 0, -0.25);
  const earR = addCyl(piggyC, 0.02, 0.17, 0.30, 0.56, 1.66, -0.34, 0xDC8E97, 'clay', 14);
  earR.rotation.set(-0.28, 0, -0.25);

  // Mata bola kecil
  addBall(piggyC, 0.055, 0.74, 1.26, 0.44, 0x1E1E1E, 'toy', 12);
  addBall(piggyC, 0.055, 0.74, 1.26, -0.44, 0x1E1E1E, 'toy', 12);

  // Lubang koin kotak gelap di punggung
  addBox(piggyC, 0.48, 0.08, 0.11, -0.05, 1.81, 0, 0x2B1D1F, 'metal', 0.01);

  // Garis retak: 5 strip tipis gelap miring di badan
  refs.cracksC = [];
  const crackSpecs = [
    [0.12, 1.26, 0.76, 0.42, 0.035, 0.55],
    [-0.08, 1.02, 0.78, 0.38, 0.032, -0.62],
    [0.14, 0.80, 0.75, 0.36, 0.032, 0.48],
    [-0.25, 1.18, 0.74, 0.34, 0.030, -0.45],
    [0.32, 1.08, 0.74, 0.30, 0.028, 0.70]
  ];
  for (let i = 0; i < crackSpecs.length; i++) {
    const [cx, cy, cz, cw, ch, rotZ] = crackSpecs[i];
    const crack = addBox(piggyC, cw, ch, 0.06, cx, cy, cz, 0x3A2326, 'stone', 0.005);
    crack.rotation.z = rotZ;
    crack.rotation.y = 0.18;
    refs.cracksC.push(crack);
  }

  // 12 silinder emas kecil berserakan di sekitar celengan
  refs.spilledCoinsC = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = 1.05 + rng() * 0.65;
    const scx = -1.9 + Math.cos(ang) * dist;
    const scz = -0.9 + Math.sin(ang) * dist;
    const coin = addCyl(gC, 0.13, 0.13, 0.045, scx, 0.025, scz, 0xE9B44C, 'metal', 18);
    coin.rotation.y = rng() * Math.PI;
    refs.spilledCoinsC.push(coin);
  }

  // --- 3. KOIN EMAS RAKSASA MELELEH + PLAT '1 JUTA' & '970 RIBU' ---
  const meltCoinC = new THREE.Group();
  meltCoinC.position.set(2.1, 0, -1.1);
  meltCoinC.rotation.y = -0.28;
  gC.add(meltCoinC);
  refs.meltCoinC = meltCoinC;

  // Genangan leleh cakram pipih emas radius 1.2 di tanah
  const puddleC = addCyl(meltCoinC, 1.2, 1.24, 0.05, 0, 0.025, 0.05, 0xE9B44C, 'metal', 32);
  puddleC.scale.set(1.08, 1.0, 0.94);
  refs.puddleC = puddleC;

  const csCoin = contactShadow(2.4, 2.1);
  csCoin.position.y = 0.004;
  meltCoinC.add(csCoin);

  // Silinder koin emas raksasa radius 1.05 tebal 0.28 berdiri rotX miring
  const coinBody = addCyl(meltCoinC, 1.05, 1.05, 0.28, 0, 1.02, 0, 0xE9B44C, 'metal', 36);
  coinBody.rotation.x = Math.PI * 0.5 - 0.16;
  // Bingkai dalam koin
  const coinRim = addCyl(meltCoinC, 0.92, 0.92, 0.30, 0, 1.02, 0, 0xD49B35, 'metal', 32);
  coinRim.rotation.x = Math.PI * 0.5 - 0.16;

  // Plat '1 JUTA' menempel muka koin
  const plate1Juta = makeLabelPlate('1 JUTA', {
    title: 'NILAI AWAL',
    w: 1.38,
    h: 0.46,
    bg: '#17663C',
    ink: '#F4F1EA'
  });
  plate1Juta.position.set(0, 1.06, 0.17);
  plate1Juta.rotation.x = -0.16;
  meltCoinC.add(plate1Juta);

  // 3 tetesan leleh bola pipih emas di tepi bawah koin
  const dripSpecs = [
    [-0.45, 0.18, 0.16, 0.16],
    [0.05, 0.14, 0.18, 0.20],
    [0.48, 0.17, 0.15, 0.15]
  ];
  for (let i = 0; i < dripSpecs.length; i++) {
    const [dx, dy, dz, dr] = dripSpecs[i];
    const drip = addBall(meltCoinC, dr, dx, dy, dz, 0xE9B44C, 'metal', 16);
    drip.scale.set(0.85, 1.35, 0.85);
  }

  // Plat tiang '970 RIBU' di (3.6, 0, 0.6)
  const plate970C = new THREE.Group();
  plate970C.position.set(3.6, 0, 0.6);
  plate970C.rotation.y = -0.36;
  gC.add(plate970C);
  refs.plate970C = plate970C;
  addCyl(plate970C, 0.055, 0.07, 1.28, 0, 0.64, 0, 0x9C6B4E, 'wood', 14);
  addBox(plate970C, 0.42, 0.08, 0.42, 0, 0.04, 0, 0x8F8577, 'stone', 0.02);
  const p970 = makeLabelPlate('970 RIBU', {
    title: '1 TAHUN (-3.01%)',
    w: 1.42,
    h: 0.48,
    bg: '#B3402E',
    ink: '#F4F1EA'
  });
  p970.position.set(0, 1.24, 0.05);
  plate970C.add(p970);

  // --- 4. MEJA DOMPET + TUMPUKAN BARANG BORONG (HOARD) ---
  const walletC = new THREE.Group();
  walletC.position.set(0.2, 0, 1.5);
  gC.add(walletC);
  refs.walletC = walletC;
  addBox(walletC, 1.15, 0.08, 0.78, 0, 0.72, 0, 0x9C6B4E, 'wood', 0.02);
  addCyl(walletC, 0.05, 0.05, 0.70, -0.46, 0.35, 0.28, 0x7A5036, 'wood', 12);
  addCyl(walletC, 0.05, 0.05, 0.70, 0.46, 0.35, 0.28, 0x7A5036, 'wood', 12);
  addCyl(walletC, 0.05, 0.05, 0.70, -0.46, 0.35, -0.28, 0x7A5036, 'wood', 12);
  addCyl(walletC, 0.05, 0.05, 0.70, 0.46, 0.35, -0.28, 0x7A5036, 'wood', 12);
  // Dompet kulit + lembaran uang hijau menyembul
  addBox(walletC, 0.34, 0.09, 0.24, -0.22, 0.80, 0.05, 0x6E4229, 'clay', 0.02);
  addBox(walletC, 0.26, 0.02, 0.18, -0.18, 0.85, 0.02, 0x7FB069, 'paper', 0.005);
  // Kalender sobek di atas meja
  addBox(walletC, 0.36, 0.05, 0.30, 0.24, 0.78, -0.02, 0xF4F1EA, 'paper', 0.01);
  addBox(walletC, 0.36, 0.04, 0.07, 0.24, 0.81, -0.13, 0xB3402E, 'clay', 0.01);

  // Tumpukan barang awet hasil borong di (-3.4, 0, 1.2)
  const hoardC = new THREE.Group();
  hoardC.position.set(-3.4, 0, 1.2);
  hoardC.rotation.y = 0.25;
  gC.add(hoardC);
  refs.hoardC = hoardC;
  // Peti beras + plat 'BERAS'
  addBox(hoardC, 1.05, 0.74, 0.82, 0, 0.37, 0, 0x9C6B4E, 'wood', 0.03);
  addBox(hoardC, 0.92, 0.14, 0.70, 0, 0.76, 0, 0xF4F1EA, 'clay', 0.04);
  const ricePlate = makeLabelPlate('BERAS', {
    w: 0.78,
    h: 0.26,
    bg: '#17663C',
    ink: '#F4F1EA'
  });
  ricePlate.position.set(0, 0.38, 0.43);
  hoardC.add(ricePlate);
  // Galon air biru
  addCyl(hoardC, 0.24, 0.24, 0.56, 0.82, 0.28, -0.08, 0x4A6583, 'glass', 18);
  addCyl(hoardC, 0.08, 0.16, 0.14, 0.82, 0.62, -0.08, 0x4A6583, 'glass', 14);
  // Tumpukan kaleng makanan
  for (let row = 0; row < 3; row++) {
    const count = 3 - row;
    for (let c = 0; c < count; c++) {
      const cx = -0.82 + (c - (count - 1) * 0.5) * 0.24;
      const cy = 0.11 + row * 0.22;
      addCyl(hoardC, 0.10, 0.10, 0.22, cx, cy, 0.12, row % 2 === 0 ? 0xD9A05B : 0x8FA88B, 'metal', 14);
    }
  }

  // --- 5. NPC TETANGGA, POHON, LAMPU, SEMAK & BURUNG ---
  refs.npcC = [];
  const npcCSpecs = [
    { x: -0.6, z: -2.4, shirt: 0x8FA88B, seed: 31, rotY: 0.25 },
    { x: 3.8, z: -2.6, shirt: 0x4A6583, seed: 37, rotY: -0.45 }
  ];
  for (let i = 0; i < npcCSpecs.length; i++) {
    const sp = npcCSpecs[i];
    const npc = makeHero({ shirt: sp.shirt, blinkSeed: sp.seed });
    npc.group.position.set(sp.x, 0, sp.z);
    npc.group.rotation.y = sp.rotY;
    const cs = contactShadow(0.75, 0.75);
    cs.position.y = 0.005;
    npc.group.add(cs);
    gC.add(npc.group);
    refs.npcC.push(npc);
  }

  makeTree(gC, -5.2, 0, -1.2, 1.05, 0x6F946B);
  makeTree(gC, 5.1, 0, -3.2, 1.15, 0x8FA88B);
  makeTree(gC, 5.4, 0, 1.4, 0.92, 0x789B73);
  makeStreetLamp(gC, -4.6, 0, 2.3, 0.95);

  const bushCoordsC = [
    [-5.3, 0.22, 0.5],
    [4.9, 0.22, -1.1],
    [1.1, 0.20, -3.4]
  ];
  for (let i = 0; i < bushCoordsC.length; i++) {
    const [bx, by, bz] = bushCoordsC[i];
    const b = addBall(gC, 0.34, bx, by, bz, 0x7A9C75, 'clay', 14);
    b.scale.set(1.25, 0.78, 1.1);
  }

  const birdC = new THREE.Group();
  birdC.position.set(-2.2, 3.6, -2.5);
  gC.add(birdC);
  addBall(birdC, 0.11, 0, 0, 0, 0xE9B44C, 'clay', 12);
  addBox(birdC, 0.34, 0.025, 0.12, 0, 0.03, 0, 0xF4F1EA, 'clay', 0.01);
  refs.birdC = birdC;
}

// ============================================================================
// SET D: TERAS SENJA + POSTER PENUTUP & GODAAN EPISODE 4 (50.59 - 59.94s)
// ============================================================================
{
  // --- 1. BLOCKOUT & STRUCTURAL: Lantai Teras, 2 Undakan Batu & Dinding Rendah ---
  addBox(gD, 14, 0.24, 10, 0, -0.12, 0, 0xC9A87C, 'stone', 0.02);
  addBox(gD, 14, 0.26, 2.6, 0, 0.13, -3.7, 0xB8966A, 'stone', 0.02);
  addBox(gD, 14, 0.52, 1.4, 0, 0.26, -4.3, 0xA68458, 'stone', 0.02);
  // Dinding rendah batu belakang teras
  addBox(gD, 13.6, 0.72, 0.36, 0, 0.88, -4.75, 0x9C7D56, 'stone', 0.03);
  for (let i = -3; i <= 3; i++) {
    addBox(gD, 0.52, 0.86, 0.48, i * 2.1, 0.95, -4.75, 0x8A6D49, 'stone', 0.03);
  }

  // --- 2. LATAR BUKIT TEAL GELAP & MATAHARI SENJA EMAS ---
  const hill1 = addBall(gD, 4.4, -3.4, -0.8, -5.0, 0x1D4A47, 'clay', 24);
  hill1.scale.set(1.55, 0.72, 0.65);
  const hill2 = addBall(gD, 4.8, 3.2, -0.9, -5.0, 0x163B3A, 'clay', 24);
  hill2.scale.set(1.65, 0.68, 0.65);

  const sunD = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 28, 28),
    new THREE.MeshBasicMaterial({ color: 0xE9B44C })
  );
  sunD.position.set(3.8, 2.6, -5.5);
  gD.add(sunD);
  refs.sunD = sunD;

  // --- 3. TIGA PLAT HARGA IDENTIK 'SAMA' + BARANG KONTRAS (GODAAN EPISODE 4) ---
  refs.samePlatesD = [];
  const sameSpecs = [
    { x: -1.7, z: -1.5, kind: 'bread' },
    { x: 0.0, z: -1.9, kind: 'bike' },
    { x: 1.7, z: -1.5, kind: 'house' }
  ];
  for (let i = 0; i < sameSpecs.length; i++) {
    const sp = sameSpecs[i];
    const postGroup = new THREE.Group();
    postGroup.position.set(sp.x, 0, sp.z);
    gD.add(postGroup);

    // Tiang kayu & alas
    addBox(postGroup, 0.44, 0.08, 0.44, 0, 0.04, 0, 0x8A6D49, 'stone', 0.02);
    addCyl(postGroup, 0.055, 0.065, 1.55, 0, 0.78, 0, 0x9C6B4E, 'wood', 14);

    // Plat identik 'SAMA' ukuran sama persis
    const samePlate = makeLabelPlate('SAMA', {
      title: 'HARGA',
      w: 1.12,
      h: 0.44,
      bg: '#17663C',
      ink: '#E9B44C'
    });
    samePlate.position.set(0, 1.52, 0.06);
    postGroup.add(samePlate);
    refs.samePlatesD.push(samePlate);

    // Barang kontras jauh di bawah masing-masing tiang
    if (sp.kind === 'bread') {
      addBox(postGroup, 0.64, 0.14, 0.48, 0, 0.15, 0.46, 0x9C6B4E, 'wood', 0.02);
      const smallLoaf = makeBreadLoaf(postGroup, 0, 0.28, 0.46, 0);
      smallLoaf.scale.set(0.85, 0.85, 0.85);
    } else if (sp.kind === 'bike') {
      const bikeG = new THREE.Group();
      bikeG.position.set(0, 0, 0.50);
      postGroup.add(bikeG);
      const wheelMat = makeMat('metal', '#2B2F36');
      const wheelGeo = new THREE.TorusGeometry(0.22, 0.035, 10, 22);
      const wL = new THREE.Mesh(wheelGeo, wheelMat);
      wL.position.set(-0.34, 0.25, 0);
      wL.castShadow = true;
      bikeG.add(wL);
      const wR = new THREE.Mesh(wheelGeo, wheelMat);
      wR.position.set(0.34, 0.25, 0);
      wR.castShadow = true;
      bikeG.add(wR);
      // Rangka sepeda sederhana
      const bar1 = addCyl(bikeG, 0.022, 0.022, 0.52, 0, 0.36, 0, 0xB3402E, 'metal', 10);
      bar1.rotation.z = Math.PI * 0.5 - 0.12;
      const bar2 = addCyl(bikeG, 0.022, 0.022, 0.42, -0.12, 0.40, 0, 0xB3402E, 'metal', 10);
      bar2.rotation.z = 0.35;
      const fork = addCyl(bikeG, 0.022, 0.022, 0.48, 0.28, 0.42, 0, 0xB3402E, 'metal', 10);
      fork.rotation.z = 0.28;
      addBox(bikeG, 0.20, 0.04, 0.05, 0.24, 0.64, 0, 0x2B2F36, 'metal', 0.01);
      addBox(bikeG, 0.15, 0.05, 0.11, -0.18, 0.59, 0, 0x6E4229, 'clay', 0.02);
    } else {
      // Rumah mini
      const miniHouse = new THREE.Group();
      miniHouse.position.set(0, 0, 0.52);
      postGroup.add(miniHouse);
      addBox(miniHouse, 0.74, 0.54, 0.62, 0, 0.31, 0, 0xF4F1EA, 'clay', 0.03);
      const mRoof = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.60, 0.36, 4),
        makeMat('wood', '#B3402E')
      );
      mRoof.position.set(0, 0.74, 0);
      mRoof.rotation.y = Math.PI * 0.25;
      mRoof.castShadow = true;
      miniHouse.add(mRoof);
      addBox(miniHouse, 0.16, 0.30, 0.05, -0.14, 0.20, 0.31, 0x9C6B4E, 'wood', 0.01);
      addBox(miniHouse, 0.18, 0.18, 0.05, 0.16, 0.34, 0.31, 0xE9B44C, 'glass', 0.01);
    }
  }

  // --- 4. MEJA TERAS, ROTI HERO PENUTUP & KALENDER '30 HARI' ---
  const tableD = new THREE.Group();
  tableD.position.set(1.8, 0, -0.9);
  gD.add(tableD);
  addBox(tableD, 1.35, 0.10, 0.95, 0, 0.84, 0, 0x9C6B4E, 'wood', 0.03);
  addCyl(tableD, 0.06, 0.07, 0.80, -0.52, 0.40, 0.34, 0x7A5036, 'wood', 12);
  addCyl(tableD, 0.06, 0.07, 0.80, 0.52, 0.40, 0.34, 0x7A5036, 'wood', 12);
  addCyl(tableD, 0.06, 0.07, 0.80, -0.52, 0.40, -0.34, 0x7A5036, 'wood', 12);
  addCyl(tableD, 0.06, 0.07, 0.80, 0.52, 0.40, -0.34, 0x7A5036, 'wood', 12);
  // Roti cadangan & buku catatan kecil di meja
  const tableLoaf = makeBreadLoaf(tableD, 0.24, 0.96, -0.14, 0.4);
  addBox(tableD, 0.34, 0.05, 0.26, -0.22, 0.91, -0.16, 0xF4F1EA, 'paper', 0.01);

  // Roti hero penutup anak langsung gD di (1.45, 0.95, -0.55) untuk pickUp Bagian 3
  const heroLoafD = makeBreadLoaf(gD, 1.45, 0.95, -0.55, 0);
  refs.heroLoafD = heroLoafD;

  // Kalender kecil di (2.5, 0, 0.8): papan krem + plat '30 HARI' miring rotY -0.3
  const calendarD = new THREE.Group();
  calendarD.position.set(2.5, 0, 0.8);
  calendarD.rotation.y = -0.3;
  gD.add(calendarD);
  refs.calendarD = calendarD;
  addCyl(calendarD, 0.045, 0.06, 0.96, 0, 0.48, 0, 0x9C6B4E, 'wood', 12);
  addBox(calendarD, 0.38, 0.07, 0.38, 0, 0.035, 0, 0x8A6D49, 'stone', 0.02);
  addBox(calendarD, 0.96, 0.72, 0.08, 0, 0.98, 0, 0xF4F1EA, 'clay', 0.03);
  addBox(calendarD, 0.96, 0.14, 0.09, 0, 1.28, 0.005, 0xB3402E, 'clay', 0.02);
  const calPlateD = makeLabelPlate('30 HARI', {
    title: 'MASA BERLAKU',
    w: 0.86,
    h: 0.38,
    bg: '#17663C',
    ink: '#F4F1EA'
  });
  calPlateD.position.set(0, 0.93, 0.05);
  calendarD.add(calPlateD);

  // --- 5. POHON BESAR, LAMPU GANTUNG EMISIF, DAUN KALENDER MELAYANG & NPC ---
  makeTree(gD, -3.4, 0, -1.6, 1.38, 0x9EAA6E);

  // 3 lampu gantung hangat emisif
  refs.lanternsD = [];
  const lanternCoords = [
    [-2.5, 3.25, -1.1],
    [-1.6, 3.05, -0.5],
    [2.7, 3.15, -1.3]
  ];
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xFFD97D });
  for (let i = 0; i < lanternCoords.length; i++) {
    const [lx, ly, lz] = lanternCoords[i];
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, ly, lz);
    gD.add(lGroup);
    addCyl(lGroup, 0.012, 0.012, 0.55, 0, 0.36, 0, 0x3D2B1F, 'metal', 8);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), lanternMat);
    lGroup.add(bulb);
    refs.lanternsD.push(lGroup);
  }

  // Cincin daun kalender melayang 10 plane kecil krem melingkar
  refs.leavesD = [];
  const leafGeo = new THREE.PlaneGeometry(0.24, 0.18);
  const leafMat = makeMat('paper', '#F4F1EA');
  leafMat.side = THREE.DoubleSide;
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const rad = 2.6 + (i % 3) * 0.45;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(
      Math.cos(ang) * rad,
      1.65 + (i % 4) * 0.32,
      -0.6 + Math.sin(ang) * (rad * 0.75)
    );
    leaf.rotation.set(0.5 + (i % 3) * 0.3, ang, 0.4);
    gD.add(leaf);
    refs.leavesD.push(leaf);
  }

  // 2 NPC hangat latar
  refs.npcD = [];
  const npcDSpecs = [
    { x: -2.4, z: -2.2, shirt: 0x8FA88B, seed: 43, rotY: 0.38 },
    { x: 3.1, z: -2.4, shirt: 0x4A6583, seed: 53, rotY: -0.42 }
  ];
  for (let i = 0; i < npcDSpecs.length; i++) {
    const sp = npcDSpecs[i];
    const npc = makeHero({ shirt: sp.shirt, blinkSeed: sp.seed });
    npc.group.position.set(sp.x, 0, sp.z);
    npc.group.rotation.y = sp.rotY;
    const cs = contactShadow(0.75, 0.75);
    cs.position.y = 0.005;
    npc.group.add(cs);
    gD.add(npc.group);
    refs.npcD.push(npc);
  }
}

// __PART3__
let hero = refs.hero;
// ============================================================================
// BAGIAN 3: SIMULASI HERO, ANIMASI PROPERTI, KARTU DOM & KAMERA (0 - 59.94s)
// ============================================================================
const basketInitPos = refs.basketA ? refs.basketA.position.clone() : new THREE.Vector3(-1.55, 0, 1.75);
const basketInitRot = refs.basketA ? refs.basketA.rotation.clone() : new THREE.Euler(0, 0, 0);
const heroLoafInitPos = refs.heroLoafD ? refs.heroLoafD.position.clone() : new THREE.Vector3(1.45, 0.95, -0.55);
const heroLoafInitRot = refs.heroLoafD ? refs.heroLoafD.rotation.clone() : new THREE.Euler(0, 0, 0);

const propInit = {
  giantNoteAY: refs.giantNoteA ? refs.giantNoteA.position.y : 0,
  giantNoteAScale: refs.giantNoteA ? refs.giantNoteA.scale.clone() : new THREE.Vector3(1, 1, 1),
  stampAScale: refs.stampA ? refs.stampA.scale.clone() : new THREE.Vector3(1, 1, 1),
  moldAScale: (refs.moldA || []).map((m) => (m && m.scale ? m.scale.clone() : new THREE.Vector3(1, 1, 1))),
  phoneBY: refs.phoneB ? refs.phoneB.position.y : 0,
  digiCoinsBScale: (refs.digiCoinsB || []).map((c) => c.scale.clone()),
  cracksCScale: (refs.cracksC || []).map((c) => c.scale.clone()),
  spilledCoinsCY: (refs.spilledCoinsC || []).map((c) => c.position.y),
  meltCoinCY: refs.meltCoinC ? refs.meltCoinC.position.y : 0,
  meltCoinCScale: refs.meltCoinC ? refs.meltCoinC.scale.clone() : new THREE.Vector3(1, 1, 1),
  meltCoinCRotZ: refs.meltCoinC ? refs.meltCoinC.rotation.z : 0,
  puddleCScale: refs.puddleC ? refs.puddleC.scale.clone() : new THREE.Vector3(1, 1, 1),
  plate970CScale: refs.plate970C ? refs.plate970C.scale.clone() : new THREE.Vector3(1, 1, 1),
  samePlatesDScale: (refs.samePlatesD || []).map((p) => p.scale.clone()),
  lanternsDScale: (refs.lanternsD || []).map((l) => l.scale.clone()),
  shoppersAY: (refs.shoppersA || []).map((s) => (s && s.group ? s.group.position.y : 0)),
  queueBX: (refs.queueB || []).map((q) => (q && q.group ? q.group.position.x : 0))
};

const ACTIONS = [
  [-1.55, () => {
    hero.teleport(-1.75, 0, 2.15, 0.45);
    hero.setExpression('surprised');
    hero.setPose({
      shoulderR: { x: -1.15, z: -0.25 },
      elbowR: { x: -0.35 },
      shoulderL: { x: -0.35, z: 0.45 },
      head: { x: 0.12, z: 0.08 }
    });
  }],
  [2.80, () => {
    hero.setPose({
      shoulderL: { x: -1.5, z: 0.3 },
      elbowL: { x: -0.2 },
      shoulderR: { x: -0.2, z: -0.5 },
      head: { x: -0.1, z: -0.06 }
    });
  }],
  [5.60, () => {
    hero.setPose({
      upper: { x: 0.22 },
      shoulderR: { x: 0.35 },
      shoulderL: { x: -0.55 }
    });
  }],
  [6.00, () => {
    hero.walkTo({ x: -1.55, z: 1.75 }, { speed: 1.5 });
    hero.setExpression('worried');
  }],
  [6.85, () => {
    if (refs.basketA) hero.pickUp(refs.basketA, 3);
  }],
  [7.60, () => {
    hero.walkTo({ x: 0.75, z: 0.55 }, { speed: 1.45 });
  }],
  [10.40, () => {
    hero.faceTo({ x: 1.8, z: -1.8 });
    hero.setPose({
      shoulderR: { x: -0.9, z: -0.2 },
      shoulderL: { x: -0.45, z: 0.35 }
    });
  }],
  [12.40, () => {
    hero.setExpression('happy');
    hero.setPose({
      shoulderL: { x: -1.9, z: 0.35 },
      elbowL: { x: -0.3 },
      shoulderR: { x: -0.55, z: -0.6 },
      head: { z: 0.07 }
    });
  }],
  [14.60, () => {
    hero.walkTo({ x: -0.5, z: 1.5 }, { speed: 1.1 });
  }],
  [16.45, () => { hero.putDown(); }],
  [16.90, () => {
    if (refs.basketA) refs.basketA.visible = false;
    hero.teleport(117.6, 0, 2.0, 0.5);
    hero.setExpression('surprised');
    hero.setPose({
      shoulderR: { x: -1.3, z: -0.2 },
      shoulderL: { x: -0.3, z: 0.4 },
      head: { x: -0.08 }
    });
  }],
  [19.80, () => {
    hero.walkTo({ x: 118.9, z: 1.15 }, { speed: 0.85 });
  }],
  [21.60, () => {
    hero.setPose({
      shoulderL: { x: -1.6, z: 0.28 },
      elbowL: { x: -0.25 },
      shoulderR: { x: -0.4, z: -0.45 }
    });
  }],
  [24.50, () => {
    hero.walkTo({ x: 121.2, z: 1.3 }, { speed: 1.15 });
    hero.setExpression('surprised');
  }],
  [26.20, () => {
    hero.faceTo({ x: 122.6, z: -1.4 });
    hero.setPose({
      shoulderR: { x: -2.0, z: -0.18 },
      elbowR: { x: -0.15 },
      shoulderL: { x: -0.7, z: 0.5 },
      head: { x: -0.14, z: -0.05 }
    });
  }],
  [29.60, () => {
    hero.setPose({
      upper: { x: 0.18 },
      shoulderR: { x: 0.3 },
      shoulderL: { x: -0.5 }
    });
  }],
  [31.30, () => {
    hero.teleport(238.3, 0, 1.9, 0.55);
    hero.setExpression('worried');
    hero.setPose({
      shoulderR: { x: -0.95, z: -0.3 },
      elbowR: { x: -0.5 },
      shoulderL: { x: -0.25, z: 0.42 },
      head: { x: 0.16 }
    });
  }],
  [34.20, () => {
    hero.walkTo({ x: 239.3, z: 0.95 }, { speed: 0.9 });
  }],
  [36.20, () => {
    hero.setPose({
      shoulderL: { x: -1.35, z: 0.32 },
      shoulderR: { x: -0.35, z: -0.5 },
      head: { z: -0.07 }
    });
  }],
  [37.20, () => {
    hero.faceTo({ x: 242.1, z: -1.1 });
    hero.setExpression('surprised');
    hero.setPose({
      shoulderR: { x: -1.75, z: -0.22 },
      elbowR: { x: -0.2 },
      shoulderL: { x: -0.6, z: 0.48 },
      head: { x: -0.12 }
    });
  }],
  [40.50, () => {
    hero.walkTo({ x: 240.9, z: 1.15 }, { speed: 0.95 });
  }],
  [43.40, () => {
    hero.setPose({
      shoulderL: { x: -1.15, z: 0.4 },
      elbowL: { x: -0.45 },
      shoulderR: { x: -0.5, z: -0.35 },
      head: { x: 0.05, z: 0.06 }
    });
  }],
  [45.60, () => {
    hero.setExpression('happy');
    hero.setPose({
      shoulderR: { x: -0.85, z: -0.75 },
      shoulderL: { x: -0.55, z: 0.95 },
      upper: { x: -0.04, z: 0.03 }
    });
  }],
  [48.20, () => {
    hero.hop(0.13);
  }],
  [50.30, () => {
    hero.teleport(359.1, 0, 1.6, 0.5);
    hero.setExpression('happy');
    hero.setPose({
      shoulderR: { x: -1.05, z: -0.28 },
      shoulderL: { x: -0.4, z: 0.44 }
    });
  }],
  [51.60, () => {
    hero.walkTo({ x: 360.75, z: 0.15 }, { speed: 1.1 });
  }],
  [53.00, () => {
    if (refs.heroLoafD) hero.pickUp(refs.heroLoafD, 1, { hand: 'R' });
  }],
  [53.90, () => {
    hero.walkTo({ x: 360, z: 0.85 }, { speed: 0.9 });
  }],
  [55.20, () => {
    hero.faceTo({ x: 360, z: 8 });
    hero.setPose({
      shoulderL: { x: -2.1, z: 0.4 },
      elbowL: { x: -0.35 },
      head: { x: -0.08, z: 0.05 }
    });
  }],
  [57.60, () => {
    hero.hop(0.12);
  }],
  [58.80, () => {
    hero.setPose({
      shoulderL: { x: -1.2, z: 0.35 },
      elbowL: { x: -0.3 }
    });
  }],
  [59.50, () => {
    hero.setPose({
      shoulderL: { x: -0.4, z: 0.4 },
      shoulderR: { x: -0.5, z: -0.3 }
    });
  }]
];

let simT = -1.6;
let firedIdx = 0;

function resetSim() {
  if (hero && hero.group && hero.group.parent) {
    hero.group.parent.remove(hero.group);
  }
  if (refs.basketA) {
    gA.add(refs.basketA);
    refs.basketA.position.copy(basketInitPos);
    refs.basketA.rotation.copy(basketInitRot);
    refs.basketA.visible = true;
  }
  if (refs.heroLoafD) {
    gD.add(refs.heroLoafD);
    refs.heroLoafD.position.copy(heroLoafInitPos);
    refs.heroLoafD.rotation.copy(heroLoafInitRot);
    refs.heroLoafD.visible = true;
  }
  spawnHero();
  hero = refs.hero;
  simT = -1.6;
  firedIdx = 0;
}

function advanceSim(targetT) {
  if (targetT < simT) {
    resetSim();
  }
  const dt = 1 / 30;
  while (simT < targetT) {
    simT = Math.min(targetT, simT + dt);
    while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= simT) {
      ACTIONS[firedIdx][1]();
      firedIdx++;
    }
    hero.update(simT);
    if (simT >= targetT - 1e-6) break;
  }
  if (firedIdx === 0) {
    while (firedIdx < ACTIONS.length && ACTIONS[firedIdx][0] <= simT) {
      ACTIONS[firedIdx][1]();
      firedIdx++;
    }
    hero.update(simT);
  }
  window.__heroPhysics = hero.physicsState();
}

// ============================================================================
// ANIMASI PROPERTI MURNI f(t) & NPC
// ============================================================================
const allNpcs = [
  refs.sellerA,
  ...(refs.shoppersA || []),
  refs.officerB,
  ...(refs.queueB || []),
  ...(refs.npcC || []),
  ...(refs.npcD || [])
].filter(Boolean);

function updateProps(t) {
  // SET A
  if (refs.giantNoteA) {
    const wilt = ss(0, 17, t);
    const sy = lerp(1.0, 0.88, wilt);
    refs.giantNoteA.rotation.z = Math.sin(t * 0.9) * 0.035;
    refs.giantNoteA.scale.set(
      propInit.giantNoteAScale.x,
      propInit.giantNoteAScale.y * sy,
      propInit.giantNoteAScale.z
    );
    refs.giantNoteA.position.y = propInit.giantNoteAY - (1 - sy) * 0.65;
  }
  if (refs.stampA) {
    const pIn = ss(0.4, 0.72, t);
    const pSettle = ss(0.72, 0.9, t);
    const s = lerp(0.6, 1.08, pIn) * (1 - pSettle) + lerp(1.08, 1.0, pSettle) * pSettle;
    refs.stampA.scale.copy(propInit.stampAScale).multiplyScalar(s);
  }
  const moldA = refs.moldA || [];
  if (moldA.length) {
    const ms = lerp(0.7, 1.25, ss(6, 16, t));
    for (let i = 0; i < moldA.length; i++) {
      const m = moldA[i];
      if (!m) continue;
      const baseS = propInit.moldAScale[i] || new THREE.Vector3(1, 1, 1);
      m.scale.copy(baseS).multiplyScalar(ms);
    }
  }
  if (refs.calendarA) {
    refs.calendarA.rotation.z = Math.sin(t * 1.4) * 0.04;
  }
  const leavesA = refs.leavesA || [];
  for (let i = 0; i < leavesA.length; i++) {
    const lf = leavesA[i];
    if (!lf) continue;
    lf.visible = t < 17.16;
    const cycle = (t * 0.5 + i * 0.43) % 4.2;
    lf.position.y = 4.2 - cycle;
    lf.position.x += Math.sin(t * 1.8 + i) * 0.004;
    lf.rotation.z = Math.sin(t * 2.1 + i * 1.1) * 0.45;
    lf.rotation.x = Math.cos(t * 1.7 + i) * 0.35;
  }
  const shoppersA = refs.shoppersA || [];
  const rushA = ss(6.32, 7.2, t) * (1 - ss(16.8, 17.16, t));
  for (let i = 0; i < shoppersA.length; i++) {
    const sh = shoppersA[i];
    if (!sh || !sh.group) continue;
    const baseY = propInit.shoppersAY[i] || 0;
    sh.group.position.y = baseY + Math.abs(Math.sin(t * 3.0 + i)) * 0.07 * rushA;
    if (sh.parts) {
      if (sh.parts.shoulderL) sh.parts.shoulderL.rotation.x = Math.sin(t * 6.0 + i) * 0.45 * rushA - 0.2;
      if (sh.parts.shoulderR) sh.parts.shoulderR.rotation.x = -Math.sin(t * 6.0 + i) * 0.4 * rushA - 0.15;
    }
  }
  if (refs.sellerA && refs.sellerA.parts) {
    const shS = Math.sin(t * 2.2) * 0.08;
    if (refs.sellerA.parts.shoulderL) refs.sellerA.parts.shoulderL.rotation.z = 0.25 + shS;
    if (refs.sellerA.parts.shoulderR) refs.sellerA.parts.shoulderR.rotation.z = -0.25 - shS * 0.9;
  }
  if (refs.birdA) {
    refs.birdA.position.x = -6 + ((t * 0.7) % 12);
    refs.birdA.position.y = 3.4 + Math.sin(t * 2.0) * 0.15;
  }

  // SET B
  if (refs.stampToolB) {
    if (t >= 17.16 && t <= 24.44) {
      const pulse = Math.pow(Math.max(0, Math.sin((t - 17.16) * 1.9)), 3);
      refs.stampToolB.rotation.x = -0.55 + 0.55 * pulse;
    } else {
      refs.stampToolB.rotation.x = -0.55;
    }
  }
  const queueB = refs.queueB || [];
  for (let i = 0; i < queueB.length; i++) {
    const qb = queueB[i];
    if (!qb || !qb.group) continue;
    const bx = propInit.queueBX[i] || qb.group.position.x;
    qb.group.position.x = bx + Math.sin(t * 1.6 + i * 1.3) * 0.06;
  }
  const flagsB = refs.flagsB || [];
  for (let i = 0; i < flagsB.length; i++) {
    const fl = flagsB[i];
    if (fl) fl.rotation.y = Math.sin(t * 2.2 + i) * 0.18;
  }
  if (refs.phoneB) {
    refs.phoneB.position.y = propInit.phoneBY + Math.sin(t * 1.1) * 0.05;
  }
  const digiCoinsB = refs.digiCoinsB || [];
  const burnFade = lerp(1.0, 0.25, ss(29.5, 31.4, t));
  for (let i = 0; i < digiCoinsB.length; i++) {
    const dc = digiCoinsB[i];
    if (!dc) continue;
    dc.rotation.y = t * 1.6 + i;
    const baseS = propInit.digiCoinsBScale[i] || new THREE.Vector3(1, 1, 1);
    dc.scale.copy(baseS).multiplyScalar(burnFade);
  }

  // SET C
  if (refs.piggyC) {
    const shakeEnv = ss(31.57, 32.2, t) * (1 - ss(33.0, 34.0, t));
    refs.piggyC.rotation.z = Math.sin(t * 7.0) * 0.02 * shakeEnv;
  }
  const cracksC = refs.cracksC || [];
  const crackPop = ss(32.0, 32.6, t);
  for (let i = 0; i < cracksC.length; i++) {
    const cr = cracksC[i];
    if (!cr) continue;
    const baseS = propInit.cracksCScale[i] || new THREE.Vector3(1, 1, 1);
    cr.scale.copy(baseS).multiplyScalar(crackPop);
  }
  const spilledCoinsC = refs.spilledCoinsC || [];
  const coinArc = Math.sin(ss(32.2, 33.0, t) * Math.PI);
  for (let i = 0; i < spilledCoinsC.length; i++) {
    const sc = spilledCoinsC[i];
    if (!sc) continue;
    const baseY = propInit.spilledCoinsCY[i] || 0.025;
    sc.position.y = baseY + coinArc * (0.14 + (i % 3) * 0.05);
  }
  if (refs.meltCoinC) {
    const meltT = ss(36.99, 45.17, t);
    const mScale = lerp(1.0, 0.72, meltT);
    refs.meltCoinC.scale.copy(propInit.meltCoinCScale).multiplyScalar(mScale);
    refs.meltCoinC.position.y = propInit.meltCoinCY - (1 - mScale) * 0.25;
    refs.meltCoinC.rotation.z = propInit.meltCoinCRotZ + 0.12 * meltT;
  }
  if (refs.puddleC) {
    const meltT = ss(36.99, 45.17, t);
    const pScale = lerp(0.55, 1.5, meltT);
    refs.puddleC.scale.set(
      propInit.puddleCScale.x * pScale,
      propInit.puddleCScale.y,
      propInit.puddleCScale.z * pScale
    );
  }
  if (refs.plate970C) {
    const pop970 = ss(43.5, 44.2, t);
    refs.plate970C.scale.copy(propInit.plate970CScale).multiplyScalar(pop970);
  }
  if (refs.birdC) {
    refs.birdC.position.x = -6 + ((t * 0.7 + 4.2) % 12);
    refs.birdC.position.y = 3.4 + Math.sin(t * 2.0 + 1.1) * 0.15;
  }

  // SET D
  const samePlatesD = refs.samePlatesD || [];
  for (let i = 0; i < samePlatesD.length; i++) {
    const sp = samePlatesD[i];
    if (!sp) continue;
    const tStart = 55.6 + i * 0.7;
    const tMid = tStart + 0.32;
    const tEnd = 56.1 + i * 0.7;
    const u1 = ss(tStart, tMid, t);
    const u2 = ss(tMid, tEnd, t);
    const s = lerp(0.7, 1.06, u1) * (1 - u2) + lerp(1.06, 1.0, u2) * u2;
    const baseS = propInit.samePlatesDScale[i] || new THREE.Vector3(1, 1, 1);
    sp.scale.copy(baseS).multiplyScalar(s);
  }
  const lanternsD = refs.lanternsD || [];
  for (let i = 0; i < lanternsD.length; i++) {
    const ln = lanternsD[i];
    if (!ln) continue;
    const pulse = 1 + Math.sin(t * 2.6 + i * 1.4) * 0.06;
    const baseS = propInit.lanternsDScale[i] || new THREE.Vector3(1, 1, 1);
    ln.scale.copy(baseS).multiplyScalar(pulse);
  }
  if (refs.calendarD) {
    refs.calendarD.rotation.z = Math.sin(t * 1.3) * 0.035;
  }
  const leavesD = refs.leavesD || [];
  for (let i = 0; i < leavesD.length; i++) {
    const ld = leavesD[i];
    if (!ld) continue;
    const ang = (i / 10) * Math.PI * 2 + t * 0.32;
    const rad = 2.6 + (i % 3) * 0.45;
    ld.position.x = Math.cos(ang) * rad;
    ld.position.z = -0.6 + Math.sin(ang) * (rad * 0.75);
    ld.position.y = 1.65 + (i % 4) * 0.32 + Math.sin(t * 1.9 + i) * 0.14;
    ld.rotation.y = ang + Math.PI * 0.5;
    ld.rotation.z = Math.sin(t * 1.5 + i) * 0.3;
  }

  // NPC pose asimetris + update
  for (let i = 0; i < allNpcs.length; i++) {
    const npc = allNpcs[i];
    if (!npc) continue;
    if (npc.parts) {
      const ph = i * 1.37;
      if (npc.parts.shoulderL && !refs.shoppersA?.includes(npc)) {
        npc.parts.shoulderL.rotation.x = Math.sin(t * 1.8 + ph) * 0.14 - 0.12;
      }
      if (npc.parts.shoulderR && !refs.shoppersA?.includes(npc)) {
        npc.parts.shoulderR.rotation.x = Math.sin(t * 1.8 + ph + 1.1) * 0.11 - 0.10;
      }
      if (npc.parts.head) {
        npc.parts.head.rotation.z = Math.sin(t * 0.95 + ph) * 0.06;
        npc.parts.head.rotation.y = Math.cos(t * 0.7 + ph) * 0.08;
      }
    }
    if (typeof npc.update === 'function') {
      npc.update(t);
    }
  }
}

// ============================================================================
// KARTU DOM
// ============================================================================
const cardEls = {
  series: document.getElementById('card-series'),
  hook: document.getElementById('card-hook'),
  panik: document.getElementById('card-panik'),
  ramai: document.getElementById('card-ramai'),
  worgl: document.getElementById('card-worgl'),
  shenzhen: document.getElementById('card-shenzhen'),
  darurat: document.getElementById('card-darurat'),
  inflasi: document.getElementById('card-inflasi'),
  berkesan: document.getElementById('card-berkesan'),
  tanya: document.getElementById('card-tanya'),
  tease: document.getElementById('card-tease')
};

function setCard(el, t0, t1, t, extraHide = false) {
  if (!el) return;
  if (extraHide || t < t0 || t >= t1) {
    el.style.opacity = '0';
    el.style.transform = 'scale(0.92)';
    return;
  }
  const fadeIn = t0 <= 0 ? 1 : ss(t0, t0 + 0.18, t);
  const fadeOut = 1 - ss(t1 - 0.15, t1, t);
  const alpha = Math.min(fadeIn, fadeOut);
  const scale = lerp(0.92, 1.0, fadeIn);
  el.style.opacity = alpha.toFixed(3);
  el.style.transform = `scale(${scale.toFixed(4)})`;
}

function updateCards(t) {
  setCard(cardEls.series, 0, 55.37, t, t >= 55.37);
  setCard(cardEls.hook, 0, 6.32, t);
  setCard(cardEls.panik, 6.32, 12.35, t);
  setCard(cardEls.ramai, 12.35, 17.16, t);
  setCard(cardEls.worgl, 17.16, 24.44, t);
  setCard(cardEls.shenzhen, 24.44, 31.57, t);
  setCard(cardEls.darurat, 31.57, 36.99, t);
  setCard(cardEls.inflasi, 36.99, 45.49, t);
  setCard(cardEls.berkesan, 45.49, 50.59, t);
  setCard(cardEls.tanya, 50.59, 55.37, t);
  setCard(cardEls.tease, 55.37, 59.94, t);
}

// ============================================================================
// KAMERA DETERMINISTIK (0 - 59.94s TANPA CELAH)
// ============================================================================
const CAM_SEGS = [
  { t0: 0.0, t1: 2.4, p0: [-3.6, 1.95, 6.6], p1: [-2.9, 1.75, 5.8], g0: [-0.9, 1.0, 0.6], g1: [-0.7, 1.0, 0.4], f0: 42, f1: 42 },
  { t0: 2.4, t1: 5.0, p0: [-2.9, 1.75, 5.8], p1: [-1.4, 1.65, 5.3], g0: [-0.7, 1.0, 0.4], g1: [0.1, 1.0, -0.3], f0: 42, f1: 42 },
  { t0: 5.0, t1: 6.32, p0: [-1.4, 1.65, 5.3], p1: [-2.6, 1.7, 4.9], g0: [0.1, 1.0, -0.3], g1: [-1.3, 0.95, 1.2], f0: 42, f1: 42 },
  { t0: 6.32, t1: 8.8, p0: [-2.6, 1.7, 4.9], p1: [-0.6, 1.6, 4.7], g0: [-1.3, 0.95, 1.2], g1: [-0.2, 0.95, 0.8], f0: 42, f1: 42 },
  { t0: 8.8, t1: 12.35, p0: [-0.6, 1.6, 4.7], p1: [2.4, 1.75, 3.9], g0: [-0.2, 0.95, 0.8], g1: [1.4, 1.05, -1.1], f0: 42, f1: 42 },
  { t0: 12.35, t1: 14.8, p0: [2.4, 1.75, 3.9], p1: [0.6, 2.05, 5.6], g0: [1.4, 1.05, -1.1], g1: [0.3, 1.1, -0.5], f0: 42, f1: 42 },
  { t0: 14.8, t1: 16.7, p0: [0.6, 2.05, 5.6], p1: [-1.8, 2.4, 5.0], g0: [0.3, 1.1, -0.5], g1: [0.6, 1.25, -0.9], f0: 42, f1: 42 },
  { t0: 16.7, t1: 17.6, p0: [-1.8, 2.4, 5.0], p1: [116.9, 3.1, 6.9], g0: [0.6, 1.25, -0.9], g1: [119.4, 1.5, -1.2], f0: 42, f1: 42 },
  { t0: 17.6, t1: 20.2, p0: [116.9, 3.1, 6.9], p1: [117.8, 2.1, 5.4], g0: [119.4, 1.5, -1.2], g1: [118.2, 1.2, -1.0], f0: 42, f1: 42 },
  { t0: 20.2, t1: 22.6, p0: [117.8, 2.1, 5.4], p1: [119.6, 1.85, 4.7], g0: [118.2, 1.2, -1.0], g1: [118.6, 1.25, -1.2], f0: 42, f1: 42 },
  { t0: 22.6, t1: 24.44, p0: [119.6, 1.85, 4.7], p1: [120.4, 1.9, 5.3], g0: [118.6, 1.25, -1.2], g1: [120.2, 1.35, -1.2], f0: 42, f1: 42 },
  { t0: 24.44, t1: 27.0, p0: [120.4, 1.9, 5.3], p1: [121.9, 1.95, 4.8], g0: [120.2, 1.35, -1.2], g1: [122.3, 1.45, -1.3], f0: 42, f1: 42 },
  { t0: 27.0, t1: 29.4, p0: [121.9, 1.95, 4.8], p1: [120.6, 2.2, 5.6], g0: [122.3, 1.45, -1.3], g1: [121.4, 1.4, -0.9], f0: 42, f1: 42 },
  { t0: 29.4, t1: 31.57, p0: [120.6, 2.2, 5.6], p1: [119.2, 1.8, 4.9], g0: [121.4, 1.4, -0.9], g1: [120.4, 1.2, -0.4], f0: 42, f1: 42 },
  { t0: 31.57, t1: 32.4, p0: [119.2, 1.8, 4.9], p1: [236.9, 2.2, 6.3], g0: [120.4, 1.2, -0.4], g1: [238.6, 1.15, -0.5], f0: 42, f1: 58 },
  { t0: 32.4, t1: 33.1, p0: [236.9, 2.2, 6.3], p1: [237.6, 1.9, 5.5], g0: [238.6, 1.15, -0.5], g1: [238.4, 1.05, -0.6], f0: 58, f1: 42 },
  { t0: 33.1, t1: 36.0, p0: [237.6, 1.9, 5.5], p1: [238.9, 1.75, 4.9], g0: [238.4, 1.05, -0.6], g1: [238.9, 1.0, -0.5], f0: 42, f1: 42 },
  { t0: 36.0, t1: 38.6, p0: [238.9, 1.75, 4.9], p1: [240.6, 1.9, 5.4], g0: [238.9, 1.0, -0.5], g1: [241.2, 1.2, -0.9], f0: 42, f1: 42 },
  { t0: 38.6, t1: 41.4, p0: [240.6, 1.9, 5.4], p1: [242.9, 2.05, 4.7], g0: [241.2, 1.2, -0.9], g1: [242.1, 1.25, -1.1], f0: 42, f1: 42 },
  { t0: 41.4, t1: 44.2, p0: [242.9, 2.05, 4.7], p1: [241.3, 1.8, 5.2], g0: [242.1, 1.25, -1.1], g1: [241.2, 1.15, -0.7], f0: 42, f1: 42 },
  { t0: 44.2, t1: 47.0, p0: [241.3, 1.8, 5.2], p1: [239.7, 1.85, 5.5], g0: [241.2, 1.15, -0.7], g1: [240.2, 1.1, 0.1], f0: 42, f1: 42 },
  { t0: 47.0, t1: 50.59, p0: [239.7, 1.85, 5.5], p1: [240.7, 1.95, 5.1], g0: [240.2, 1.1, 0.1], g1: [240.5, 1.1, 0.3], f0: 42, f1: 42 },
  { t0: 50.59, t1: 51.5, p0: [240.7, 1.95, 5.1], p1: [357.5, 2.25, 6.1], g0: [240.5, 1.1, 0.3], g1: [359.8, 1.2, 0.2], f0: 42, f1: 42 },
  { t0: 51.5, t1: 54.0, p0: [357.5, 2.25, 6.1], p1: [358.9, 1.85, 5.3], g0: [359.8, 1.2, 0.2], g1: [360.5, 1.1, -0.1], f0: 42, f1: 42 },
  { t0: 54.0, t1: 56.8, p0: [358.9, 1.85, 5.3], p1: [361.8, 1.95, 5.4], g0: [360.5, 1.1, -0.1], g1: [360.5, 1.2, -0.6], f0: 42, f1: 42 },
  { t0: 56.8, t1: 59.94, p0: [361.8, 1.95, 5.4], p1: [360.4, 1.9, 5.1], g0: [360.5, 1.2, -0.6], g1: [360.0, 1.15, 0.3], f0: 42, f1: 42 }
];

function updateCamera(t) {
  let seg = CAM_SEGS[CAM_SEGS.length - 1];
  for (let i = 0; i < CAM_SEGS.length; i++) {
    if (t >= CAM_SEGS[i].t0 && t <= CAM_SEGS[i].t1) {
      seg = CAM_SEGS[i];
      break;
    }
  }
  const span = Math.max(1e-5, seg.t1 - seg.t0);
  const u = easeIO(clamp((t - seg.t0) / span, 0, 1));

  const px = lerp(seg.p0[0], seg.p1[0], u);
  const py = lerp(seg.p0[1], seg.p1[1], u);
  const pz = lerp(seg.p0[2], seg.p1[2], u);

  const gx = lerp(seg.g0[0], seg.g1[0], u);
  const gy = lerp(seg.g0[1], seg.g1[1], u);
  const gz = lerp(seg.g0[2], seg.g1[2], u);

  const fov = lerp(seg.f0, seg.f1, u);

  const app = window.__app;
  if (app && app.camera) {
    app.camera.position.set(px, py, pz);
    if (Math.abs(app.camera.fov - fov) > 1e-3) {
      app.camera.fov = fov;
      app.camera.updateProjectionMatrix();
    }
    if (app.controls && app.controls.target) app.controls.target.set(gx, gy, gz);
    app.camera.lookAt(gx, gy, gz);
  }
  window.__focusX = gx;
  window.__focusZ = gz;
}

// ============================================================================
// LOOP UTAMA & EKSPOR
// ============================================================================
function applyFrame(rawT) {
  const t = clamp(rawT, 0, TOTAL);
  advanceSim(t);
  updateProps(t);
  updateCards(t);
  updateCamera(t);
}

function recordFrame(tt) {
  applyFrame(tt + TOFF);
}

let startWallMs = null;
function update(now) {
  if (startWallMs === null) startWallMs = now;
  const elapsed = ((now - startWallMs) * 0.001) % TOTAL;
  applyFrame(elapsed);
}

window.__physicsReport = {
  noteSagScaleY: 0.88,
  stampPressHz: 0.30,
  meltScale: 0.72,
  puddleScale: 1.5,
  basketMassKg: 3,
  loafMassKg: 1,
  rig: 'kit-v5.1-24pivot'
};

return { group, recordFrame, update };
}


