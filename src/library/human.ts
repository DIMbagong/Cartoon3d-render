// Normal human character system (added 2026-12-01 on deaji's order:
// "Buat karakter yang normal dan tidak aneh"). A THIRD character system
// alongside char3d.ts (the chibi mascot rig — kept untouched for
// branding) and figures.ts (faceless set-dressing mannequins). These
// are stylised but NORMAL-proportioned people: total height ~1.72 at
// scale 1, head ~1/7.2 of height, TWO MATCHING dark-brown eyes, real
// face (brows, nose, mouth, expressions), believable arms/legs with
// shoulder/hip/elbow/knee pivots for posing. Plain three.js builders,
// no DOM — drop into any Remotion composition like char3d.
import * as THREE from "three";

export type HumanExpr = "smile" | "grin" | "laugh" | "wow" | "flat" | "stern";
export type HumanHair = "short" | "long" | "bald";
export type HumanAccessory = "none" | "peci" | "cap" | "glasses";

export type HumanOpts = {
  skinCol?: number;
  shirtCol?: number;
  pantsCol?: number;
  hairCol?: number;
  shoeCol?: number;
  hair?: HumanHair;
  expr?: HumanExpr;
  accessory?: HumanAccessory;
  /** overall scale (anak preset uses 0.72) */
  scale?: number;
};

export type HumanChar = {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftForePivot: THREE.Group;
  rightForePivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
};

// Head ellipsoid (in headGroup space): centre + radii. Face features are
// placed with faceZ() so they sit exactly ON the ellipsoid surface —
// the lesson from char3d v3, where buttons/mouths placed by eye sank
// into or floated off the tapered body.
const HEAD_C = { x: 0, y: 0.135, z: 0.005 };
const HEAD_R = { x: 0.1005, y: 0.1198, z: 0.1049 };
const faceZ = (x: number, y: number): number => {
  const q = 1 - (x / HEAD_R.x) ** 2 - ((y - HEAD_C.y) / HEAD_R.y) ** 2;
  return HEAD_C.z + HEAD_R.z * Math.sqrt(Math.max(0.04, q));
};

export const buildHuman = (opts: HumanOpts = {}): HumanChar => {
  const skinCol = opts.skinCol ?? 0xe8b48c;
  const shirtCol = opts.shirtCol ?? 0x7fb2e0;
  const pantsCol = opts.pantsCol ?? 0x2e3440;
  const hairCol = opts.hairCol ?? 0x1d1a17;
  const shoeCol = opts.shoeCol ?? 0x2c2622;
  const hair: HumanHair = opts.hair ?? "short";
  const expr: HumanExpr = opts.expr ?? "smile";
  const accessory: HumanAccessory = opts.accessory ?? "none";

  const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.55, metalness: 0.02 });
  const skinDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinCol).multiplyScalar(0.93), roughness: 0.6,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.7, metalness: 0.02 });
  const shirtDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(shirtCol).multiplyScalar(0.78), roughness: 0.7,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsCol, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeCol, roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.5, metalness: 0.05 });
  const hairDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hairCol).multiplyScalar(0.8), roughness: 0.55,
  });

  const group = new THREE.Group();

  // ---------- legs (hip pivots at y 0.85, knee pivots inside) ----------
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, 0.85, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.05, 0.41, 14), pantsMat);
    thigh.position.y = -0.205;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.41;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.35, 14), pantsMat);
    shin.position.y = -0.175;
    shin.castShadow = true;
    knee.add(shin);
    // shoe: rounded box pointing forward (+z = facing direction)
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.07, 0.22), shoeMat);
    shoe.position.set(0, -0.385, 0.038);
    shoe.castShadow = true;
    knee.add(shoe);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), shoeMat);
    toe.scale.set(0.95, 0.5, 1.15);
    toe.position.set(0, -0.398, 0.135);
    knee.add(toe);
    group.add(hip);
    return { hip, knee };
  };
  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // ---------- pelvis + torso ----------
  // The pelvis must stay NARROWER than the torso bottom at every height
  // where they overlap — otherwise the pelvis pokes through the shirt
  // front and the two elliptical cylinders intersect in a sawtooth line
  // (proven in the first HumanCast still). The shirt overlaps the
  // pelvis like a real shirt over trousers; the pelvis only emerges
  // below the hem (0.825) with its own clean silhouette.
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.16, 24), pantsMat);
  pelvis.scale.set(1.3, 1, 0.8);
  pelvis.position.y = 0.875;
  pelvis.castShadow = true;
  group.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.124, 0.6, 22), shirtMat);
  torso.scale.set(1.3, 1, 0.8);
  torso.position.y = 1.125;
  torso.castShadow = true;
  group.add(torso);
  // rounded shoulder cap
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.152, 20, 14), shirtMat);
  shoulders.scale.set(1.4, 0.5, 0.82);
  shoulders.position.y = 1.415;
  shoulders.castShadow = true;
  group.add(shoulders);
  // collar band + three small buttons down the front (z from the true
  // tapered-cylinder surface: r(y) = 0.124 + (y-0.825)/0.60 * 0.031)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.05, 16), shirtDarkMat);
  collar.position.y = 1.445;
  group.add(collar);
  [1.31, 1.18, 1.05].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), shirtDarkMat);
    btn.scale.set(1, 1, 0.5);
    btn.position.set(0, by, (0.124 + ((by - 0.825) / 0.6) * 0.031) * 0.8 + 0.002);
    group.add(btn);
  });
  // neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.047, 0.09, 12), skinDarkMat);
  neck.position.y = 1.45;
  group.add(neck);

  // ---------- arms (shoulder pivots, elbow pivots inside) ----------
  const buildArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.235, 1.395, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 12), shirtMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    pivot.add(upper);
    const fore = new THREE.Group();
    fore.position.y = -0.31;
    pivot.add(fore);
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.037, 0.19, 6, 12), skinMat);
    foreMesh.position.y = -0.135;
    foreMesh.castShadow = true;
    fore.add(foreMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
    hand.scale.set(0.85, 1.18, 0.9);
    hand.position.y = -0.315;
    hand.castShadow = true;
    fore.add(hand);
    group.add(pivot);
    return { pivot, fore };
  };
  const armL = buildArm(1);
  const armR = buildArm(-1);

  // ---------- head ----------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.46, 0);
  group.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.107, 28, 24), skinMat);
  head.scale.set(HEAD_R.x / 0.107, HEAD_R.y / 0.107, HEAD_R.z / 0.107);
  head.position.set(HEAD_C.x, HEAD_C.y, HEAD_C.z);
  head.castShadow = true;
  headGroup.add(head);
  // ears
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), skinMat);
    ear.scale.set(0.45, 1, 0.75);
    ear.position.set(s * 0.099, HEAD_C.y - 0.008, 0);
    headGroup.add(ear);
  });
  // nose — small rounded bump, slightly deeper skin tone
  const noseY = HEAD_C.y - 0.014;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 10), skinDarkMat);
  nose.scale.set(0.95, 1.15, 0.85);
  nose.position.set(0, noseY, faceZ(0, noseY) - 0.001);
  headGroup.add(nose);

  // eyes — TWO MATCHING eyes: white sclera, iris, pupil, highlight
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: 0.25 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0d0d10 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeY = HEAD_C.y + 0.014;
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group();
    eye.position.set(s * 0.037, eyeY, faceZ(s * 0.037, eyeY) - 0.004);
    eye.rotation.y = s * 0.32;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 16, 12), scleraMat);
    sclera.scale.set(1, 1.12, 0.55);
    sclera.userData.noShadow = true;
    eye.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), irisMat);
    iris.position.z = 0.006;
    iris.scale.set(1, 1.05, 0.5);
    iris.userData.noShadow = true;
    eye.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0044, 10, 8), pupilMat);
    pupil.position.z = 0.0095;
    pupil.scale.set(1, 1, 0.4);
    pupil.userData.noShadow = true;
    eye.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), glintMat);
    glint.position.set(-0.003, 0.0035, 0.0115);
    glint.userData.noShadow = true;
    eye.add(glint);
    headGroup.add(eye);
  });

  // brows — angle/height follow the expression (char3d approach)
  const browMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.55 });
  const browCfg =
    expr === "laugh" || expr === "grin" ? { dy: 0.047, rot: 1.36 } :
    expr === "wow" ? { dy: 0.052, rot: 1.3 } :
    expr === "stern" ? { dy: 0.033, rot: 1.04 } :
    expr === "flat" ? { dy: 0.035, rot: 1.52 } :
    { dy: 0.041, rot: 1.42 };
  [-1, 1].forEach((s) => {
    const browY = HEAD_C.y + browCfg.dy;
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.026, 4, 8), browMat);
    brow.position.set(s * 0.037, browY, faceZ(s * 0.037, browY) + 0.001);
    brow.rotation.z = s < 0 ? browCfg.rot : -browCfg.rot;
    brow.rotation.y = s * 0.3;
    brow.userData.noShadow = true;
    headGroup.add(brow);
  });

  // mouth — per expression, tube curves hugging the ellipsoid (char3d
  // approach at normal-face scale)
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x4a2518, roughness: 0.6 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const mouthTube = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r = 0.0028) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, y0, faceZ(x0, y0) + 0.001),
      new THREE.Vector3(cx, cy, faceZ(cx, cy) + 0.003),
      new THREE.Vector3(x1, y1, faceZ(x1, y1) + 0.001)
    );
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, r, 6, false), mouthMat);
    m.userData.noShadow = true;
    return m;
  };
  const mY = HEAD_C.y - 0.052;
  if (expr === "smile") {
    headGroup.add(mouthTube(-0.026, mY, 0, mY - 0.014, 0.026, mY));
  } else if (expr === "grin") {
    headGroup.add(mouthTube(-0.034, mY + 0.002, 0, mY - 0.018, 0.034, mY + 0.002, 0.003));
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.01, 0.006), teethMat);
    teeth.position.set(0, mY - 0.003, faceZ(0, mY - 0.003) + 0.001);
    teeth.rotation.x = -0.1;
    teeth.userData.noShadow = true;
    headGroup.add(teeth);
  } else if (expr === "laugh") {
    const open = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x6e1f16, roughness: 0.6 }));
    open.scale.set(1.15, 0.85, 0.4);
    open.position.set(0, mY - 0.006, faceZ(0, mY - 0.006) - 0.001);
    open.userData.noShadow = true;
    headGroup.add(open);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.005), teethMat);
    teeth.position.set(0, mY + 0.004, faceZ(0, mY + 0.004) + 0.001);
    teeth.userData.noShadow = true;
    headGroup.add(teeth);
  } else if (expr === "wow") {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), mouthMat);
    o.scale.set(1, 1.25, 0.4);
    o.position.set(0, mY - 0.003, faceZ(0, mY - 0.003) + 0.001);
    o.userData.noShadow = true;
    headGroup.add(o);
  } else if (expr === "flat") {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.032, 6), mouthMat);
    line.rotation.z = Math.PI / 2;
    line.position.set(0, mY, faceZ(0, mY) + 0.0015);
    line.userData.noShadow = true;
    headGroup.add(line);
  } else {
    // stern — inverted arc (frown)
    headGroup.add(mouthTube(-0.024, mY - 0.004, 0, mY + 0.008, 0.024, mY - 0.004));
  }

  // ---------- hair ----------
  if (hair !== "bald") {
    const hairGroup = new THREE.Group();
    // Neat cap: a single partial sphere slightly larger than the head;
    // its rim IS the hairline. (v1 had a separate fringe slab + round
    // side blobs: the fringe read as a beret and the blobs as earmuffs.
    // v2 reached 0.60π — past the equator — so the rim dipped below eye
    // level at the front and the hair read as a robber mask. Now 0.46π
    // tilted back 0.22 rad: front rim sits just above the brows, back
    // rim drops below centre, sides end at temple height.)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.113, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.46), hairMat);
    cap.scale.set(0.94, 1.1, 1.0);
    cap.position.set(0, HEAD_C.y + 0.01, HEAD_C.z - 0.004);
    cap.rotation.x = -0.22;
    cap.castShadow = true;
    hairGroup.add(cap);
    if (hair === "long") {
      // back panel down to the shoulders + slim side panels that fall
      // beside the face (kept thin and back — v1's read as slabs)
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.107, 18, 14), hairMat);
      back.scale.set(0.98, 1.62, 0.5);
      back.position.set(0, HEAD_C.y - 0.045, HEAD_C.z - 0.072);
      back.castShadow = true;
      hairGroup.add(back);
      [-1, 1].forEach((s) => {
        const panel = new THREE.Mesh(new THREE.SphereGeometry(0.107, 12, 10), hairMat);
        panel.scale.set(0.19, 1.25, 0.5);
        panel.position.set(s * 0.094, HEAD_C.y - 0.055, HEAD_C.z + 0.005);
        panel.castShadow = true;
        hairGroup.add(panel);
      });
    }
    headGroup.add(hairGroup);
  }

  // ---------- accessories ----------
  if (accessory === "peci") {
    const peci = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.092, 0.075, 20),
      new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.6 }));
    peci.scale.set(1, 1, 0.92);
    peci.position.set(0, HEAD_C.y + 0.112, HEAD_C.z - 0.002);
    peci.rotation.x = -0.03;
    peci.castShadow = true;
    headGroup.add(peci);
  } else if (accessory === "cap") {
    const capMat = shirtMat;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.116, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
    dome.scale.set(0.95, 1.02, 1.0);
    dome.position.set(0, HEAD_C.y + 0.012, HEAD_C.z);
    dome.castShadow = true;
    headGroup.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.085), capMat);
    brim.position.set(0, HEAD_C.y + 0.045, HEAD_C.z + 0.125);
    brim.rotation.x = 0.14;
    brim.castShadow = true;
    headGroup.add(brim);
  } else if (accessory === "glasses") {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.35, metalness: 0.4 });
    [-1, 1].forEach((s) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0024, 6, 20), glassMat);
      ring.position.set(s * 0.037, eyeY, faceZ(s * 0.037, eyeY) + 0.004);
      ring.rotation.y = s * 0.32;
      ring.userData.noShadow = true;
      headGroup.add(ring);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.085), glassMat);
      temple.position.set(s * 0.062, eyeY + 0.004, HEAD_C.z + 0.045);
      temple.rotation.y = s * 0.18;
      temple.userData.noShadow = true;
      headGroup.add(temple);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.003, 0.003), glassMat);
    bridge.position.set(0, eyeY + 0.004, faceZ(0, eyeY + 0.004) + 0.004);
    bridge.userData.noShadow = true;
    headGroup.add(bridge);
  }

  if (opts.scale && opts.scale !== 1) group.scale.setScalar(opts.scale);

  return {
    group,
    headGroup,
    leftArmPivot: armL.pivot,
    rightArmPivot: armR.pivot,
    leftLegPivot: legL.hip,
    rightLegPivot: legR.hip,
    leftForePivot: armL.fore,
    rightForePivot: armR.fore,
    leftKneePivot: legL.knee,
    rightKneePivot: legR.knee,
  };
};

// ---- cast presets: normal Indonesian people, matching dark eyes,
// natural skin tones, no gimmicks ----
export const HUMAN_PRESETS: Record<string, HumanOpts> = {
  // young man: light-blue shirt, dark trousers, neat black hair
  pria: { skinCol: 0xe8b48c, shirtCol: 0x7fb2e0, pantsCol: 0x2e3440, hairCol: 0x1d1a17, hair: "short", expr: "smile" },
  // young woman: cream blouse, long trousers, long black hair
  wanita: { skinCol: 0xf0c09a, shirtCol: 0xe8dcc0, pantsCol: 0x4a4458, hairCol: 0x1a1512, hair: "long", expr: "smile" },
  // father: grey shirt, grey-flecked short hair, serious-normal face
  bapak: { skinCol: 0xd9a066, shirtCol: 0x8a8d90, pantsCol: 0x33383f, hairCol: 0x8f8f8c, hair: "short", expr: "flat" },
  // mother: green blouse, long hair, warm grin
  ibu: { skinCol: 0xf3c39b, shirtCol: 0x3e7d4e, pantsCol: 0x3a3630, hairCol: 0x201812, hair: "long", expr: "grin" },
  // child: yellow tee (stage at scale 0.72 via the preset itself)
  anak: { skinCol: 0xffd9b3, shirtCol: 0xf2c230, pantsCol: 0x3a5a8a, hairCol: 0x14151a, hair: "short", expr: "grin", scale: 0.72 },
  // officer: service-blue uniform + cap, firm expression
  petugas: { skinCol: 0xe8b48c, shirtCol: 0x2456a6, pantsCol: 0x1f3350, hairCol: 0x23242a, hair: "short", expr: "stern", accessory: "cap" },
  // doctor: white coat, glasses
  dokter: { skinCol: 0xf0c09a, shirtCol: 0xf2f0ea, pantsCol: 0x4a4f57, hairCol: 0x2c2118, hair: "short", expr: "smile", accessory: "glasses" },
};

// ---- poses (pure functions of time, char3d poseStylized pattern) ----
// NOTE: poseHuman writes group.position.y for breathing/bob — stage the
// character inside a wrapper group for placement, like char3d.
export type HumanPoseMode = "idle" | "talk" | "wave" | "point" | "walk" | "cheer";

export const poseHuman = (ch: HumanChar, t: number, mode: HumanPoseMode = "idle"): void => {
  // breathing + gentle head life in every mode
  ch.group.position.y = Math.sin(t * 1.8) * 0.006;
  ch.headGroup.rotation.set(
    Math.sin(t * 1.3) * 0.012,
    Math.sin(t * 0.7) * 0.05,
    Math.sin(t * 1.1) * 0.015,
  );
  // defaults: arms hanging naturally, legs straight
  ch.rightArmPivot.rotation.set(0, 0, -0.07 + Math.sin(t * 1.8) * 0.008);
  ch.leftArmPivot.rotation.set(0, 0, 0.07 - Math.sin(t * 1.8) * 0.008);
  ch.rightForePivot.rotation.set(-0.09, 0, 0);
  ch.leftForePivot.rotation.set(-0.09, 0, 0);
  ch.rightLegPivot.rotation.set(0, 0, 0);
  ch.leftLegPivot.rotation.set(0, 0, 0);
  ch.rightKneePivot.rotation.set(0, 0, 0);
  ch.leftKneePivot.rotation.set(0, 0, 0);

  if (mode === "talk") {
    ch.rightArmPivot.rotation.x = -0.32 + Math.sin(t * 2.6) * 0.08;
    ch.rightArmPivot.rotation.z = -0.2;
    ch.leftArmPivot.rotation.x = -0.32 + Math.sin(t * 2.6 + 1.4) * 0.08;
    ch.leftArmPivot.rotation.z = 0.2;
    ch.rightForePivot.rotation.x = -0.78 + Math.sin(t * 3.1) * 0.16;
    ch.leftForePivot.rotation.x = -0.78 + Math.sin(t * 3.1 + 1.1) * 0.16;
    ch.headGroup.rotation.x = Math.sin(t * 1.9) * 0.03;
    ch.headGroup.rotation.y = Math.sin(t * 0.9) * 0.09;
  } else if (mode === "wave") {
    ch.rightArmPivot.rotation.z = -2.45 + Math.sin(t * 5.0) * 0.22;
    ch.rightArmPivot.rotation.x = -0.08;
    ch.rightForePivot.rotation.x = -0.12 + Math.sin(t * 5.0) * 0.08;
    ch.headGroup.rotation.z = -0.06;
  } else if (mode === "point") {
    ch.rightArmPivot.rotation.x = -1.5 + Math.sin(t * 2.0) * 0.03;
    ch.rightArmPivot.rotation.z = -0.04;
    ch.rightForePivot.rotation.x = -0.04;
    ch.headGroup.rotation.y = 0.04;
  } else if (mode === "walk") {
    const s = Math.sin(t * 3.6);
    ch.leftLegPivot.rotation.x = s * 0.48;
    ch.rightLegPivot.rotation.x = -s * 0.48;
    ch.leftKneePivot.rotation.x = Math.max(0, Math.sin(t * 3.6 - 0.7)) * 0.65;
    ch.rightKneePivot.rotation.x = Math.max(0, Math.sin(t * 3.6 + Math.PI - 0.7)) * 0.65;
    ch.leftArmPivot.rotation.x = -s * 0.38;
    ch.rightArmPivot.rotation.x = s * 0.38;
    ch.leftForePivot.rotation.x = -0.25;
    ch.rightForePivot.rotation.x = -0.25;
    ch.group.position.y = Math.abs(Math.cos(t * 3.6)) * 0.022;
    ch.headGroup.rotation.y = Math.sin(t * 0.7) * 0.03;
  } else if (mode === "cheer") {
    ch.rightArmPivot.rotation.z = -2.72 + Math.sin(t * 4.5) * 0.1;
    ch.leftArmPivot.rotation.z = 2.72 - Math.sin(t * 4.5) * 0.1;
    ch.rightForePivot.rotation.x = -0.15;
    ch.leftForePivot.rotation.x = -0.15;
    ch.group.position.y = Math.abs(Math.sin(t * 4.5)) * 0.045;
  }
  // "idle" = the defaults above
};
