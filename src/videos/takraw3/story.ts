// TAKRAW CLASH v3 — 10 s REVIEW SCENE, rebuilt motion language.
// Deaji's verdict on v2: hits felt unnatural, scene not epic,
// movement slow and floaty "like underwater". Reference re-study
// (the original SEPAK U video) showed why: the reference is
// CUT-DRIVEN — hard cuts every 1-1.5 s to a new fixed angle, poses
// held 0.5-1 s, NOTHING glides. v3 therefore:
//   * ~8 shots with FIXED framings (instant jumps, <=2-3% drift)
//   * every action fast: bursts easeOutExpo over 4-8 f, jumps rise
//     ~6 f, falls accelerate (easeInQuad), landings recover in ~6 f
//   * hit recipe at EVERY contact: fire/energy ball ON + star burst
//     1.6x over 6 f + exactly-2-frame hit-stop + 3 f 4 px shake +
//     smoke trail puffs along the flight + feather scatter on
//     Jalu's contacts + dust ring at the striker's feet + glow
//     flash on the striking foot. Ball is FASTEST at launch
//     (easeOutCubic legs), flights across the net <= ~24 f.
// Sprites/scale lock/facing/FEET_Y are v2's (public/takraw2/).
// Silent composition — production-takraw/audio3/mix.wav (real CC0
// samples) is muxed at assembly; SFX_REAL below mirrors its cues.
export const FPS = 30;
export const TOTAL = 300; // 10.0 s of REAL frames

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeOutExpo = (x: number) => { const u = clamp01(x); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
export const easeInQuad = (x: number) => { const u = clamp01(x); return u * u; };
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.4, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
export type EaseName = "out" | "in" | "lin" | "io";
export const easeByName = (n: EaseName, x: number): number =>
  n === "out" ? easeOutExpo(x) : n === "in" ? easeInQuad(x) : n === "io" ? easeInOut(x) : clamp01(x);

// ---------------- sprite table (same as v2) -----------------------
export const SPR: Record<string, [number, number]> = {
  arch: [564, 590], barrel: [201, 243], bush_big: [336, 259], bush_small: [249, 193],
  crate: [257, 252], fx_ball: [388, 392], fx_ball_energy: [569, 497], fx_ball_fire: [599, 476],
  fx_confetti: [471, 425], fx_dust_flat: [546, 301], fx_dust_round: [488, 435],
  fx_feathers: [415, 448], fx_shockwave: [497, 512], fx_spark: [510, 430],
  fx_star: [488, 500], fx_sweat: [293, 329], fx_swoosh: [508, 355],
  jaka_block: [347, 541], jaka_crouch: [362, 511], jaka_dash: [417, 519],
  jaka_dive: [531, 388], jaka_fall: [474, 507], jaka_head_determined: [357, 337],
  jaka_head_grin: [355, 336], jaka_head_pained: [353, 336], jaka_head_shocked: [355, 337],
  jaka_head_triumphant: [353, 335], jaka_hurt: [397, 549], jaka_jump: [357, 585],
  jaka_kick: [490, 605], jaka_serve: [368, 649], jaka_serve_ball: [99, 99],
  jaka_spike: [454, 486], jaka_stance: [409, 543], jaka_victory: [358, 650],
  jalu_block: [365, 526], jalu_crouch: [348, 460], jalu_dash: [465, 524],
  jalu_dive: [489, 327], jalu_fall: [425, 447], jalu_head_annoyed: [279, 380],
  jalu_head_annoyed_b: [292, 406], jalu_head_content: [293, 405], jalu_head_grin: [275, 380],
  jalu_head_laugh: [294, 406], jalu_head_pained: [272, 380], jalu_head_pained_b: [287, 405],
  jalu_head_proud: [275, 381], jalu_head_shocked: [277, 392], jalu_head_shocked_b: [280, 404],
  jalu_hurt: [399, 526], jalu_jump: [399, 576], jalu_kick: [446, 624],
  jalu_peck: [437, 480], jalu_stance: [444, 575], jalu_taunt: [446, 442],
  jalu_victory: [418, 583], pillar_broken: [246, 430], pillar_tall: [238, 609],
  platform: [2050, 493], rock_a: [176, 124], rock_b: [99, 71], rock_stack: [197, 275],
  tree: [415, 666],
};

// ---------------- stage geometry (720x1280 comp space) -----------
export const PLAT = { w: 1060, h: 256, x: -170, y: 762 };
export const FEET_Y = 960;
export const NET_X = 420;

// ---------------- scale lock (v2, unchanged) ----------------------
export const JAKA_SCALE = 370 / SPR.jaka_stance[1]; // 0.6814
export const JALU_SCALE = 380 / SPR.jalu_stance[1]; // 0.6609

// ---------------- hit-stop ----------------------------------------
// Contacts in ANIM frames. Each contact freezes anim time for
// exactly 2 extra REAL frames (the contact value shows for 3 real
// frames total). Anim span is 0..287, real span 0..299.
export const CONTACTS = [62, 86, 130, 168, 230, 250]; // spike, block, kick, dive, tip, bounce
export const CRASH = 254; // Jalu's body hits the ground (anim)
export const animFrame = (f: number): number => {
  let extra = 0;
  for (const c of CONTACTS) {
    const start = c + extra;
    if (f < start) break;
    if (f <= start + 2) return c;
    extra += 2;
  }
  return f - extra;
};
// REAL frame at which an anim frame first appears (audio cues).
export const realFrame = (a: number): number => {
  let extra = 0;
  for (const c of CONTACTS) {
    if (a <= c) break;
    extra += 2;
  }
  return a + extra;
};

// ---------------- shots (ANIM frames, FIXED framings) -------------
// A shot is a hard cut: camAt returns the shot's framing for the
// whole shot, with at most a 2% scale drift inside it. No pans.
export type Shot = { f0: number; f1: number; s: number; tx: number; ty: number; driftTx: number };
export const SHOTS: Shot[] = [
  { f0: 0,   f1: 41,  s: 1.00, tx: 0,   ty: 0,   driftTx: 0 },  // A wide both fighters
  { f0: 42,  f1: 71,  s: 1.28, tx: 110, ty: 150, driftTx: 6 },  // B close on Jaka (spike)
  { f0: 72,  f1: 99,  s: 1.30, tx: -70, ty: 24,  driftTx: -4 }, // C net-level close (block)
  { f0: 100, f1: 137, s: 0.93, tx: 0,   ty: 8,   driftTx: 0 },  // D high wide (Jalu return)
  { f0: 138, f1: 173, s: 1.30, tx: 105, ty: 60,  driftTx: 5 },  // E close on Jaka (dive)
  { f0: 174, f1: 211, s: 1.05, tx: -6,  ty: 34,  driftTx: -3 }, // F low wide (fake-out setup)
  { f0: 212, f1: 249, s: 1.24, tx: -52, ty: 40,  driftTx: 4 },  // G net close (tip + crash)
  { f0: 250, f1: 287, s: 0.95, tx: 0,   ty: 0,   driftTx: 0 },  // H very wide (point + victory)
];
export const shotAt = (ef: number): Shot => {
  for (const sh of SHOTS) if (ef >= sh.f0 && ef <= sh.f1) return sh;
  return SHOTS[SHOTS.length - 1];
};
export const camAt = (ef: number): { s: number; tx: number; ty: number } => {
  const sh = shotAt(ef);
  const p = clamp01((ef - sh.f0) / Math.max(1, sh.f1 - sh.f0));
  return { s: sh.s * (1 + 0.02 * p), tx: sh.tx + sh.driftTx * p, ty: sh.ty };
};
// impact shake: 3 frames, 4 px, starting AT each contact (anim).
export const shakeAt = (ef: number): { x: number; y: number } => {
  for (const c of [...CONTACTS, CRASH]) {
    const d = ef - c;
    if (d >= 0 && d < 3) {
      const amp = 4 * (1 - d / 3);
      return { x: amp * Math.sin(ef * 2.9), y: amp * Math.cos(ef * 3.7) * 0.7 };
    }
  }
  return { x: 0, y: 0 };
};

// ---------------- actor tracks (ANIM frames) ----------------------
// Key = pose + bottom-centre AT frame f. The segment FROM a key to
// the next uses that key's easing: "out" (burst) / "in" (fall) /
// "lin" (idle drift) / "io" (rare). Pose swaps AT the key.
export type Key = { f: number; pose: string; x: number; y: number; squash?: number; rot?: number; ez?: EaseName };
export type PoseState = { pose: string; x: number; y: number; squash: number; rot: number };
export const sampleTrack = (keys: Key[], ef: number): PoseState => {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= ef) i++;
  const cur = keys[i];
  const nxt = keys[Math.min(i + 1, keys.length - 1)];
  const span = Math.max(1, nxt.f - cur.f);
  const p = nxt === cur ? 0 : easeByName(cur.ez ?? "out", (ef - cur.f) / span);
  return {
    pose: cur.pose,
    x: lerp(cur.x, nxt.x, p),
    y: lerp(cur.y, nxt.y, p),
    squash: lerp(cur.squash ?? 1, nxt.squash ?? 1, p),
    rot: lerp(cur.rot ?? 0, nxt.rot ?? 0, p),
  };
};

export const JAKA_KEYS: Key[] = [
  { f: 0, pose: "jaka_stance", x: 215, y: FEET_Y, ez: "lin" },
  { f: 30, pose: "jaka_stance", x: 215, y: FEET_Y, ez: "out" },
  { f: 32, pose: "jaka_crouch", x: 220, y: FEET_Y, ez: "out" },   // 2 f anticipation
  { f: 34, pose: "jaka_serve", x: 224, y: FEET_Y, ez: "out" },    // the toss
  { f: 40, pose: "jaka_stance", x: 218, y: FEET_Y, ez: "out" },
  { f: 44, pose: "jaka_dash", x: 246, y: FEET_Y, ez: "out" },     // dash burst
  { f: 48, pose: "jaka_dash", x: 262, y: FEET_Y, ez: "out" },
  { f: 54, pose: "jaka_jump", x: 270, y: 806, ez: "out" },        // rise ~6 f
  { f: 58, pose: "jaka_spike", x: 278, y: 712, ez: "lin" },
  { f: 62, pose: "jaka_spike", x: 280, y: 690, ez: "in" },        // CONTACT C1
  { f: 72, pose: "jaka_stance", x: 252, y: FEET_Y, squash: 0.88, ez: "out" }, // fall 10 f, land
  { f: 76, pose: "jaka_stance", x: 240, y: FEET_Y, ez: "lin" },   // recovered in 4 f
  { f: 140, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "out" },
  { f: 146, pose: "jaka_dash", x: 240, y: FEET_Y, ez: "out" },
  { f: 152, pose: "jaka_dive", x: 246, y: 762, ez: "lin" },
  { f: 168, pose: "jaka_dive", x: 250, y: 742, ez: "in" },        // CONTACT C4 (the save)
  { f: 176, pose: "jaka_dive", x: 252, y: 838, ez: "out" },       // slide down
  { f: 182, pose: "jaka_stance", x: 256, y: FEET_Y, squash: 0.9, ez: "out" }, // up fast
  { f: 188, pose: "jaka_stance", x: 258, y: FEET_Y, ez: "out" },
  { f: 196, pose: "jaka_crouch", x: 262, y: FEET_Y, ez: "out" },  // gather the lob
  { f: 206, pose: "jaka_serve", x: 266, y: FEET_Y, ez: "out" },   // self-toss
  { f: 212, pose: "jaka_stance", x: 268, y: FEET_Y, ez: "out" },
  { f: 218, pose: "jaka_jump", x: 274, y: 838, ez: "lin" },       // the big leap
  { f: 224, pose: "jaka_spike", x: 282, y: 700, ez: "lin" },      // wind-up apex (fake!)
  { f: 230, pose: "jaka_serve", x: 300, y: 706, ez: "in" },       // CONTACT C5 — soft tap
  { f: 240, pose: "jaka_serve", x: 298, y: 812, ez: "out" },
  { f: 246, pose: "jaka_stance", x: 272, y: FEET_Y, squash: 0.9, ez: "lin" },
  { f: 256, pose: "jaka_stance", x: 258, y: FEET_Y, ez: "out" },
  { f: 262, pose: "jaka_victory", x: 248, y: FEET_Y, ez: "out" },
  { f: 270, pose: "jaka_victory", x: 248, y: FEET_Y - 8, ez: "out" },
  { f: 278, pose: "jaka_victory", x: 248, y: FEET_Y, ez: "lin" },
  { f: 287, pose: "jaka_victory", x: 248, y: FEET_Y },
];

export const JALU_KEYS: Key[] = [
  { f: 0, pose: "jalu_stance", x: 530, y: FEET_Y, ez: "lin" },
  { f: 78, pose: "jalu_stance", x: 522, y: FEET_Y, ez: "out" },
  { f: 82, pose: "jalu_block", x: 504, y: 930, ez: "lin" },       // steps in
  { f: 86, pose: "jalu_block", x: 500, y: 922, ez: "out" },       // CONTACT C2
  { f: 92, pose: "jalu_block", x: 504, y: 948, ez: "out" },       // recoil
  { f: 96, pose: "jalu_stance", x: 520, y: FEET_Y, squash: 0.92, ez: "lin" }, // landed, back in stance
  { f: 112, pose: "jalu_stance", x: 528, y: FEET_Y, ez: "out" },
  { f: 118, pose: "jalu_crouch", x: 526, y: FEET_Y, ez: "out" },  // set the ball
  { f: 124, pose: "jalu_jump", x: 522, y: 806, ez: "lin" },       // rise 6 f
  { f: 130, pose: "jalu_kick", x: 518, y: 792, ez: "in" },        // CONTACT C3
  { f: 138, pose: "jalu_kick", x: 516, y: 838, ez: "out" },       // fall
  { f: 144, pose: "jalu_stance", x: 524, y: FEET_Y, squash: 0.9, ez: "lin" },
  { f: 200, pose: "jalu_stance", x: 530, y: FEET_Y, ez: "out" },
  { f: 206, pose: "jalu_jump", x: 516, y: 838, ez: "lin" },       // he commits EARLY
  { f: 214, pose: "jalu_block", x: 498, y: 796, ez: "in" },       // apex block — no ball
  { f: 224, pose: "jalu_block", x: 494, y: 818, ez: "in" },       // hanging, then falling
  { f: 234, pose: "jalu_fall", x: 486, y: 862, rot: -4, ez: "in" },
  { f: 244, pose: "jalu_fall", x: 472, y: 916, rot: -6, ez: "in" },
  { f: 254, pose: "jalu_fall", x: 462, y: 958, rot: -2, ez: "out" }, // CRASH
  { f: 262, pose: "jalu_fall", x: 462, y: FEET_Y, rot: 0, ez: "out" },
  { f: 270, pose: "jalu_hurt", x: 468, y: FEET_Y + 2, ez: "lin" },
  { f: 287, pose: "jalu_hurt", x: 468, y: FEET_Y + 2 },
];

// ---------------- ball (ANIM frames) ------------------------------
// ease: "out" = fastest at launch (powered shots), "in" =
// accelerating drop, "lin" = arcs carried by the sin lift.
export type BallLeg = {
  f0: number; f1: number; x0: number; y0: number; x1: number; y1: number;
  lift: number; state: "ball" | "fire" | "energy"; spin: number; ease: EaseName;
};
export const BALL_LEGS: BallLeg[] = [
  { f0: 34, f1: 50, x0: 272, y0: 932, x1: 352, y1: 430, lift: -12, state: "ball", spin: 50, ease: "out" },   // Jaka's toss
  { f0: 50, f1: 62, x0: 352, y0: 430, x1: 388, y1: 405, lift: 16, state: "ball", spin: 30, ease: "lin" },    // settles to the foot
  { f0: 62, f1: 86, x0: 388, y0: 405, x1: 478, y1: 650, lift: 34, state: "fire", spin: 320, ease: "out" },   // THE SPIKE — 24 f
  { f0: 86, f1: 100, x0: 478, y0: 650, x1: 520, y1: 905, lift: 135, state: "ball", spin: 120, ease: "lin" }, // blocked: pops up, drops
  { f0: 100, f1: 112, x0: 520, y0: 905, x1: 528, y1: 932, lift: 24, state: "ball", spin: 60, ease: "lin" }, // settle bounce
  { f0: 118, f1: 130, x0: 528, y0: 934, x1: 415, y1: 560, lift: -10, state: "ball", spin: 50, ease: "out" }, // Jalu's self-toss
  { f0: 130, f1: 152, x0: 415, y0: 560, x1: 330, y1: 600, lift: 70, state: "energy", spin: -320, ease: "out" }, // ENERGY return — 22 f
  { f0: 152, f1: 168, x0: 330, y0: 600, x1: 302, y1: 698, lift: 8, state: "energy", spin: -120, ease: "in" },   // dying drop to the dive
  { f0: 168, f1: 196, x0: 302, y0: 698, x1: 292, y1: 585, lift: 195, state: "ball", spin: 110, ease: "lin" },    // the save lob — hangs
  { f0: 196, f1: 204, x0: 292, y0: 585, x1: 298, y1: 692, lift: 4, state: "ball", spin: 40, ease: "in" },        // drops into his hands
  { f0: 208, f1: 222, x0: 298, y0: 700, x1: 368, y1: 330, lift: -18, state: "ball", spin: 45, ease: "out" },    // fake-out self-toss
  { f0: 222, f1: 230, x0: 368, y0: 330, x1: 372, y1: 320, lift: 5, state: "ball", spin: 15, ease: "lin" },       // hangs at the peak…
  { f0: 230, f1: 250, x0: 372, y0: 320, x1: 424, y1: 928, lift: 12, state: "ball", spin: 150, ease: "in" },      // …and dies: steep drop
  { f0: 250, f1: 258, x0: 424, y0: 928, x1: 438, y1: 934, lift: 42, state: "ball", spin: 80, ease: "lin" },      // the point bounce
  { f0: 258, f1: 266, x0: 438, y0: 934, x1: 446, y1: 938, lift: 9, state: "ball", spin: 30, ease: "lin" },       // settle
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 272, 932], [112, 528, 934], [204, 298, 696], [266, 446, 938],
];
export const ballAt = (ef: number): { x: number; y: number; state: string; rot: number; leg: number } => {
  for (let i = 0; i < BALL_LEGS.length; i++) {
    const leg = BALL_LEGS[i];
    if (ef >= leg.f0 && ef <= leg.f1) {
      const p = (ef - leg.f0) / Math.max(1, leg.f1 - leg.f0);
      const pe = easeByName(leg.ease, p);
      const x = lerp(leg.x0, leg.x1, pe);
      const y = lerp(leg.y0, leg.y1, pe) - Math.sin(Math.PI * clamp01(p)) * leg.lift;
      return { x, y, state: leg.state, rot: leg.spin * p, leg: i };
    }
  }
  let rest = BALL_REST[0];
  for (const r of BALL_REST) if (ef >= r[0]) rest = r;
  return { x: rest[1], y: rest[2], state: "ball", rot: 0, leg: -1 };
};

// ---------------- HUD timelines (ANIM frames) ---------------------
export const healthAt = (ef: number, who: "jaka" | "jalu"): number => {
  const events: Record<string, Array<[number, number]>> = {
    jaka: [],
    jalu: [[89, 92], [253, 77]], // -8% on the block, -15% on the point
  };
  let v = 100;
  for (const [f0, target] of events[who]) {
    if (ef >= f0) v = lerp(v, target, smooth((ef - f0) / 12));
    else break;
  }
  return v;
};
export const rallyAt = (ef: number): number => {
  let r = 0;
  for (const [f0, v] of [[62, 3], [86, 4], [130, 6], [168, 7], [230, 8], [250, 9]] as Array<[number, number]>) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => (ef >= 252 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 89, f1: 116, text: "DIBLOK!" },
  { f0: 253, f1: 284, text: "SPIKE TIPUAN!", big: true },
];

// SFX cue frames in REAL frames — mirror of production-takraw/audio3.
// Contacts: spike 62, block 88, kick 134, dive 174, tip 238,
// bounce 260, crash 266, confetti 270.
export const SFX_REAL = {
  dashWhoosh: 46, spikeWhoosh: 54, spikeHit: 62,
  blockWhoosh: 80, blockHit: 88,
  chargeStart: 128, kickWhoosh: 126, kickHit: 134,
  diveWhoosh: 166, diveHit: 174,
  riserStart: 210, windupWhoosh: 228, tipHit: 238,
  bounceBoom: 260, whistle: 261, fanfare: 264,
  crashThud: 266, confettiPop: 270,
};
