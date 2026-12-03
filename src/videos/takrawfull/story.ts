// TAKRAW CLASH — FULL EPIC MATCH (30 s, 3 rallies). Built on v8:
// same sprites, scale lock, wide divider net + hard separation
// rule, home bases, parallax, ambient life, HUD, hit-stop ladder,
// slow-mo covering ONLY wind-ups (contacts at full speed), CC0
// sound design (production-takraw/audio9).
//
// v8-review MICRO-FIXES applied throughout:
//   1. THINNER contact stacks: the white RING (fx_shockwave) is
//      REMOVED at ball contacts — a contact is fire ball ON the
//      ball + star burst (0.7x, BEHIND the actors) + foot glow +
//      swoosh. (Rings survive only at skill ACTIVATIONS and as
//      ground rings at point bounces, never stacked on the ball.)
//   2. Jalu's BLOCK APEX is lowered ~12 px and shifted ~15 px
//      back from the post (apex keys y 706->718, x 490->505), so
//      his feet never align with the post top / read as standing
//      on the net.
//   3. Jaka's TIP contact moves ~10 px toward his own side and
//      slightly lower: ball contact (368,580) -> (358,590), his
//      leap/contact anchors shift with it — the lean over the
//      tape reads less extreme; the foot still crosses the tape.
//
// MATCH: R1 = the v8 rally (Jaka 1-0). R2 (faster cutting): Jalu
// serves, Jaka's spike is BLOCKED, Jaka's diving save keeps it
// alive, Jalu's QUICK spike (no slow-mo) levels it 1-1. R3:
// MATCH POINT — the rally builds to Jaka's METEOR ROLL SPIKE
// (slow-mo W3, floor 0.35x, wind-up only; 1-frame white flash,
// 12 f hit-stop, +20% punch-in) — Jalu dives and misses, 2-1,
// end card with confetti storm + sportsmanship beat.
export const FPS = 30;
export const TOTAL = 900; // 30.0 s of REAL frames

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
  fx_star: [488, 500], fx_swoosh: [508, 355], fx_sweat: [293, 329],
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
export const PLAT = { w: 1240, h: 298, x: -263, y: 748 };
export const FEET_Y = 960;
export const NET_X = 360;
export const NET_TOP = 696;               // 960 - 264 = 0.88 x 300
export const NET_BOTTOM = 828;
export const NET_LEFT = NET_X - 120;      // 240 — wide divider panel
export const NET_RIGHT = NET_X + 120;     // 480
export const COURT_L = 16;
export const COURT_R = 704;
export const SERVER_JAKA_X = 142;         // 4.25 m from the net
export const SERVER_JALU_X = 578;
export const JAKA_HOME_X = 232;           // 2.50 m
export const JALU_HOME_X = 495;           // 2.63 m

// ---------------- scale lock --------------------------------------
export const JAKA_SCALE = 300 / SPR.jaka_stance[1]; // 0.5525
export const JALU_SCALE = 310 / SPR.jalu_stance[1]; // 0.5391

// ---------------- time mapping: hit-stop + slow motion ------------
// Hit-stop ladder at 30 fps: light 2f, medium 3-4f, skill 7f,
// SUPER 12f (the meteor contact only).
export const STOPS: Array<[number, number]> = [
  // rally 1
  [16, 2],   // serve — light
  [100, 7],  // ROLL SPIKE contact — skill
  [118, 3],  // the dig — medium
  [140, 2],  // LOB launch — light
  [208, 2],  // the tip — light (deliberate subversion)
  [222, 3],  // the point bounce — medium
  // rally 2
  [282, 2],  // Jalu serve — light
  [330, 4],  // the BLOCK — medium-heavy
  [342, 3],  // the diving save — medium
  [348, 2],  // the desperate lob — light
  [372, 5],  // the QUICK spike — heavy-short
  [380, 3],  // the point bounce — medium
  // rally 3
  [438, 2],  // Jaka serve — light
  [496, 7],  // Jalu ROLL SPIKE — skill
  [510, 3],  // the diving dig — medium
  [604, 12], // METEOR contact — SUPER
  [614, 3],  // the final bounce — medium
];
export const CRASH1 = 226; // Jalu crash, rally 1 (anim)
export const CRASH3 = 618; // Jalu crash, rally 3 (anim)
// Slow-mo windows (anim): ramp in, hold, ramp out — smoothstepped.
// Each window covers ONLY the anticipation / wind-up and its
// release ramp COMPLETES BEFORE the contact (a3 < contact), so
// every strike lands at full speed.
export const SLOWMO = [
  { a0: 70, a1: 78, a2: 90, a3: 96, s: 0.42 },   // R1 ROLL SPIKE wind-up (contact A100)
  { a0: 192, a1: 198, a2: 204, a3: 207, s: 0.44 }, // R1 TIPUAN wind-up (tip A208)
  { a0: 574, a1: 582, a2: 596, a3: 602, s: 0.35 }, // R3 METEOR wind-up — longer + deeper (contact A604)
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
export const realFrame = (a: number): number => {
  for (let f = 0; f < TOTAL; f++) if (ANIM_TABLE[f] >= a - 1e-9) return f;
  return TOTAL - 1;
};
export const SLOWMO_REAL = SLOWMO.map((w) => ({ f0: realFrame(w.a0), f1: realFrame(w.a3) }));

// ---------------- shots (ANIM frames, FIXED framings) -------------
// Broadcast grammar: wide whole-court MASTER; tight side-on net
// shot ONLY for spikes/blocks; medium for the finishes. Rally 2
// cuts FASTER (shorter masters). Fixed framings, <=2% drift.
export type Shot = { f0: number; f1: number; s: number; tx: number; ty: number; driftTx: number };
export const SHOTS: Shot[] = [
  { f0: 0,   f1: 74,  s: 1.00, tx: 0, ty: 0,   driftTx: 0 },  // R1 S1 MASTER: serve/receive/set-from-mid
  { f0: 75,  f1: 101, s: 1.22, tx: -20, ty: 30, driftTx: 0 },  // R1 S2 TIGHT NET: roll spike
  { f0: 102, f1: 186, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // R1 S3 MASTER: dig + lob + run back + long set
  { f0: 187, f1: 224, s: 1.18, tx: 6, ty: -26, driftTx: 2 },  // R1 S4 MEDIUM: tipuan vs block
  { f0: 225, f1: 277, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // R1 S5 MASTER: point + reset walk
  { f0: 278, f1: 313, s: 1.00, tx: 0, ty: 0,   driftTx: 2 },  // R2 S1 MASTER: Jalu serve/receive/set
  { f0: 314, f1: 341, s: 1.22, tx: -20, ty: 30, driftTx: 0 },  // R2 S2 TIGHT NET: spike vs BLOCK + rebound
  { f0: 342, f1: 371, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // R2 S3 MASTER: dive save + desperate lob
  { f0: 372, f1: 383, s: 1.18, tx: 6, ty: -26, driftTx: 2 },  // R2 S4 MEDIUM: quick spike + bounce
  { f0: 384, f1: 424, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // R2 S5 MASTER: point, celebrate, rise, reset
  { f0: 425, f1: 469, s: 1.00, tx: 0, ty: 0,   driftTx: 2 },  // R3 S1 MASTER: serve/receive/set
  { f0: 470, f1: 497, s: 1.22, tx: -20, ty: 30, driftTx: 0 },  // R3 S2 TIGHT NET: roll spike
  { f0: 498, f1: 565, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // R3 S3 MASTER: dig + long set + convergence
  { f0: 566, f1: 621, s: 1.30, tx: -10, ty: 40, driftTx: 0 }, // R3 S4 TIGHT: loose ball + METEOR (punch-in rides on top)
  { f0: 622, f1: 820, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // END CARD MASTER: point + confetti + sportsmanship
];
export const shotAt = (ef: number): Shot => {
  for (const sh of SHOTS) if (ef >= sh.f0 && ef <= sh.f1) return sh;
  return SHOTS[SHOTS.length - 1];
};
// camera punch-in: scale bump riding on the shot framing.
const PUNCH: Array<[number, number, number]> = [
  [100, 114, 0.08], // R1 spike contact
  [226, 236, 0.04], // R1 crash
  [330, 340, 0.05], // R2 block
  [372, 382, 0.06], // R2 quick spike
  [496, 510, 0.08], // R3 spike contact
  [604, 624, 0.20], // METEOR — the super punch-in
  [618, 628, 0.05], // R3 crash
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
// DIRECTIONAL shake with decay, aimed at every contact.
type ShakeEv = { f: number; dx: number; dy: number; amp: number; dur: number };
export const SHAKES: ShakeEv[] = [
  { f: 16, dx: 1, dy: 0.3, amp: 3, dur: 6 },        // R1 serve
  { f: 100, dx: -0.85, dy: 0.55, amp: 11, dur: 16 }, // R1 spike — finisher class
  { f: 118, dx: -1, dy: 0.25, amp: 5, dur: 9 },     // R1 dig
  { f: 140, dx: 0.85, dy: 0.3, amp: 5, dur: 9 },    // R1 lob launch
  { f: 208, dx: 0.4, dy: 0.6, amp: 2, dur: 4 },     // R1 tip — barely a nudge
  { f: 222, dx: 0.2, dy: 1, amp: 6, dur: 10 },      // R1 point bounce
  { f: 226, dx: 0.5, dy: 0.8, amp: 5, dur: 9 },     // R1 crash
  { f: 282, dx: -1, dy: 0.3, amp: 3, dur: 6 },      // R2 serve
  { f: 330, dx: 0.7, dy: 0.4, amp: 7, dur: 10 },    // R2 block
  { f: 342, dx: -1, dy: 0.25, amp: 5, dur: 9 },     // R2 dive save
  { f: 372, dx: -0.85, dy: 0.5, amp: 9, dur: 12 },  // R2 quick spike
  { f: 380, dx: 0.2, dy: 1, amp: 6, dur: 10 },      // R2 point bounce
  { f: 438, dx: 1, dy: 0.3, amp: 3, dur: 6 },       // R3 serve
  { f: 496, dx: -0.85, dy: 0.55, amp: 11, dur: 16 }, // R3 spike
  { f: 510, dx: -1, dy: 0.25, amp: 5, dur: 9 },     // R3 diving dig
  { f: 604, dx: -0.9, dy: 0.5, amp: 16, dur: 20 },  // METEOR — the biggest shake
  { f: 614, dx: 0.2, dy: 1, amp: 7, dur: 10 },      // final bounce
  { f: 618, dx: 0.5, dy: 0.8, amp: 5, dur: 9 },     // R3 crash (Jalu's missed dive)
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
// uses that key's easing. `flip` overrides the actor's default
// facing from that key on. Distances in comments are metres from
// the net plane (51.3 px per metre).
export type Key = { f: number; pose: string; x: number; y: number; squash?: number; rot?: number; flip?: boolean; ez?: EaseName };
export type PoseState = { pose: string; x: number; y: number; squash: number; rot: number; flip?: boolean };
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
    flip: cur.flip,
  };
};

export const JAKA_KEYS: Key[] = [
  // ===== RALLY 1 (v8, polished) =====
  { f: 0, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "lin" },          // server, deep back circle (4.25 m)
  { f: 6, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "out" },
  { f: 8, pose: "jaka_serve", x: 148, y: FEET_Y, ez: "out" },           // the toss (arm up)
  { f: 12, pose: "jaka_crouch", x: 168, y: FEET_Y, ez: "out" },         // anticipation: step + load
  { f: 15, pose: "jaka_kick", x: 185, y: 955, ez: "lin" },              // STRIKE (3 f in)
  { f: 20, pose: "jaka_kick", x: 186, y: 958, ez: "out" },              // contact A16 inside the hold
  { f: 24, pose: "jaka_stance", x: 180, y: FEET_Y, squash: 0.92, ez: "out" }, // recovery landing
  { f: 30, pose: "jaka_stance", x: 176, y: FEET_Y, ez: "out" },
  { f: 36, pose: "jaka_dash", x: 205, y: FEET_Y, ez: "out" },          // advance to home base
  { f: 46, pose: "jaka_dash", x: 232, y: FEET_Y, ez: "out" },
  { f: 54, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "lin" },         // HOME BASE (2.50 m)
  { f: 96, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "out" },         // tracks the spike wind-up
  { f: 100, pose: "jaka_crouch", x: 222, y: FEET_Y, squash: 0.96, ez: "out" }, // REACTION A100: brace + recoil
  { f: 105, pose: "jaka_crouch", x: 220, y: FEET_Y, squash: 0.97, ez: "out" }, // brace holds through the hit-stop
  { f: 108, pose: "jaka_dive", x: 222, y: 950, ez: "out" },             // dive launch toward the driven ball
  { f: 118, pose: "jaka_dive", x: 198, y: 953, ez: "in" },              // DIG CONTACT A118 (3.16 m)
  { f: 126, pose: "jaka_crouch", x: 205, y: FEET_Y, squash: 0.92, ez: "out" }, // scramble up
  { f: 132, pose: "jaka_stance", x: 210, y: FEET_Y, ez: "out" },
  { f: 134, pose: "jaka_dash", x: 165, y: FEET_Y, ez: "out" },          // RETREAT deep
  { f: 138, pose: "jaka_crouch", x: 150, y: FEET_Y, ez: "out" },        // load (4.09 m)
  { f: 140, pose: "jaka_kick", x: 140, y: 950, ez: "lin" },             // LOB LAUNCH A140 (4.32 m)
  { f: 146, pose: "jaka_kick", x: 142, y: 954, ez: "out" },             // contact inside the hold
  { f: 152, pose: "jaka_stance", x: 152, y: FEET_Y, squash: 0.92, ez: "out" }, // landing
  { f: 158, pose: "jaka_dash", x: 190, y: FEET_Y, ez: "out" },          // advance toward home under his own lob
  { f: 166, pose: "jaka_dash", x: 224, y: FEET_Y, ez: "out" },
  { f: 172, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "out" },        // HOME BASE again
  { f: 186, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "lin" },        // holds home, tracks the long set in
  { f: 194, pose: "jaka_crouch", x: 258, y: FEET_Y, ez: "out" },        // load (skill tell)
  { f: 198, pose: "jaka_crouch", x: 262, y: FEET_Y, ez: "out" },        // load deepens
  { f: 203, pose: "jaka_kick", x: 282, y: 800, rot: -18, ez: "in" },    // LEAP — leg cocked HIGH (the fake spike); micro-fix 3: shifted toward his side
  { f: 208, pose: "jaka_kick", x: 280, y: 812, rot: 4, ez: "in" },      // TIP CONTACT A208 — foot crosses over the tape, body does not
  { f: 211, pose: "jaka_kick", x: 278, y: 844, rot: 2, ez: "in" },      // follow-through HIGH (shoe above the tape)
  { f: 212, pose: "jaka_stance", x: 246, y: 912, squash: 0.95, ez: "out" }, // early tuck swap for the drop
  { f: 220, pose: "jaka_stance", x: 244, y: FEET_Y, squash: 0.9, ez: "out" }, // landing (2.26 m)
  { f: 226, pose: "jaka_dash", x: 238, y: FEET_Y, ez: "out" },          // RECOVERY toward home base
  { f: 232, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "out" },       // POIN! — victory AT HOME BASE
  { f: 248, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "lin" },       // victory beat holds
  // ===== reset to rally 2 =====
  { f: 256, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "out" },
  { f: 264, pose: "jaka_dash", x: 245, y: FEET_Y, ez: "out" },          // walks to his receive spot
  { f: 272, pose: "jaka_dash", x: 258, y: FEET_Y, ez: "out" },
  { f: 278, pose: "jaka_stance", x: 240, y: FEET_Y, ez: "lin" },        // receive-ready, mid court (2.34 m; sprite edge clear of the plane)
  { f: 288, pose: "jaka_stance", x: 240, y: FEET_Y, ez: "out" },        // tracks Jalu's serve
  { f: 294, pose: "jaka_crouch", x: 250, y: FEET_Y, ez: "out" },        // RECEIVE A294 — sepak sila cushion, mid court
  { f: 300, pose: "jaka_crouch", x: 256, y: FEET_Y, ez: "out" },        // absorbs, ball pops up
  { f: 304, pose: "jaka_dash", x: 250, y: FEET_Y, ez: "out" },          // steps in
  { f: 310, pose: "jaka_crouch", x: 252, y: FEET_Y, ez: "out" },
  { f: 314, pose: "jaka_crouch", x: 252, y: FEET_Y, ez: "out" },        // SET CONTACT A314 — tight set at the net (2.10 m)
  { f: 318, pose: "jaka_dash", x: 258, y: FEET_Y, ez: "out" },          // chases his set
  { f: 322, pose: "jaka_crouch", x: 258, y: FEET_Y, ez: "out" },        // load
  { f: 326, pose: "jaka_jump", x: 258, y: 812, ez: "out" },             // rise
  { f: 330, pose: "jaka_kick", x: 272, y: 782, rot: -12, ez: "out" },   // SPIKE A330 — BLOCKED by Jalu (torso stays home-side; foot meets the ball at the tape)
  { f: 334, pose: "jaka_kick", x: 264, y: 812, rot: 4, ez: "out" },     // recoils off the block — leg stays high
  { f: 338, pose: "jaka_fall", x: 226, y: 895, ez: "in" },              // falling back — the rebound drops in front of him
  { f: 342, pose: "jaka_dive", x: 205, y: 940, ez: "out" },             // DIVING SAVE A342 — full stretch at floor level
  { f: 346, pose: "jaka_dive", x: 198, y: 945, ez: "out" },             // slides on
  { f: 348, pose: "jaka_crouch", x: 218, y: 958, ez: "out" },           // FROM THE FLOOR: plays the desperate lob A348
  { f: 354, pose: "jaka_crouch", x: 222, y: 958, ez: "lin" },           // stays down, watches it sail over
  { f: 362, pose: "jaka_hurt", x: 232, y: FEET_Y + 2, ez: "lin" },      // still down as the quick spike comes back
  { f: 372, pose: "jaka_hurt", x: 232, y: FEET_Y + 2, ez: "out" },      // the point is lost past him
  { f: 378, pose: "jaka_crouch", x: 238, y: FEET_Y, ez: "out" },        // pushing himself up
  { f: 384, pose: "jaka_crouch", x: 240, y: FEET_Y, ez: "out" },
  { f: 390, pose: "jaka_stance", x: 242, y: FEET_Y, squash: 0.95, ez: "out" }, // RISES — determined (grit beat)
  { f: 396, pose: "jaka_stance", x: 242, y: FEET_Y, ez: "lin" },        // holds, staring Jalu down
  { f: 404, pose: "jaka_dash", x: 242, y: FEET_Y, ez: "out" },          // walks back to serve
  { f: 412, pose: "jaka_dash", x: 200, y: FEET_Y, ez: "out" },
  { f: 420, pose: "jaka_crouch", x: 160, y: FEET_Y, ez: "out" },        // serve prep
  // ===== RALLY 3 =====
  { f: 428, pose: "jaka_serve", x: 150, y: FEET_Y, ez: "out" },         // the toss
  { f: 434, pose: "jaka_crouch", x: 168, y: FEET_Y, ez: "out" },        // load
  { f: 437, pose: "jaka_kick", x: 185, y: 955, ez: "lin" },             // strike (contact A438 in the hold)
  { f: 442, pose: "jaka_kick", x: 186, y: 958, ez: "out" },
  { f: 448, pose: "jaka_stance", x: 180, y: FEET_Y, squash: 0.92, ez: "out" }, // recovery
  { f: 456, pose: "jaka_dash", x: 210, y: FEET_Y, ez: "out" },          // advance to home
  { f: 466, pose: "jaka_dash", x: 232, y: FEET_Y, ez: "out" },
  { f: 474, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "lin" },        // HOME BASE — holds through the set + spike
  { f: 496, pose: "jaka_crouch", x: 222, y: FEET_Y, squash: 0.96, ez: "out" }, // REACTION A496: brace at the spike contact
  { f: 500, pose: "jaka_crouch", x: 220, y: FEET_Y, squash: 0.97, ez: "out" },
  { f: 503, pose: "jaka_dive", x: 224, y: 950, ez: "out" },             // dive launch
  { f: 510, pose: "jaka_dive", x: 200, y: 953, ez: "in" },              // DIVING DIG A510 (3.12 m)
  { f: 518, pose: "jaka_crouch", x: 208, y: FEET_Y, squash: 0.92, ez: "out" }, // scramble up
  { f: 524, pose: "jaka_stance", x: 212, y: FEET_Y, ez: "out" },
  { f: 528, pose: "jaka_dash", x: 168, y: FEET_Y, ez: "out" },          // RETREAT deep behind the dig pop
  { f: 534, pose: "jaka_crouch", x: 152, y: FEET_Y, ez: "out" },        // load (4.05 m)
  { f: 536, pose: "jaka_kick", x: 142, y: 950, ez: "lin" },             // LONG SET LAUNCH A536 — from deep
  { f: 542, pose: "jaka_kick", x: 144, y: 954, ez: "out" },             // contact inside the hold
  { f: 548, pose: "jaka_stance", x: 154, y: FEET_Y, squash: 0.92, ez: "out" }, // landing
  { f: 554, pose: "jaka_dash", x: 195, y: FEET_Y, ez: "out" },          // ADVANCE — converges on the net
  { f: 562, pose: "jaka_dash", x: 235, y: FEET_Y, ez: "out" },
  { f: 568, pose: "jaka_stance", x: 246, y: FEET_Y, ez: "out" },        // at the net, tracks the loose ball
  { f: 574, pose: "jaka_crouch", x: 258, y: FEET_Y, ez: "out" },        // LOAD — the super tell (slow-mo W3 begins)
  { f: 582, pose: "jaka_crouch", x: 256, y: FEET_Y, ez: "out" },        // load deepens
  { f: 590, pose: "jaka_jump", x: 278, y: 815, ez: "out" },             // rise
  { f: 596, pose: "jaka_kick", x: 285, y: 790, rot: -30, ez: "in" },    // cocked — the roll begins
  { f: 600, pose: "jaka_kick", x: 289, y: 786, rot: -38, ez: "in" },    // fully cocked at the top
  { f: 604, pose: "jaka_kick", x: 293, y: 792, rot: -8, ez: "out" },    // METEOR CONTACT A604 — full speed; foot over the tape, body home-side
  { f: 608, pose: "jaka_kick", x: 291, y: 786, rot: 14, ez: "out" },    // follow-through rides HIGH (the leg never descends across the mesh)
  { f: 609, pose: "jaka_stance", x: 246, y: 895, squash: 0.95, ez: "out" }, // 1-FRAME tuck swap for the drop (v8 tip-descent lesson)
  { f: 618, pose: "jaka_stance", x: 242, y: FEET_Y, squash: 0.9, ez: "out" }, // landing (2.30 m)
  { f: 624, pose: "jaka_dash", x: 238, y: FEET_Y, ez: "out" },          // RECOVERY to home base
  { f: 630, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "out" },       // MATCH! — victory AT HOME BASE
  { f: 700, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "lin" },       // end-card hold
  { f: 750, pose: "jaka_victory", x: 232, y: FEET_Y },
];

export const JALU_KEYS: Key[] = [
  // ===== RALLY 1 (v8, polished) =====
  { f: 0, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "lin" },          // receiver, deep back (4.25 m)
  { f: 24, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "out" },         // tracks the serve
  { f: 30, pose: "jalu_crouch", x: 565, y: FEET_Y, ez: "out" },         // RECEIVE A30 (4.0 m) — sepak sila cushion
  { f: 36, pose: "jalu_crouch", x: 556, y: FEET_Y, ez: "out" },         // absorbs, ball pops up
  { f: 40, pose: "jalu_dash", x: 505, y: FEET_Y, ez: "out" },           // advance to mid court
  { f: 44, pose: "jalu_crouch", x: 452, y: FEET_Y, ez: "out" },         // SET 1 A44 — from MID court (1.8 m)
  { f: 52, pose: "jalu_dash", x: 445, y: FEET_Y, ez: "out" },           // repositions under the lob
  { f: 60, pose: "jalu_stance", x: 440, y: FEET_Y, ez: "lin" },         // watches it rise (1.6 m)
  { f: 68, pose: "jalu_crouch", x: 438, y: FEET_Y, ez: "out" },         // load
  { f: 74, pose: "jalu_jump", x: 444, y: 838, ez: "out" },              // rise
  { f: 82, pose: "jalu_jump", x: 456, y: 748, rot: -6, ez: "lin" },     // slow-mo: rising, starting to tip back
  { f: 88, pose: "jalu_jump", x: 464, y: 764, rot: -22, ez: "in" },     // tipping into the roll (wind-up, slow-mo)
  { f: 94, pose: "jalu_kick", x: 474, y: 784, rot: -38, ez: "in" },     // POSE SWAP mid-sweep — fully cocked
  { f: 100, pose: "jalu_kick", x: 482, y: 794, rot: -10, ez: "out" },   // SPIKE CONTACT A100 — foot over the tape, body home-side
  { f: 107, pose: "jalu_kick", x: 476, y: 798, rot: 13, ez: "out" },    // follow-through rides HIGH
  { f: 113, pose: "jalu_kick", x: 472, y: 806, rot: 8, ez: "out" },     // descending HIGH, leg retracting
  { f: 116, pose: "jalu_fall", x: 494, y: 898, rot: 6, ez: "in" },      // falling — clear of the plane
  { f: 124, pose: "jalu_stance", x: 486, y: FEET_Y, squash: 0.88, ez: "out" }, // LANDING (2.46 m)
  { f: 130, pose: "jalu_dash", x: 492, y: FEET_Y, ez: "out" },          // RECOVERY to home base
  { f: 138, pose: "jalu_dash", x: 494, y: FEET_Y, ez: "out" },
  { f: 144, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "lin" },        // HOME BASE (2.63 m) — SETTLED
  { f: 150, pose: "jalu_dash", x: 495, y: FEET_Y, flip: false, ez: "out" }, // TURN: wheels around at home base, facing his back line
  { f: 158, pose: "jalu_dash", x: 565, y: FEET_Y, flip: false, ez: "out" },
  { f: 166, pose: "jalu_dash", x: 610, y: FEET_Y, flip: false, ez: "out" },
  { f: 172, pose: "jalu_crouch", x: 634, y: FEET_Y, ez: "out" },         // arrives at the back line (5.34 m)
  { f: 176, pose: "jalu_crouch", x: 636, y: FEET_Y, ez: "out" },        // DEEP RECEIVE A176 (5.38 m)
  { f: 182, pose: "jalu_crouch", x: 632, y: FEET_Y, ez: "out" },        // absorbs, ball pops up in front of him
  { f: 186, pose: "jalu_crouch", x: 630, y: FEET_Y, ez: "out" },        // LONG SET CONTACT A186 — from deep (5.26 m)
  { f: 192, pose: "jalu_dash", x: 560, y: FEET_Y, ez: "out" },          // ADVANCE — chases his own long set
  { f: 198, pose: "jalu_dash", x: 515, y: FEET_Y, ez: "out" },
  { f: 203, pose: "jalu_jump", x: 498, y: 852, ez: "out" },             // rises for the block
  { f: 206, pose: "jalu_block", x: 502, y: 732, ez: "out" },            // block rising — micro-fix 2: lower + back
  { f: 208, pose: "jalu_block", x: 505, y: 718, ez: "lin" },            // BLOCK APEX A208 — feet clear of the post top, body home-side
  { f: 212, pose: "jalu_block", x: 502, y: 734, ez: "lin" },            // starts to descend, beaten by the tip
  { f: 216, pose: "jalu_fall", x: 492, y: 812, rot: 5, ez: "in" },      // realises — falling back
  { f: 222, pose: "jalu_fall", x: 494, y: 908, rot: 9, ez: "in" },
  { f: 226, pose: "jalu_fall", x: 496, y: 956, rot: 4, ez: "out" },     // CRASH A226 — on HIS side (rally over)
  { f: 232, pose: "jalu_hurt", x: 498, y: FEET_Y + 2, ez: "lin" },      // sits up, dizzy
  { f: 248, pose: "jalu_hurt", x: 498, y: FEET_Y + 2, ez: "lin" },
  // ===== reset to rally 2 =====
  { f: 256, pose: "jalu_hurt", x: 498, y: FEET_Y + 2, ez: "out" },
  { f: 262, pose: "jalu_stance", x: 520, y: FEET_Y, ez: "out" },        // rises, shakes it off
  { f: 270, pose: "jalu_dash", x: 560, y: FEET_Y, ez: "out" },          // to his service circle
  { f: 274, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "lin" },        // serve prep (4.25 m)
  // ===== RALLY 2 =====
  { f: 278, pose: "jalu_crouch", x: 570, y: FEET_Y, ez: "out" },        // load
  { f: 281, pose: "jalu_kick", x: 556, y: 948, ez: "lin" },             // strike (SERVE CONTACT A282 in the hold)
  { f: 286, pose: "jalu_kick", x: 554, y: 952, ez: "out" },
  { f: 292, pose: "jalu_stance", x: 560, y: FEET_Y, squash: 0.92, ez: "out" }, // recovery
  { f: 298, pose: "jalu_dash", x: 520, y: FEET_Y, ez: "out" },          // advance
  { f: 306, pose: "jalu_dash", x: 495, y: FEET_Y, ez: "out" },
  { f: 312, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "lin" },        // HOME BASE
  { f: 318, pose: "jalu_crouch", x: 490, y: FEET_Y, ez: "out" },        // reads Jaka's set
  { f: 322, pose: "jalu_dash", x: 488, y: FEET_Y, ez: "out" },          // closes on the net
  { f: 326, pose: "jalu_jump", x: 452, y: 800, ez: "out" },             // rise — his wing reaches over the top
  { f: 330, pose: "jalu_block", x: 460, y: 718, ez: "lin" },            // BLOCK APEX A330 — micro-fix 2 height; wing over the tape meets the tight set
  { f: 334, pose: "jalu_block", x: 460, y: 736, ez: "lin" },            // descends — the ball is already gone (rebound)
  { f: 338, pose: "jalu_fall", x: 464, y: 850, rot: 4, ez: "in" },
  { f: 344, pose: "jalu_stance", x: 470, y: FEET_Y, squash: 0.9, ez: "out" }, // landing (2.14 m)
  { f: 350, pose: "jalu_dash", x: 495, y: FEET_Y, ez: "out" },          // RECOVERY to home base
  { f: 356, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "lin" },        // HOME — settled before the lob arrives
  { f: 362, pose: "jalu_crouch", x: 488, y: FEET_Y, ez: "out" },        // loads under the desperate lob
  { f: 366, pose: "jalu_jump", x: 478, y: 800, ez: "out" },             // rise at the net
  { f: 370, pose: "jalu_kick", x: 472, y: 770, rot: -8, ez: "in" },     // cocked
  { f: 372, pose: "jalu_kick", x: 470, y: 776, rot: 6, ez: "out" },     // QUICK SPIKE CONTACT A372 — full speed, no slow-mo
  { f: 378, pose: "jalu_kick", x: 472, y: 830, rot: 4, ez: "out" },     // follow-through
  { f: 382, pose: "jalu_fall", x: 484, y: 900, ez: "in" },
  { f: 388, pose: "jalu_stance", x: 490, y: FEET_Y, squash: 0.9, ez: "out" }, // landing
  { f: 394, pose: "jalu_victory", x: 492, y: FEET_Y, ez: "out" },       // POIN JALU! — celebrates
  { f: 402, pose: "jalu_taunt", x: 492, y: FEET_Y, ez: "out" },         // wing-flap taunt beat
  { f: 410, pose: "jalu_victory", x: 492, y: FEET_Y, ez: "lin" },       // celebration holds
  { f: 418, pose: "jalu_stance", x: 500, y: FEET_Y, ez: "out" },        // settles
  { f: 426, pose: "jalu_dash", x: 545, y: FEET_Y, ez: "out" },          // walks to his receive spot
  { f: 434, pose: "jalu_stance", x: 572, y: FEET_Y, ez: "out" },
  { f: 436, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "lin" },        // receiver, deep back (4.25 m)
  // ===== RALLY 3 =====
  { f: 446, pose: "jalu_stance", x: 578, y: FEET_Y, ez: "out" },        // tracks the serve
  { f: 452, pose: "jalu_crouch", x: 565, y: FEET_Y, ez: "out" },        // RECEIVE A452 (4.0 m)
  { f: 458, pose: "jalu_crouch", x: 556, y: FEET_Y, ez: "out" },
  { f: 462, pose: "jalu_dash", x: 505, y: FEET_Y, ez: "out" },          // advance to mid
  { f: 466, pose: "jalu_crouch", x: 452, y: FEET_Y, ez: "out" },        // SET A466 — from MID (1.8 m)
  { f: 474, pose: "jalu_dash", x: 445, y: FEET_Y, ez: "out" },
  { f: 482, pose: "jalu_stance", x: 440, y: FEET_Y, ez: "lin" },        // watches it rise
  { f: 488, pose: "jalu_crouch", x: 438, y: FEET_Y, ez: "out" },        // load
  { f: 490, pose: "jalu_jump", x: 444, y: 838, ez: "out" },             // rise
  { f: 493, pose: "jalu_jump", x: 456, y: 748, rot: -6, ez: "lin" },    // tipping back — full speed this time
  { f: 494, pose: "jalu_kick", x: 470, y: 780, rot: -30, ez: "in" },    // cocked
  { f: 496, pose: "jalu_kick", x: 482, y: 794, rot: -10, ez: "out" },   // ROLL SPIKE CONTACT A496 — foot over the tape, body home-side
  { f: 502, pose: "jalu_kick", x: 476, y: 798, rot: 13, ez: "out" },    // follow-through rides HIGH
  { f: 508, pose: "jalu_kick", x: 472, y: 806, rot: 8, ez: "out" },
  { f: 512, pose: "jalu_fall", x: 494, y: 898, rot: 6, ez: "in" },
  { f: 520, pose: "jalu_stance", x: 486, y: FEET_Y, squash: 0.88, ez: "out" }, // LANDING (2.46 m)
  { f: 526, pose: "jalu_dash", x: 492, y: FEET_Y, ez: "out" },          // RECOVERY to home base
  { f: 534, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "lin" },        // HOME BASE — settled
  { f: 542, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "out" },        // tracks Jaka's long set in
  { f: 550, pose: "jalu_dash", x: 500, y: FEET_Y, ez: "out" },          // ADVANCE — converges on the net
  { f: 558, pose: "jalu_jump", x: 498, y: 852, ez: "out" },             // rise
  { f: 564, pose: "jalu_block", x: 505, y: 730, ez: "out" },            // up at the net, ready over the loose ball
  { f: 570, pose: "jalu_block", x: 505, y: 724, ez: "lin" },            // apex (micro-fix 2 height)
  { f: 576, pose: "jalu_crouch", x: 500, y: FEET_Y, ez: "out" },        // drops — tracks Jaka's super wind-up
  { f: 584, pose: "jalu_crouch", x: 496, y: FEET_Y, ez: "lin" },
  { f: 592, pose: "jalu_jump", x: 494, y: 830, ez: "out" },             // rises to block the meteor
  { f: 598, pose: "jalu_block", x: 492, y: 726, ez: "out" },
  { f: 604, pose: "jalu_block", x: 490, y: 718, ez: "lin" },            // BLOCK ATTEMPT A604 — beaten by the meteor's power
  { f: 608, pose: "jalu_fall", x: 494, y: 800, rot: 6, ez: "in" },      // blown back
  { f: 612, pose: "jalu_dive", x: 548, y: 915, ez: "in" },              // DESPERATE DIVE at the driven ball — MISSES (ball lands at 505)
  { f: 618, pose: "jalu_fall", x: 556, y: 956, rot: 4, ez: "out" },     // CRASH A618 — on HIS side
  { f: 626, pose: "jalu_hurt", x: 558, y: FEET_Y + 2, ez: "lin" },      // sits up, dizzy
  { f: 640, pose: "jalu_hurt", x: 558, y: FEET_Y + 2, ez: "out" },
  { f: 652, pose: "jalu_stance", x: 552, y: FEET_Y, ez: "out" },        // RISES — sportsmanship beat (content, not bitter)
  { f: 665, pose: "jalu_stance", x: 552, y: FEET_Y, ez: "lin" },        // holds for the end card
  { f: 750, pose: "jalu_stance", x: 552, y: FEET_Y },
];

// ---------------- ball (ANIM frames) ------------------------------
// Physics per touch type, as v8: serve flat/fast, cushions soft,
// sets high, spikes steep drives, the R1 lob the slowest ball.
// R2 adds the block REBOUND and a desperate floor lob; R3 the
// long set from deep, the loose-ball beat at the net, and the
// METEOR drive — the steepest, fastest leg of the match.
export type BallLeg = {
  f0: number; f1: number; x0: number; y0: number; x1: number; y1: number;
  lift: number; state: "ball" | "fire" | "energy"; spin: number; ease: EaseName;
};
export const BALL_LEGS: BallLeg[] = [
  // ===== rally 1 =====
  { f0: 6,   f1: 16,  x0: 158, y0: 896, x1: 302, y1: 721, lift: 14, state: "ball", spin: 40, ease: "out" },   // the toss
  { f0: 16,  f1: 30,  x0: 302, y0: 721, x1: 552, y1: 898, lift: 135, state: "ball", spin: 260, ease: "out" }, // SERVE — flat, skims the tape
  { f0: 30,  f1: 44,  x0: 552, y0: 898, x1: 462, y1: 876, lift: 110, state: "ball", spin: 60, ease: "lin" },  // cushion pop-up
  { f0: 44,  f1: 74,  x0: 462, y0: 876, x1: 410, y1: 552, lift: 205, state: "ball", spin: 45, ease: "lin" },  // SET 1 — high slow lob from mid
  { f0: 74,  f1: 100, x0: 410, y0: 552, x1: 402, y1: 572, lift: 6, state: "ball", spin: 12, ease: "lin" },    // hangs at the top
  { f0: 100, f1: 118, x0: 402, y0: 572, x1: 245, y1: 872, lift: 8, state: "fire", spin: 340, ease: "in" },    // ROLL SPIKE drive — steep
  { f0: 118, f1: 136, x0: 245, y0: 872, x1: 172, y1: 648, lift: 170, state: "ball", spin: 90, ease: "lin" },  // dig pop — high, drifts back
  { f0: 136, f1: 140, x0: 172, y0: 648, x1: 170, y1: 644, lift: 4, state: "ball", spin: 10, ease: "lin" },    // hangs over deep court
  { f0: 140, f1: 176, x0: 170, y0: 644, x1: 648, y1: 868, lift: 400, state: "ball", spin: 220, ease: "lin" }, // THE LOB — tall arc to the deep back (5.61 m)
  { f0: 176, f1: 186, x0: 648, y0: 868, x1: 612, y1: 692, lift: 115, state: "ball", spin: 55, ease: "lin" },  // deep cushion pop-up
  { f0: 186, f1: 208, x0: 612, y0: 692, x1: 358, y1: 590, lift: 165, state: "ball", spin: 80, ease: "lin" },  // LONG SET — to the tape (micro-fix 3: contact point)
  { f0: 208, f1: 222, x0: 358, y0: 590, x1: 400, y1: 938, lift: 24, state: "ball", spin: 130, ease: "in" },   // the tip: creeps over, drops dead
  { f0: 222, f1: 232, x0: 400, y0: 938, x1: 410, y1: 944, lift: 26, state: "ball", spin: 60, ease: "lin" },   // the point bounce
  // ===== rally 2 =====
  { f0: 274, f1: 282, x0: 562, y0: 890, x1: 418, y1: 721, lift: 14, state: "ball", spin: -40, ease: "out" },  // Jalu's toss
  { f0: 282, f1: 294, x0: 418, y0: 721, x1: 292, y1: 905, lift: 120, state: "ball", spin: -260, ease: "out" }, // JALU SERVE — flat across
  { f0: 294, f1: 314, x0: 292, y0: 905, x1: 272, y1: 770, lift: 130, state: "ball", spin: -50, ease: "lin" }, // cushion pop + drift to the set spot
  { f0: 314, f1: 330, x0: 272, y0: 770, x1: 344, y1: 578, lift: 150, state: "ball", spin: -40, ease: "lin" }, // JAKA SET — tight, hangs at the tape on his side
  { f0: 330, f1: 342, x0: 344, y0: 578, x1: 215, y1: 905, lift: 55, state: "ball", spin: 120, ease: "in" },   // REBOUND off the block — drops on Jaka's side
  { f0: 342, f1: 348, x0: 215, y0: 905, x1: 222, y1: 880, lift: 26, state: "ball", spin: 30, ease: "lin" },   // the save pops it off his foot
  { f0: 348, f1: 372, x0: 222, y0: 880, x1: 438, y1: 596, lift: 330, state: "ball", spin: 200, ease: "lin" }, // DESPERATE LOB from the floor — high, all the way back over
  { f0: 372, f1: 380, x0: 438, y0: 596, x1: 185, y1: 932, lift: 6, state: "fire", spin: 340, ease: "in" },    // QUICK SPIKE drive — steep, full speed
  { f0: 380, f1: 390, x0: 185, y0: 932, x1: 172, y1: 940, lift: 28, state: "ball", spin: 60, ease: "lin" },   // the point bounce
  // ===== rally 3 =====
  { f0: 428, f1: 438, x0: 158, y0: 896, x1: 302, y1: 721, lift: 14, state: "ball", spin: 40, ease: "out" },   // the toss
  { f0: 438, f1: 452, x0: 302, y0: 721, x1: 552, y1: 898, lift: 135, state: "ball", spin: 260, ease: "out" }, // SERVE — flat
  { f0: 452, f1: 466, x0: 552, y0: 898, x1: 462, y1: 876, lift: 110, state: "ball", spin: 60, ease: "lin" },  // cushion pop-up
  { f0: 466, f1: 490, x0: 462, y0: 876, x1: 410, y1: 552, lift: 205, state: "ball", spin: 45, ease: "lin" },  // SET — high slow lob from mid
  { f0: 490, f1: 496, x0: 410, y0: 552, x1: 402, y1: 572, lift: 6, state: "ball", spin: 12, ease: "lin" },    // hangs at the top
  { f0: 496, f1: 510, x0: 402, y0: 572, x1: 215, y1: 880, lift: 8, state: "fire", spin: 340, ease: "in" },    // ROLL SPIKE drive — steep
  { f0: 510, f1: 530, x0: 215, y0: 880, x1: 175, y1: 650, lift: 175, state: "ball", spin: 90, ease: "lin" }, // dig pop — high, drifts back
  { f0: 530, f1: 536, x0: 175, y0: 650, x1: 172, y1: 646, lift: 4, state: "ball", spin: 10, ease: "lin" },    // hangs over deep court
  { f0: 536, f1: 566, x0: 172, y0: 646, x1: 368, y1: 585, lift: 185, state: "ball", spin: 80, ease: "lin" },  // LONG SET from deep — high, to the tape
  { f0: 566, f1: 574, x0: 368, y0: 585, x1: 372, y1: 600, lift: 10, state: "ball", spin: 20, ease: "lin" },   // LOOSE BALL — drops a touch at the net, both converge
  { f0: 574, f1: 604, x0: 372, y0: 600, x1: 372, y1: 578, lift: 16, state: "ball", spin: 15, ease: "lin" },   // rises a touch to meet the meteor leap (slow-mo)
  { f0: 604, f1: 614, x0: 372, y0: 578, x1: 505, y1: 938, lift: 4, state: "fire", spin: 380, ease: "in" },     // METEOR DRIVE — the steepest rocket of the match
  { f0: 614, f1: 624, x0: 505, y0: 938, x1: 518, y1: 944, lift: 30, state: "ball", spin: 60, ease: "lin" },   // the final bounce
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 158, 896], [232, 410, 944], [268, 562, 890], [390, 172, 940], [418, 158, 896], [624, 518, 944],
];
// ball squash at the heavy contacts (struck side, ~2 f)
const SQUASH_WIN: Array<[number, number, number, number]> = [
  // [f0, f1, scaleY, scaleX]
  [16, 18, 0.92, 1.05], [100, 103, 0.82, 1.12], [118, 120, 0.88, 1.08],
  [140, 142, 0.9, 1.06], [222, 224, 0.9, 1.06],
  [282, 284, 0.92, 1.05], [330, 333, 0.85, 1.1], [342, 344, 0.88, 1.08],
  [372, 375, 0.84, 1.11], [380, 382, 0.9, 1.06],
  [438, 440, 0.92, 1.05], [496, 499, 0.82, 1.12], [510, 512, 0.88, 1.08],
  [604, 607, 0.78, 1.15], [614, 616, 0.9, 1.06],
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
    jaka: [[388, 85]],               // -15% on Jalu's rally-2 point
    jalu: [[228, 85], [622, 60]],     // -15% rally 1, -25% on the meteor point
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
  const contacts: Array<[number, number]> = [
    [16, 1], [30, 2], [44, 3], [100, 4], [118, 5], [140, 6], [176, 7], [186, 8], [208, 9],
    [282, 10], [294, 11], [314, 12], [330, 13], [342, 14], [348, 15], [372, 16],
    [438, 17], [452, 18], [466, 19], [496, 20], [510, 21], [536, 22], [604, 23],
  ];
  for (const [f0, v] of contacts) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => {
  if (ef >= 618) return [2, 1];
  if (ef >= 384) return [1, 1];
  if (ef >= 224) return [1, 0];
  return [0, 0];
};

export type Caption = { f0: number; f1: number; text: string; big?: boolean; skill?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 80, f1: 104, text: "ROLL SPIKE!", skill: true },
  { f0: 196, f1: 220, text: "SPIKE TIPUAN!", skill: true },
  { f0: 234, f1: 250, text: "POIN PENIPUAN!", big: true },
  { f0: 320, f1: 338, text: "BLOK!", skill: true },
  { f0: 340, f1: 362, text: "PENYELAMATAN!", skill: true },
  { f0: 416, f1: 442, text: "MATCH POINT!", big: true },
  { f0: 486, f1: 502, text: "ROLL SPIKE!", skill: true },
  { f0: 506, f1: 528, text: "PENYELAMATAN!", skill: true },
  { f0: 598, f1: 626, text: "METEOR SPIKE!", skill: true },
  { f0: 628, f1: 706, text: "JAKA MENANG! 2-1", big: true },
  { f0: 712, f1: 768, text: "TAKRAW CLASH", big: true },
];

// Skill activation frames (aura + screen flash + popup timing).
export const SKILL1 = 78;
export const SKILL2 = 192;
export const SKILL3 = 574;          // meteor activation
export const METEOR_CONTACT = 604;  // the 1-frame white flash lives here

// SFX cue frames in REAL frames — mirror of production-takraw/audio9.
// Computed from this file's ANIM_TABLE by production-takraw/
// fullwork/probe_story.mjs (anim time is warped by hit-stop +
// slow-mo, so audio cues must be placed in real frames).
export const SFX_REAL = {
  // rally 1 (anim event -> real frame)
  serveWhoosh: 13, serveHit: 16,
  receiveTap: 33, jaluDash: 43, setTap: 47,
  skill1Charge: 85, spikeWhoosh: 121, spikeHit: 127, driveWhoosh: 137,
  digWhoosh: 144, digHit: 152, scramble: 165,
  lobWhoosh: 174, lobHit: 177, lobFlight: 197,
  deepReceiveTap: 215, longSetTap: 225,
  skill2Riser: 231, windupWhoosh: 251, tipHit: 259,
  pointBoom: 275, whistle: 279, crashThud: 282,
  fanfare: 284, confettiPop: 288,
  // rally 2
  r2ServeWhoosh: 335, r2ServeHit: 338,
  r2ReceiveTap: 352, r2SetTap: 372,
  r2SpikeWhoosh: 384, r2BlockHit: 388, r2BlockFeathers: 392,
  r2DiveWhoosh: 398, r2DiveHit: 404, r2LobHit: 413, r2LobFlight: 424,
  r2QuickWhoosh: 435, r2QuickHit: 439, r2DriveWhoosh: 445,
  r2PointBoom: 452, r2Whistle: 456, r2Fanfare: 464,
  // rally 3
  r3ServeWhoosh: 511, r3ServeHit: 514,
  r3ReceiveTap: 530, r3SetTap: 544,
  r3SpikeWhoosh: 568, r3SpikeHit: 574, r3DriveWhoosh: 584,
  r3DigWhoosh: 587, r3DigHit: 595, r3Scramble: 610,
  r3LongSetHit: 624, r3LooseTap: 654,
  skill3Charge: 662, meteorWhoosh: 720, meteorHit: 727, meteorDrive: 733,
  finalBoom: 749, finalWhistle: 753, finalCrash: 756,
  finalFanfare: 764, finalConfetti: 768,
  slowmoWindows: [[73, 123], [231, 258], [662, 725]] as Array<[number, number]>,
};
