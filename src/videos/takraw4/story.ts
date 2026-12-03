// TAKRAW CLASH v4 — 10 s REVIEW SCENE, real-sport staging +
// fighting-game feel. Deaji's v3 critiques, all addressed:
//   (1) net too close / spacing wrong -> the rally now plays over
//       a real court: server in the service circle 4.25 m from the
//       net (63% of the 6.7 m half), feeder/striker near the net,
//       fighters MOVE between back court and net.
//   (2) movement unnatural -> fighting-game timing: anticipation :
//       strike : recovery = 3:1:4, strikes land in 2-4 f, hit-stop
//       ladder (light 2f / medium 3f / skill 7f), squash on the
//       struck ball, DIRECTIONAL shake with decay, camera punch-in.
//   (3) camera too tight -> master camera pulled back (fighters
//       300/310 px), the whole court + markings visible in wides;
//       the ONE tight shot is the net shot for the spike, exactly
//       like a takraw broadcast.
//   (4) no ambient life -> drifting clouds + two bird crossings.
//   (5) realism/logic -> real techniques in rally order: flat
//       serve from the back circle, sepak sila cushion receive,
//       high slow set (peak ~2.6 m), roll spike at the net (foot
//       ~0.75 m above the tape), diving dig, soft tip. Net top is
//       0.88x player height (1.52 m vs ~1.72 m), measured.
//   (6) no slow motion -> both SKILL moves (ROLL SPIKE, SPIKE
//       TIPUAN) run through ramped slow motion (0.45x / 0.47x,
//       ~4-6 f ramps, never a hard switch).
// Sprites are v2's (public/takraw2/) except platform_clean.png —
// the baked perspective net was erased (production-takraw/
// clean_platform.py) because at this scale it topped out at
// ~0.42x player height; the comp draws a procedural net at the
// correct 0.88x instead.
// Silent composition — production-takraw/audio4/mix.wav (CC0
// samples, slow-mo-treated) is muxed at assembly; SFX_REAL below
// mirrors its cues in REAL frames.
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

// ---------------- sprite table (v2 set + cleaned platform) --------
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
  platform: [2050, 493], platform_clean: [2050, 493], rock_a: [176, 124], rock_b: [99, 71],
  rock_stack: [197, 275], tree: [415, 666],
};

// ---------------- stage geometry (720x1280 comp space) -----------
// Court pulled BACK vs v3: the platform spans past both frame
// edges, the marked court runs x 16..704 (688 px = 13.4 m), the
// net stands at its centre. Feet line = the deck plane.
export const PLAT = { w: 1240, h: 298, x: -263, y: 748 };
export const FEET_Y = 960;
export const NET_X = 360;
export const NET_TOP = 696;               // 960 - 264 = 0.88 x 300
export const NET_BOTTOM = 828;            // mesh band ~0.76 m deep
export const COURT_L = 16;
export const COURT_R = 704;
export const SERVER_JAKA_X = 142;         // 360 - 0.634 x 344
export const SERVER_JALU_X = 578;         // 360 + 0.634 x 344

// ---------------- scale lock (v4: pulled-back master) -------------
export const JAKA_SCALE = 300 / SPR.jaka_stance[1]; // 0.5525
export const JALU_SCALE = 310 / SPR.jalu_stance[1]; // 0.5391

// ---------------- time mapping: hit-stop + slow motion ------------
// ANIM time is story time at 1x. REAL time (the 300 rendered
// frames) is derived by integrating a speed curve: 1.0 normally,
// ramped slow motion inside the two skill windows, and parked at
// each contact for its hit-stop (bodies freeze; FX/shake/sound
// keep moving — those are driven by REAL-frame logic in the TSX
// where relevant, and by anim time elsewhere).
// Hit-stop ladder at 30 fps: light 2f, medium 3f, skill 7f.
export const STOPS: Array<[number, number]> = [
  [16, 2],   // serve — light
  [100, 7],  // ROLL SPIKE contact — skill/finisher
  [118, 3],  // the dig — medium
  [170, 2],  // the tip — light (deliberate subversion)
  [188, 3],  // the point bounce — medium
];
export const CRASH = 190; // Jalu's body hits the ground (anim)
// Slow-mo windows (anim): ramp in, hold, ramp out — smoothstepped.
export const SLOWMO = [
  { a0: 84, a1: 90, a2: 104, a3: 112, s: 0.45 },  // Jalu's ROLL SPIKE
  { a0: 156, a1: 161, a2: 172, a3: 180, s: 0.47 }, // Jaka's SPIKE TIPUAN
];
export const speedAt = (a: number): number => {
  let s = 1;
  for (const w of SLOWMO) {
    if (a >= w.a0 && a < w.a1) s = Math.min(s, 1 + (w.s - 1) * smooth((a - w.a0) / (w.a1 - w.a0)));
    else if (a >= w.a1 && a < w.a2) s = Math.min(s, w.s);
    else if (a >= w.a2 && a < w.a3) s = Math.min(s, w.s + (1 - w.s) * smooth((a - w.a2) / (w.a3 - w.a2)));
  }
  return s;
};
const buildAnimTable = (): number[] => {
  const SUB = 0.05;
  const table: number[] = [];
  const consumed = new Set<number>();
  let anim = 0, real = 0, park = 0;
  for (let f = 0; f < TOTAL; f++) {
    while (real < f - 1e-9) {
      const step = Math.min(SUB, f - real);
      if (park > 0) { park -= step; real += step; continue; }
      const na = anim + speedAt(anim) * step;
      let hit: number | null = null;
      for (const [sv] of STOPS) {
        if (!consumed.has(sv) && anim < sv && sv <= na) { hit = sv; break; }
      }
      if (hit !== null) {
        anim = hit; consumed.add(hit);
        park = STOPS.find(([sv]) => sv === hit)![1];
        real += step;
      } else { anim = na; real += step; }
    }
    table.push(anim);
  }
  return table;
};
export const ANIM_TABLE = buildAnimTable();
export const animFrame = (f: number): number => ANIM_TABLE[Math.max(0, Math.min(TOTAL - 1, f))];
// First REAL frame at which an anim value appears (audio cues).
export const realFrame = (a: number): number => {
  for (let f = 0; f < TOTAL; f++) if (ANIM_TABLE[f] >= a - 1e-9) return f;
  return TOTAL - 1;
};
// Slow-mo windows in REAL frames (audio treatment + TSX flashes).
export const SLOWMO_REAL = SLOWMO.map((w) => ({ f0: realFrame(w.a0), f1: realFrame(w.a3) }));

// ---------------- shots (ANIM frames, FIXED framings) -------------
// Broadcast grammar: wide whole-court MASTER, tight side-on net
// shot ONLY for the spike, medium for the second skill, wide for
// the point. Fixed framings with <=2% drift; punch-ins ride on top.
export type Shot = { f0: number; f1: number; s: number; tx: number; ty: number; driftTx: number };
export const SHOTS: Shot[] = [
  { f0: 0,   f1: 76,  s: 1.00, tx: 0, ty: 0,   driftTx: 0 },  // S1 MASTER: serve/receive/set
  { f0: 77,  f1: 103, s: 1.35, tx: 0, ty: -42, driftTx: 0 },  // S2 TIGHT NET: roll spike
  { f0: 104, f1: 147, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // S3 MASTER: drive + dig + set
  { f0: 148, f1: 187, s: 1.18, tx: 6, ty: -26, driftTx: 2 },  // S4 MEDIUM: the fake-out skill
  { f0: 188, f1: 242, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // S5 MASTER: point + victory
];
export const shotAt = (ef: number): Shot => {
  for (const sh of SHOTS) if (ef >= sh.f0 && ef <= sh.f1) return sh;
  return SHOTS[SHOTS.length - 1];
};
// camera punch-in: scale bump riding on the shot framing —
// heavy hit +8% (spike), +4% at the crash; rises fast, eases back.
const PUNCH: Array<[number, number, number]> = [
  [100, 114, 0.08], // spike contact -> settles as the drive leaves
  [190, 200, 0.04], // crash
];
export const camAt = (ef: number): { s: number; tx: number; ty: number } => {
  const sh = shotAt(ef);
  const p = clamp01((ef - sh.f0) / Math.max(1, sh.f1 - sh.f0));
  let s = sh.s * (1 + 0.02 * p);
  for (const [f0, f1, amp] of PUNCH) {
    if (ef >= f0 && ef <= f1) {
      const q = (ef - f0) / (f1 - f0);
      s *= 1 + amp * Math.sin(Math.PI * clamp01(q)) ** 1.5;
    }
  }
  return { s, tx: sh.tx + sh.driftTx * p, ty: sh.ty };
};
// DIRECTIONAL shake with decay: each event oscillates along its
// hit direction, amplitude halving roughly every 2-3 f.
type ShakeEv = { f: number; dx: number; dy: number; amp: number; dur: number };
export const SHAKES: ShakeEv[] = [
  { f: 16, dx: 1, dy: 0.3, amp: 3, dur: 6 },      // serve
  { f: 100, dx: -0.85, dy: 0.55, amp: 11, dur: 16 }, // spike — finisher class
  { f: 118, dx: -1, dy: 0.25, amp: 5, dur: 9 },   // dig
  { f: 170, dx: 0.4, dy: 0.6, amp: 2, dur: 4 },   // tip — barely a nudge
  { f: 188, dx: 0.2, dy: 1, amp: 6, dur: 10 },    // point bounce
  { f: 190, dx: 0.5, dy: 0.8, amp: 5, dur: 9 },   // crash
];
export const shakeAt = (ef: number): { x: number; y: number } => {
  let x = 0, y = 0;
  for (const e of SHAKES) {
    const d = ef - e.f;
    if (d >= 0 && d < e.dur) {
      const mag = Math.hypot(e.dx, e.dy);
      const osc = Math.cos(d * 1.9) * e.amp * Math.pow(1 - d / e.dur, 1.6);
      x += (e.dx / mag) * osc;
      y += (e.dy / mag) * osc;
    }
  }
  return { x, y };
};

// ---------------- actor tracks (ANIM frames) ----------------------
// Key = pose + bottom-centre AT frame f; the segment FROM a key
// uses that key's easing. Every kick runs anticipation : strike :
// recovery = 3:1:4 — the wind-up is posed and held, the strike
// pose arrives in 2-4 f, the recovery settles slowly with a bob.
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
  { f: 0, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "lin" },          // server, deep back circle
  { f: 6, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "out" },
  { f: 8, pose: "jaka_serve", x: 148, y: FEET_Y, ez: "out" },           // the toss (arm up)
  { f: 12, pose: "jaka_crouch", x: 168, y: FEET_Y, ez: "out" },         // anticipation: step + load
  { f: 15, pose: "jaka_kick", x: 185, y: 955, ez: "lin" },              // STRIKE (3 f in)
  { f: 20, pose: "jaka_kick", x: 186, y: 958, ez: "out" },              // contact A16 inside the hold
  { f: 24, pose: "jaka_stance", x: 180, y: FEET_Y, squash: 0.92, ez: "out" }, // recovery landing
  { f: 30, pose: "jaka_stance", x: 176, y: FEET_Y, ez: "out" },
  { f: 34, pose: "jaka_dash", x: 205, y: FEET_Y, ez: "out" },          // reposition to mid-court
  { f: 42, pose: "jaka_dash", x: 248, y: FEET_Y, ez: "out" },
  { f: 50, pose: "jaka_stance", x: 262, y: FEET_Y, ez: "lin" },         // ready position
  { f: 104, pose: "jaka_stance", x: 262, y: FEET_Y, ez: "out" },
  { f: 108, pose: "jaka_dive", x: 232, y: 952, ez: "out" },             // dive launch (body extends right)
  { f: 118, pose: "jaka_dive", x: 177, y: 955, ez: "in" },              // DIG CONTACT A118 — hands at the ball
  { f: 126, pose: "jaka_crouch", x: 205, y: FEET_Y, squash: 0.92, ez: "out" }, // scramble up
  { f: 132, pose: "jaka_stance", x: 224, y: FEET_Y, ez: "out" },
  { f: 136, pose: "jaka_dash", x: 262, y: FEET_Y, ez: "out" },          // dash in under his own set
  { f: 144, pose: "jaka_dash", x: 298, y: FEET_Y, ez: "out" },
  { f: 150, pose: "jaka_crouch", x: 306, y: FEET_Y, ez: "lin" },        // load (skill tell)
  { f: 158, pose: "jaka_jump", x: 302, y: 852, ez: "out" },             // leap
  { f: 164, pose: "jaka_spike", x: 288, y: 742, ez: "lin" },            // wind-up apex — foot cocked over the net
  { f: 170, pose: "jaka_serve", x: 282, y: 756, ez: "in" },             // TIP CONTACT A170 — soft tap instead
  { f: 178, pose: "jaka_serve", x: 286, y: 852, ez: "out" },            // descending
  { f: 186, pose: "jaka_stance", x: 294, y: FEET_Y, squash: 0.9, ez: "out" }, // landing
  { f: 192, pose: "jaka_stance", x: 292, y: FEET_Y, ez: "out" },
  { f: 198, pose: "jaka_victory", x: 288, y: FEET_Y, ez: "out" },       // POIN!
  { f: 242, pose: "jaka_victory", x: 288, y: FEET_Y },
];

export const JALU_KEYS: Key[] = [
  { f: 0, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "lin" },          // receiver, deep back
  { f: 24, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "out" },         // tracks the serve
  { f: 30, pose: "jalu_crouch", x: 572, y: FEET_Y, ez: "out" },         // RECEIVE A30 — sepak sila cushion
  { f: 36, pose: "jalu_crouch", x: 562, y: FEET_Y, ez: "out" },         // absorbs, ball pops up
  { f: 40, pose: "jalu_dash", x: 528, y: FEET_Y, ez: "out" },           // dash forward
  { f: 44, pose: "jalu_crouch", x: 484, y: FEET_Y, ez: "out" },         // SET A44 — lifts the lob
  { f: 52, pose: "jalu_dash", x: 458, y: FEET_Y, ez: "out" },           // repositions under the lob
  { f: 60, pose: "jalu_stance", x: 442, y: FEET_Y, ez: "lin" },         // watches it rise
  { f: 68, pose: "jalu_crouch", x: 438, y: FEET_Y, ez: "out" },         // load
  { f: 76, pose: "jalu_jump", x: 446, y: 838, ez: "out" },              // rise
  { f: 84, pose: "jalu_jump", x: 458, y: 748, ez: "lin" },              // slow-mo: still rising
  { f: 92, pose: "jalu_kick", x: 486, y: 776, rot: -12, ez: "lin" },    // somersault begins
  { f: 100, pose: "jalu_kick", x: 513, y: 794, rot: -26, ez: "lin" },   // SPIKE CONTACT A100 — foot at the ball
  { f: 108, pose: "jalu_kick", x: 505, y: 836, rot: -14, ez: "in" },    // rotating through, descending
  { f: 116, pose: "jalu_fall", x: 472, y: 898, rot: -5, ez: "in" },      // falling
  { f: 124, pose: "jalu_stance", x: 448, y: FEET_Y, squash: 0.88, ez: "out" }, // LANDING
  { f: 132, pose: "jalu_stance", x: 444, y: FEET_Y, ez: "out" },        // recovered
  { f: 140, pose: "jalu_stance", x: 432, y: FEET_Y, ez: "out" },        // drifts to the net
  { f: 148, pose: "jalu_jump", x: 428, y: 852, ez: "out" },             // rises for the block
  { f: 158, pose: "jalu_block", x: 420, y: 722, ez: "lin" },            // BLOCK at the net (wings up)
  { f: 168, pose: "jalu_block", x: 418, y: 706, ez: "lin" },            // apex — hanging (slow-mo)
  { f: 178, pose: "jalu_fall", x: 420, y: 806, rot: 5, ez: "in" },      // realises — falling
  { f: 184, pose: "jalu_fall", x: 424, y: 902, rot: 9, ez: "in" },
  { f: 190, pose: "jalu_fall", x: 428, y: 956, rot: 4, ez: "out" },     // CRASH A190
  { f: 198, pose: "jalu_hurt", x: 432, y: FEET_Y + 2, ez: "lin" },      // sits up, dizzy
  { f: 242, pose: "jalu_hurt", x: 432, y: FEET_Y + 2 },
];

// ---------------- ball (ANIM frames) ------------------------------
// Physics per touch type: serve FLAT and fast just over the tape;
// receive = soft cushion pop; set = the ONE slow ball (high lob,
// ~1 s hang, peak ~2.6 m); spike = steep drive, fastest at launch,
// accelerating down; tip = creeps over and drops dead.
export type BallLeg = {
  f0: number; f1: number; x0: number; y0: number; x1: number; y1: number;
  lift: number; state: "ball" | "fire" | "energy"; spin: number; ease: EaseName;
};
export const BALL_LEGS: BallLeg[] = [
  { f0: 6,   f1: 16,  x0: 158, y0: 896, x1: 302, y1: 721, lift: 14, state: "ball", spin: 40, ease: "out" },  // the toss
  { f0: 16,  f1: 30,  x0: 302, y0: 721, x1: 560, y1: 898, lift: 135, state: "ball", spin: 260, ease: "out" }, // SERVE — flat, skims the tape
  { f0: 30,  f1: 44,  x0: 560, y0: 898, x1: 488, y1: 874, lift: 118, state: "ball", spin: 60, ease: "lin" },  // cushion pop-up
  { f0: 44,  f1: 76,  x0: 488, y0: 874, x1: 424, y1: 552, lift: 205, state: "ball", spin: 45, ease: "lin" },  // SET — high slow lob
  { f0: 76,  f1: 100, x0: 424, y0: 552, x1: 424, y1: 548, lift: 6, state: "ball", spin: 12, ease: "lin" },    // hangs at the top
  { f0: 100, f1: 118, x0: 424, y0: 548, x1: 262, y1: 872, lift: 8, state: "fire", spin: 340, ease: "in" },    // ROLL SPIKE drive — steep
  { f0: 118, f1: 150, x0: 262, y0: 872, x1: 348, y1: 512, lift: 200, state: "ball", spin: 90, ease: "lin" },  // dig lob (Jaka's set)
  { f0: 150, f1: 170, x0: 348, y0: 512, x1: 352, y1: 504, lift: 5, state: "ball", spin: 10, ease: "lin" },    // hangs at the peak
  { f0: 170, f1: 188, x0: 352, y0: 504, x1: 374, y1: 938, lift: -6, state: "ball", spin: 130, ease: "in" },     // the tip: creeps, drops dead
  { f0: 188, f1: 198, x0: 374, y0: 938, x1: 386, y1: 944, lift: 30, state: "ball", spin: 60, ease: "lin" },   // the point bounce
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 158, 896], [198, 386, 944],
];
// ball squash at the heavy contacts (struck side, ~2 f)
const SQUASH_WIN: Array<[number, number, number, number]> = [
  // [f0, f1, scaleY, scaleX]
  [16, 18, 0.92, 1.05], [100, 103, 0.82, 1.12], [118, 120, 0.88, 1.08], [188, 190, 0.9, 1.06],
];
export const ballAt = (ef: number): { x: number; y: number; state: string; rot: number; leg: number; sqX: number; sqY: number } => {
  let sqX = 1, sqY = 1;
  for (const [f0, f1, sy, sx] of SQUASH_WIN) {
    if (ef >= f0 && ef <= f1) { sqY = sy; sqX = sx; }
  }
  for (let i = 0; i < BALL_LEGS.length; i++) {
    const leg = BALL_LEGS[i];
    if (ef >= leg.f0 && ef <= leg.f1) {
      const p = (ef - leg.f0) / Math.max(1, leg.f1 - leg.f0);
      const pe = easeByName(leg.ease, p);
      const x = lerp(leg.x0, leg.x1, pe);
      const y = lerp(leg.y0, leg.y1, pe) - Math.sin(Math.PI * clamp01(p)) * leg.lift;
      return { x, y, state: leg.state, rot: leg.spin * p, leg: i, sqX, sqY };
    }
  }
  let rest = BALL_REST[0];
  for (const r of BALL_REST) if (ef >= r[0]) rest = r;
  return { x: rest[1], y: rest[2], state: "ball", rot: 0, leg: -1, sqX, sqY };
};

// ---------------- HUD timelines (ANIM frames) ---------------------
export const healthAt = (ef: number, who: "jaka" | "jalu"): number => {
  const events: Record<string, Array<[number, number]>> = {
    jaka: [],
    jalu: [[192, 85]], // -15% on the point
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
  for (const [f0, v] of [[16, 1], [30, 2], [44, 3], [100, 4], [118, 5], [150, 6], [170, 7], [188, 8]] as Array<[number, number]>) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => (ef >= 190 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean; skill?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 80, f1: 106, text: "ROLL SPIKE!", skill: true },
  { f0: 150, f1: 178, text: "SPIKE TIPUAN!", skill: true },
  { f0: 198, f1: 232, text: "POIN PENIPUAN!", big: true },
];

// Skill activation frames (aura + screen flash + popup timing).
export const SKILL1 = 78;
export const SKILL2 = 148;

// SFX cue frames in REAL frames — mirror of production-takraw/audio4.
// Contacts: serve 16, receive 33, set 47, spike 118, dig 152,
// tip 219, point boom 245, crash 250. Slow-mo real windows:
// W1 87..146, W2 193..237.
export const SFX_REAL = {
  serveWhoosh: 13, serveHit: 16,
  receiveTap: 33, jaluDash: 41, setTap: 47,
  skill1Charge: 81, spikeWhoosh: 107, spikeHit: 118, driveWhoosh: 136,
  digWhoosh: 145, digHit: 152, scramble: 163,
  skill2Riser: 185, windupWhoosh: 204, tipHit: 219,
  pointBoom: 245, whistle: 249, crashThud: 250,
  fanfare: 254, confettiPop: 258,
};
