// TAKRAW CLASH — fighting-game STYLE TEST (deaji 2026-12-03).
// Method v4, 2D route: Flow-generated sheets cut into alpha
// sprites (production-takraw/cut_sprites.py -> public/takraw/),
// animated FRAME-BASED like a 2D game (pose swaps on beats, held
// frames, hit-stop, squash) over a layered sprite stage, with a
// fully code-drawn HUD. Silent composition — the synthesised
// music+SFX mix (production-takraw/audio/mix.wav) is muxed at
// assembly. SFX cue frames in make_mix.py mirror BEATS below.
export const FPS = 30;
export const TOTAL = 540; // 18.0 s

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (x: number) => {
  const c1 = 1.4, c3 = c1 + 1, u = clamp01(x);
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

// ---------------- sprite table (production-takraw/sprites.json) --
export const SPR: Record<string, [number, number]> = {
  arch: [415, 533], court: [2752, 1172],
  fx_ball: [456, 457], fx_ball_energy: [675, 625], fx_ball_fire: [747, 675],
  fx_explosion: [615, 570], fx_feathers: [560, 546], fx_ink: [560, 580],
  fx_smoke: [548, 533], fx_speedlines: [590, 561],
  island_falls_a: [495, 580], island_falls_b: [422, 540], island_falls_c: [468, 557],
  island_falls_d: [475, 543], island_small: [273, 257],
  jaka_back: [406, 760], jaka_fall: [600, 485], jaka_front: [473, 763],
  jaka_head_determined: [365, 379], jaka_head_grin: [380, 384], jaka_head_pained: [341, 344],
  jaka_head_shocked: [349, 349], jaka_head_triumphant: [338, 351], jaka_side: [389, 776],
  jaka_spike: [596, 584], jaka_spin: [587, 608], jaka_stance: [466, 606],
  jalu_back: [447, 584], jalu_block: [410, 543], jalu_fall: [564, 442],
  jalu_front: [480, 587], jalu_head_annoyed: [301, 380], jalu_head_grin: [302, 384],
  jalu_head_pained: [302, 382], jalu_head_proud: [302, 383], jalu_head_shocked: [301, 375],
  jalu_kick: [565, 530], jalu_side: [427, 577], jalu_stance: [459, 534],
  maple_a: [416, 310], maple_b: [570, 344], maple_c: [500, 331], maple_small: [244, 227],
  pillar_broken_a: [197, 535], pillar_broken_b: [198, 451], pillar_broken_c: [199, 510],
  pillar_broken_vines: [198, 565], pillar_mid: [209, 555],
  pillar_tall_a: [209, 704], pillar_tall_b: [209, 704], pillar_tall_c: [210, 702], pillar_tall_d: [205, 701],
  stage_bg: [1536, 2752],
};

// ---------------- stage geometry (720x1280) ----------------------
export const COURT = { w: 920, h: 392, x: -100, y: 845 };
export const SURFACE_Y = 1015;      // back edge of the court top
export const FEET_Y = 1038;         // where fighters' feet plant
export const NET_TOP_Y = 918;       // ball must cross above this
export const NET_CX = 360;

// ---------------- hit-stop ---------------------------------------
// Freeze windows [from, to): animation time stops, poses hold.
export const FREEZES: Array<[number, number]> = [[58, 61], [88, 91], [172, 175], [240, 243]];
export const animFrame = (f: number): number => {
  let acc = 0;
  for (const [a, b] of FREEZES) {
    if (f >= b) acc += b - a;
    else if (f >= a) return a - acc; // inside a freeze: hold the start
  }
  return f - acc;
};

// ---------------- actor keyframe tracks --------------------------
// A key: at frame f the actor IS this pose at (x, yFeet). Between
// keys the position eases (easeInOut) but the pose swaps AT keys —
// the game-asset held-frame feel. squash multiplies height.
export type Key = { f: number; pose: string; x: number; y: number; h: number; squash?: number; flip?: boolean; rot?: number };
export type PoseState = { pose: string; x: number; y: number; h: number; squash: number; flip: boolean; rot: number };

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
    h: lerp(cur.h, nxt.h, p),
    squash: lerp(cur.squash ?? 1, nxt.squash ?? 1, p),
    flip: cur.flip ?? false,
    rot: lerp(cur.rot ?? 0, nxt.rot ?? 0, p),
  };
};

const JH = 330; // Jaka display height on court
const UH = 318; // Jalu display height on court
export const JAKA_KEYS: Key[] = [
  { f: 0, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
  { f: 45, pose: "jaka_stance", x: 215, y: FEET_Y + 14, h: JH, squash: 0.92 },
  { f: 52, pose: "jaka_spike", x: 240, y: 800, h: 345 },
  { f: 58, pose: "jaka_spike", x: 250, y: 762, h: 345 },
  { f: 66, pose: "jaka_spike", x: 245, y: 880, h: 345 },
  { f: 74, pose: "jaka_stance", x: 228, y: FEET_Y + 4, h: JH, squash: 0.9 },
  { f: 82, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
  { f: 148, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
  { f: 158, pose: "jaka_stance", x: 252, y: FEET_Y + 24, h: JH, squash: 0.84 },
  { f: 166, pose: "jaka_spin", x: 245, y: FEET_Y - 10, h: 340 },
  { f: 172, pose: "jaka_spin", x: 240, y: 782, h: 340 },
  { f: 180, pose: "jaka_spin", x: 238, y: 920, h: 340 },
  { f: 188, pose: "jaka_stance", x: 222, y: FEET_Y + 3, h: JH, squash: 0.92 },
  { f: 196, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
  { f: 218, pose: "jaka_stance", x: 215, y: FEET_Y + 12, h: JH, squash: 0.93 },
  { f: 228, pose: "jaka_spike", x: 238, y: 832, h: 345 },
  { f: 240, pose: "jaka_spike", x: 252, y: 738, h: 345 },
  { f: 250, pose: "jaka_spike", x: 246, y: 900, h: 345 },
  { f: 258, pose: "jaka_stance", x: 230, y: FEET_Y + 4, h: JH, squash: 0.9 },
  { f: 268, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
  { f: 540, pose: "jaka_stance", x: 215, y: FEET_Y, h: JH },
];

export const JALU_KEYS: Key[] = [
  { f: 0, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 80, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 88, pose: "jalu_block", x: 492, y: FEET_Y - 18, h: UH },
  { f: 100, pose: "jalu_block", x: 495, y: FEET_Y - 6, h: UH },
  { f: 108, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 126, pose: "jalu_stance", x: 505, y: FEET_Y + 12, h: UH, squash: 0.93 },
  { f: 132, pose: "jalu_kick", x: 492, y: 802, h: 330 },
  { f: 140, pose: "jalu_kick", x: 498, y: 922, h: 330 },
  { f: 148, pose: "jalu_stance", x: 505, y: FEET_Y + 3, h: UH, squash: 0.94 },
  { f: 190, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 196, pose: "jalu_block", x: 498, y: FEET_Y - 10, h: UH },
  { f: 204, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 232, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 240, pose: "jalu_block", x: 450, y: 832, h: UH },
  { f: 252, pose: "jalu_block", x: 462, y: 952, h: UH },
  { f: 260, pose: "jalu_stance", x: 478, y: FEET_Y + 4, h: UH, squash: 0.9 },
  { f: 268, pose: "jalu_stance", x: 490, y: FEET_Y, h: UH },
  { f: 276, pose: "jalu_fall", x: 445, y: FEET_Y - 46, h: 300, rot: -10 },
  { f: 288, pose: "jalu_fall", x: 420, y: FEET_Y - 14, h: 300, rot: -4 },
  { f: 330, pose: "jalu_fall", x: 420, y: FEET_Y - 2, h: 300, rot: 0 },
  { f: 345, pose: "jalu_stance", x: 470, y: FEET_Y + 8, h: UH, squash: 0.95 },
  { f: 360, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
  { f: 540, pose: "jalu_stance", x: 505, y: FEET_Y, h: UH },
];

// ---------------- ball -------------------------------------------
// Ball states along the rally. Each leg: parabola from (x0,y0) to
// (x1,y1) with peak lift; state sprite + horizontal flip so trails
// point backwards. Legs are in ANIM frames (hit-stop already out).
export type BallLeg = { f0: number; f1: number; x0: number; y0: number; x1: number; y1: number; lift: number; state: "ball" | "fire" | "energy"; spin: number };
export const BALL_LEGS: BallLeg[] = [
  // Jaka's serve toss up to his raised bicycle-kick foot (~(330,462)
  // when he is at (250,762) — the spike sprite's foot is at its TOP)
  { f0: 40, f1: 58, x0: 250, y0: 1006, x1: 330, y1: 462, lift: -30, state: "ball", spin: 80 },
  // Jaka spike -> fire over the net -> Jalu block
  { f0: 58, f1: 88, x0: 330, y0: 462, x1: 478, y1: 700, lift: 60, state: "fire", spin: 300 },
  // blocked: pops up, drops at Jalu's feet
  { f0: 88, f1: 104, x0: 478, y0: 700, x1: 512, y1: 880, lift: 130, state: "fire", spin: 160 },
  { f0: 104, f1: 118, x0: 512, y0: 880, x1: 500, y1: 1008, lift: 26, state: "ball", spin: 90 },
  // Jalu tosses up to his extended kicking foot (~(344,588))
  { f0: 124, f1: 132, x0: 500, y0: 1008, x1: 380, y1: 605, lift: -16, state: "ball", spin: 60 },
  // Jalu kick serve -> energy back at Jaka's spin-kick foot
  { f0: 132, f1: 172, x0: 380, y0: 605, x1: 306, y1: 588, lift: 90, state: "energy", spin: -320 },
  // Jaka spin return (foot ~(332,544) at (240,782)) -> fire back
  { f0: 172, f1: 198, x0: 318, y0: 566, x1: 486, y1: 716, lift: 110, state: "fire", spin: 320 },
  { f0: 198, f1: 212, x0: 486, y0: 716, x1: 502, y1: 1008, lift: 30, state: "ball", spin: 120 },
  // quick roll back across the court for Jaka's next serve
  { f0: 212, f1: 218, x0: 502, y0: 1008, x1: 250, y1: 1006, lift: 4, state: "ball", spin: -300 },
  // the fake-out: Jaka tosses high, whiffs OVER the ball; it drops
  { f0: 218, f1: 240, x0: 232, y0: 812, x1: 352, y1: 512, lift: -24, state: "ball", spin: 60 },
  { f0: 240, f1: 278, x0: 352, y0: 512, x1: 398, y1: 1006, lift: -160, state: "ball", spin: 200 },
  { f0: 278, f1: 296, x0: 398, y0: 1006, x1: 428, y1: 1010, lift: 74, state: "ball", spin: 140 },
  { f0: 296, f1: 306, x0: 428, y0: 1010, x1: 440, y1: 1014, lift: 22, state: "ball", spin: 60 },
  // chips beat: the dead ball rolls to centre court
  { f0: 412, f1: 436, x0: 440, y0: 1014, x1: 360, y1: 1012, lift: 6, state: "ball", spin: -220 },
];
// resting positions when no leg is active: [fromAnimFrame, x, y]
export const BALL_REST: Array<[number, number, number]> = [
  [0, 250, 1006],     // at Jaka's feet for the serve
  [118, 500, 1008],   // at Jalu's feet after the block
  [212, 502, 1008],   // at Jalu's feet after the spin return
  [306, 440, 1014],   // dead ball after the point
  [436, 360, 1012],   // rolled to centre court for the chips beat
];
export const ballAt = (ef: number): { x: number; y: number; state: string; rot: number; visible: boolean } => {
  for (const leg of BALL_LEGS) {
    if (ef >= leg.f0 && ef <= leg.f1) {
      const p = (ef - leg.f0) / Math.max(1, leg.f1 - leg.f0);
      const x = lerp(leg.x0, leg.x1, p);
      // lift > 0 arcs the ball UP (negative y); lift < 0 = mostly gravity drop
      const y = lerp(leg.y0, leg.y1, p) - Math.sin(Math.PI * clamp01(p)) * leg.lift;
      return { x, y, state: leg.state, rot: leg.spin * p, visible: true };
    }
  }
  let rest = BALL_REST[0];
  for (const r of BALL_REST) if (ef >= r[0]) rest = r;
  return { x: rest[1], y: rest[2], state: "ball", rot: 0, visible: ef < 450 };
};

// ---------------- HUD timelines ----------------------------------
export const healthAt = (f: number, who: "jaka" | "jalu"): number => {
  // events: [frame, target%] — value eases over 12 frames
  const events: Record<string, Array<[number, number]>> = {
    jaka: [[175, 94]],
    jalu: [[92, 92], [305, 77]],
  };
  let v = 100;
  for (const [ef0, target] of events[who]) {
    if (f >= ef0) v = lerp(v, target, smooth((f - ef0) / 12));
    else break;
  }
  return v;
};
export const rallyAt = (f: number): number => {
  let r = 0;
  for (const [ef0, v] of [[60, 4], [140, 7], [180, 10], [340, 13]] as Array<[number, number]>) {
    if (f >= ef0) r = v;
  }
  return r;
};
export const scoreAt = (f: number): [number, number] => (f >= 305 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 92, f1: 122, text: "DIBLOK!" },
  { f0: 178, f1: 208, text: "BALASAN ENERGI!" },
  { f0: 284, f1: 324, text: "SPIKE TIPUAN!", big: true },
];

// SFX cue frames (mirror of production-takraw/audio/sfx_cues.json)
export const SFX = { spike: 58, block: 88, jaluKick: 132, spin: 172, whiff: 240, bounce: 278, whistle: 300, ding: 312, sting: 452 };
