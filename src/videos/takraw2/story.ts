// TAKRAW CLASH v2 — 10 s REVIEW SCENE (deaji 2026-12-03).
// Method v4, 2D route. Fixes the six v1 critiques: (1) locked
// per-character scale (one px-per-native factor per fighter, so
// no pose ever changes size) + many more poses/FX; (2) Jalu is
// flipped so the fighters FACE each other; (3) the arena is
// proportioned to the fighters (370/380 px on a 1060 px court);
// (4) a real camera rig (push / zoom / pan / shake) with parallax
// layers 0.25 / 0.55 / 1.0 / 1.2; (5) the chunky stylised-3D
// style of the approved v2 sheets; (6) FX on every beat.
// Sprites: production-takraw/cut_sprites_v2.py -> public/takraw2/.
// Silent composition — production-takraw/audio2/mix.wav is muxed
// at assembly. SFX cue frames there mirror the beats below.
export const FPS = 30;
export const TOTAL = 300; // 10.0 s

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.4, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

// ---------------- sprite table (production-takraw/sprites-v2.json)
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
export const FEET_Y = 960; // = PLAT.y + 0.775 * PLAT.h (surface front edge)
export const NET_X = 420;  // mid-net in comp space (posts at 365 / 482)

// ---------------- scale lock (critique #1/#3) ---------------------
// ONE factor per character, derived from the stance pose: Jaka's
// stance renders exactly 370 px tall, Jalu's exactly 380 px. Every
// other pose uses the SAME factor, so sizes can never drift.
export const JAKA_SCALE = 370 / SPR.jaka_stance[1]; // 0.6814
export const JALU_SCALE = 380 / SPR.jalu_stance[1]; // 0.6609

// ---------------- hit-stop ----------------------------------------
// Freeze windows in REAL frames: [from, to). Block contact is anim
// frame 92, the point bounce is anim frame 254.
export const animFrame = (f: number): number => {
  if (f < 92) return f;
  if (f < 95) return 92;
  if (f < 257) return f - 3;
  if (f < 260) return 254;
  return f - 6;
};

// ---------------- actor keyframe tracks (ANIM frames) -------------
// Key: at frame f the actor IS this pose, bottom-centre at (x, y).
// Between keys the position eases (easeInOut); the pose swaps AT
// the key — the game-asset held-frame feel. squash multiplies h.
export type Key = { f: number; pose: string; x: number; y: number; squash?: number; rot?: number };
export type PoseState = { pose: string; x: number; y: number; squash: number; rot: number };

export const sampleTrack = (keys: Key[], ef: number): PoseState => {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= ef) i++;
  const cur = keys[i];
  const nxt = keys[Math.min(i + 1, keys.length - 1)];
  const span = Math.max(1, nxt.f - cur.f);
  const p = nxt === cur ? 0 : easeInOut((ef - cur.f) / span);
  return {
    pose: cur.pose,
    x: lerp(cur.x, nxt.x, p),
    y: lerp(cur.y, nxt.y, p),
    squash: lerp(cur.squash ?? 1, nxt.squash ?? 1, p),
    rot: lerp(cur.rot ?? 0, nxt.rot ?? 0, p),
  };
};

export const JAKA_KEYS: Key[] = [
  { f: 0, pose: "jaka_stance", x: 215, y: FEET_Y },
  { f: 28, pose: "jaka_stance", x: 215, y: FEET_Y },
  { f: 34, pose: "jaka_dash", x: 242, y: FEET_Y },
  { f: 44, pose: "jaka_jump", x: 264, y: 872 },
  { f: 54, pose: "jaka_spike", x: 276, y: 716 },
  { f: 62, pose: "jaka_spike", x: 278, y: 690 },
  { f: 70, pose: "jaka_spike", x: 272, y: 796 },
  { f: 78, pose: "jaka_stance", x: 250, y: FEET_Y, squash: 0.88 },
  { f: 86, pose: "jaka_stance", x: 224, y: FEET_Y },
  { f: 140, pose: "jaka_stance", x: 218, y: FEET_Y },
  { f: 148, pose: "jaka_dash", x: 238, y: FEET_Y },
  { f: 156, pose: "jaka_dive", x: 241, y: 752 },
  { f: 172, pose: "jaka_dive", x: 241, y: 745 },
  { f: 182, pose: "jaka_stance", x: 252, y: FEET_Y, squash: 0.9 },
  { f: 196, pose: "jaka_crouch", x: 262, y: FEET_Y },
  { f: 206, pose: "jaka_jump", x: 272, y: 850 },
  { f: 214, pose: "jaka_spike", x: 280, y: 700 },
  { f: 222, pose: "jaka_spike", x: 282, y: 678 },
  { f: 230, pose: "jaka_serve", x: 300, y: 700 },
  { f: 238, pose: "jaka_serve", x: 296, y: 800 },
  { f: 246, pose: "jaka_stance", x: 270, y: FEET_Y, squash: 0.9 },
  { f: 254, pose: "jaka_stance", x: 248, y: FEET_Y },
  { f: 264, pose: "jaka_stance", x: 238, y: FEET_Y },
  { f: 272, pose: "jaka_victory", x: 238, y: FEET_Y },
  { f: 282, pose: "jaka_victory", x: 238, y: FEET_Y - 8 },
  { f: 294, pose: "jaka_victory", x: 238, y: FEET_Y },
];

export const JALU_KEYS: Key[] = [
  { f: 0, pose: "jalu_stance", x: 530, y: FEET_Y },
  { f: 84, pose: "jalu_stance", x: 518, y: FEET_Y },
  { f: 90, pose: "jalu_block", x: 500, y: 928 },
  { f: 92, pose: "jalu_block", x: 498, y: 922 },
  { f: 100, pose: "jalu_block", x: 502, y: 948 },
  { f: 108, pose: "jalu_stance", x: 522, y: FEET_Y, squash: 0.92 },
  { f: 118, pose: "jalu_stance", x: 530, y: FEET_Y },
  { f: 124, pose: "jalu_crouch", x: 526, y: FEET_Y },
  { f: 130, pose: "jalu_kick", x: 520, y: 800 },
  { f: 138, pose: "jalu_kick", x: 516, y: 828 },
  { f: 146, pose: "jalu_stance", x: 524, y: FEET_Y, squash: 0.9 },
  { f: 160, pose: "jalu_stance", x: 528, y: FEET_Y },
  { f: 200, pose: "jalu_stance", x: 530, y: FEET_Y },
  { f: 212, pose: "jalu_jump", x: 512, y: 830 },
  { f: 222, pose: "jalu_block", x: 492, y: 790 },
  { f: 230, pose: "jalu_block", x: 490, y: 830 },
  { f: 238, pose: "jalu_fall", x: 478, y: 880, rot: -6 },
  { f: 254, pose: "jalu_fall", x: 460, y: 958, rot: -2 },
  { f: 262, pose: "jalu_fall", x: 460, y: FEET_Y, rot: 0 },
  { f: 276, pose: "jalu_hurt", x: 466, y: FEET_Y + 2 },
  { f: 294, pose: "jalu_hurt", x: 466, y: FEET_Y + 2 },
];

// ---------------- ball (ANIM frames) ------------------------------
export type BallLeg = { f0: number; f1: number; x0: number; y0: number; x1: number; y1: number; lift: number; state: "ball" | "fire" | "energy"; spin: number };
export const BALL_LEGS: BallLeg[] = [
  // toss up to Jaka's bicycle-kick foot
  { f0: 34, f1: 62, x0: 272, y0: 930, x1: 385, y1: 402, lift: -24, state: "ball", spin: 70 },
  // the spike: FIRE over the net to Jalu's block
  { f0: 62, f1: 92, x0: 385, y0: 402, x1: 472, y1: 672, lift: 64, state: "fire", spin: 300 },
  // blocked: fire knocked out, ball pops up and drops at Jalu's feet
  { f0: 92, f1: 106, x0: 472, y0: 672, x1: 512, y1: 830, lift: 110, state: "ball", spin: 140 },
  { f0: 106, f1: 118, x0: 512, y0: 830, x1: 524, y1: 932, lift: 18, state: "ball", spin: 80 },
  // Jalu tosses to his own kicking foot
  { f0: 122, f1: 132, x0: 524, y0: 932, x1: 408, y1: 566, lift: -12, state: "ball", spin: 60 },
  // Jalu's return: ENERGY back across the net
  { f0: 132, f1: 172, x0: 408, y0: 566, x1: 352, y1: 592, lift: 84, state: "energy", spin: -300 },
  // Jaka's dive connects: desperate lob that hangs over his side
  { f0: 172, f1: 196, x0: 352, y0: 592, x1: 290, y1: 600, lift: 205, state: "ball", spin: 120 },
  // the lob drops toward Jaka — he gathers it straight into the toss
  { f0: 196, f1: 210, x0: 290, y0: 600, x1: 300, y1: 700, lift: 10, state: "ball", spin: 60 },
  // the fake-out: self-toss high AS HE LEAPS, as if for a smash…
  { f0: 210, f1: 222, x0: 300, y0: 700, x1: 372, y1: 334, lift: -30, state: "ball", spin: 50 },
  { f0: 222, f1: 230, x0: 372, y0: 334, x1: 368, y1: 318, lift: 4, state: "ball", spin: 20 },
  // …but it's a soft tip: the ball dies and drops on Jalu's side
  { f0: 230, f1: 254, x0: 368, y0: 318, x1: 418, y1: 926, lift: 22, state: "ball", spin: 140 },
  { f0: 254, f1: 264, x0: 418, y0: 926, x1: 434, y1: 934, lift: 52, state: "ball", spin: 90 },
  { f0: 264, f1: 272, x0: 434, y0: 934, x1: 442, y1: 938, lift: 12, state: "ball", spin: 40 },
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 218, 936], [118, 524, 936], [272, 442, 938],
];
export const ballAt = (ef: number): { x: number; y: number; state: string; rot: number } => {
  for (const leg of BALL_LEGS) {
    if (ef >= leg.f0 && ef <= leg.f1) {
      const p = (ef - leg.f0) / Math.max(1, leg.f1 - leg.f0);
      const x = lerp(leg.x0, leg.x1, p);
      const y = lerp(leg.y0, leg.y1, p) - Math.sin(Math.PI * clamp01(p)) * leg.lift;
      return { x, y, state: leg.state, rot: leg.spin * p };
    }
  }
  let rest = BALL_REST[0];
  for (const r of BALL_REST) if (ef >= r[0]) rest = r;
  return { x: rest[1], y: rest[2], state: "ball", rot: 0 };
};

// ---------------- camera (REAL frames) ----------------------------
// {f, s, tx, ty} — scale + translate applied per parallax layer.
export type CamKey = { f: number; s: number; tx: number; ty: number };
export const CAM_KEYS: CamKey[] = [
  { f: 0, s: 1.0, tx: 0, ty: 0 },
  { f: 30, s: 1.0, tx: 0, ty: 0 },
  { f: 80, s: 1.13, tx: 26, ty: 12 },   // push toward Jaka's spike
  { f: 88, s: 1.19, tx: -34, ty: 18 },  // quick zoom to the block
  { f: 125, s: 1.08, tx: -8, ty: 6 },   // release
  { f: 160, s: 1.11, tx: 30, ty: 10 },  // pan following the energy ball
  { f: 190, s: 1.07, tx: -4, ty: 4 },
  { f: 232, s: 1.16, tx: -12, ty: 12 }, // push in on the fake-out
  { f: 262, s: 1.17, tx: -10, ty: 12 }, // the point
  { f: 300, s: 1.21, tx: 24, ty: 14 },  // push-in on Jaka's victory
];
export const camAt = (f: number): CamKey => {
  let i = 0;
  while (i + 1 < CAM_KEYS.length && CAM_KEYS[i + 1].f <= f) i++;
  const cur = CAM_KEYS[i];
  const nxt = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  const span = Math.max(1, nxt.f - cur.f);
  const p = nxt === cur ? 0 : easeInOut((f - cur.f) / span);
  return { f, s: lerp(cur.s, nxt.s, p), tx: lerp(cur.tx, nxt.tx, p), ty: lerp(cur.ty, nxt.ty, p) };
};

// ---------------- HUD timelines (ANIM frames) ---------------------
export const healthAt = (ef: number, who: "jaka" | "jalu"): number => {
  const events: Record<string, Array<[number, number]>> = {
    jaka: [],
    jalu: [[95, 92], [257, 77]], // -8% on the block, -15% on the point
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
  for (const [f0, v] of [[62, 3], [92, 4], [132, 6], [172, 7], [230, 8], [254, 9]] as Array<[number, number]>) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => (ef >= 256 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 95, f1: 124, text: "DIBLOK!" },
  { f0: 257, f1: 288, text: "SPIKE TIPUAN!", big: true },
];

// SFX cue frames (REAL frames; mirror of production-takraw/audio2)
export const SFX = {
  spikeWhoosh: 58, spikeHit: 62, blockHit: 92, blockPop: 99,
  jaluKick: 131, diveWhoosh: 159, diveHit: 175, divePop: 179,
  fakeLeap: 217, tipPop: 233, bounce: 257, whistle: 260,
  ding: 268, sting: 272, confettiPop: 276,
};
