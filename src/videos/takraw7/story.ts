// TAKRAW CLASH v7 — 10 s REVIEW SCENE. v6 plus EFFECT-PLACEMENT
// fixes from the director's second review (full-res frame audit):
//   1. SPIKE CONTACT READABILITY: the contact star shrinks to
//      0.7x and the star + shockwave render BEHIND the actors and
//      the ball, so Jalu's foot is seen TOUCHING the fire ball.
//   2. PREMATURE CHARGE BURST REMOVED: the SKILL-1 activation
//      spark (a big starburst sitting at the net post through the
//      whole wind-up) is deleted; anticipation is carried by a
//      SMALL glow that TRACKS Jalu's striking foot (anim 90-100).
//   3. TIP BURST MOVED: off Jaka's face, down to the foot-ball
//      contact point at the net tape, at ~0.5x (a tip is a soft
//      touch). The floating grin chip moves to screen space,
//      down beside the bottom HUD bar, clear of both fighters.
//   4. SMEAR: the spike ghost is DROPPED entirely — warm-tinted
//      at 0.18 it still read as a grey smudge in the full-res
//      contact still; the rotation sweep carries the motion.
//   5. BIRDS: bigger, darker, clearer wing silhouette; flight
//      paths shifted so they never cross the sun disc.
// Choreography, timing, slow-mo windows, contacts and positions
// are v6's, UNCHANGED. Audio: production-takraw/audio7/mix.wav
// is a byte-identical copy of audio6/mix.wav.
// ---- v6 notes (kept for the record) ----
// TAKRAW CLASH v6 — 10 s REVIEW SCENE. v5 plus the five fixes
// from the director's review (approved by deaji):
//   1. CLIMAX FRAMING: the tight net shot is reframed (s 1.22,
//      centred on the contact) so the striker's WHOLE body stays
//      in frame at the roll-spike contact — and Jaka REACTS to
//      the spike: crouch/brace + 10 px recoil + squash 0.96 on
//      the contact beat, instead of idling in stance.
//   2. SLOW-MO RESTRUCTURE: slow motion now covers ONLY the
//      wind-up; the release ramp completes BEFORE contact, so
//      both strikes land at FULL speed. Fake in-betweens: a
//      ROTATION SWEEP through each strike (Jalu cocks to -38 deg
//      and sweeps through the contact to +10 follow-through,
//      pose swap mid-sweep; Jaka's tip sweeps -12 -> +6) and a
//      2-real-frame SMEAR at each contact (TSX, keyed on real
//      frames so the hit-stop freeze stays clean).
//   3. BALL VISIBILITY: ball sprite x1.25 everywhere + a motion
//      TRAIL (last ~6 positions, tapering streaks; warm orange
//      at high speed, soft white when slow) on EVERY flight leg.
//   4. DEAD SPACE: the stage group rides 80 px higher (TSX) and
//      the platform's stone face is extended downward, so the
//      empty green band below the platform is a thin strip.
//   5. TIP UNTANGLED: Jalu's block is offset +30 px back, peaks
//      EARLIER (at the contact) and HIGHER; Jaka's tip contact
//      sits lower and forward of the block foot. Measured alpha-
//      silhouette overlap at the contact: 29.8% (v5) -> 6.9%.
// Everything else is v5's: positional choreography (default
// MID/BACK court, net visits only for spike/block/tip, visible
// retreats, the deep-court exchange), sprites (public/takraw2/),
// scale lock, procedural net at real proportions, parallax,
// ambient clouds/birds, hit-stop ladder, CC0 sound design.
// Silent composition — production-takraw/audio7/mix.wav (a copy
// of audio6) is muxed at assembly; SFX_REAL below mirrors its
// cues in REAL frames.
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
// As v4: platform spans past both frame edges, marked court runs
// x 16..704 (688 px = 13.4 m), net at its centre, feet on the deck.
export const PLAT = { w: 1240, h: 298, x: -263, y: 748 };
export const FEET_Y = 960;
export const NET_X = 360;
export const NET_TOP = 696;               // 960 - 264 = 0.88 x 300
export const NET_BOTTOM = 828;            // mesh band ~0.76 m deep
export const COURT_L = 16;
export const COURT_R = 704;
export const SERVER_JAKA_X = 142;         // 360 - 0.634 x 344 (4.25 m)
export const SERVER_JALU_X = 578;         // 360 + 0.634 x 344

// ---------------- scale lock (v4: pulled-back master) -------------
export const JAKA_SCALE = 300 / SPR.jaka_stance[1]; // 0.5525
export const JALU_SCALE = 310 / SPR.jalu_stance[1]; // 0.5391

// ---------------- time mapping: hit-stop + slow motion ------------
// Same integrator as v4. Hit-stop ladder at 30 fps: light 2f,
// medium 3f, skill 7f. Contacts re-timed for the v5 rally: serve,
// ROLL SPIKE, dig, the DEEP RETURN launch, the tip, the bounce.
export const STOPS: Array<[number, number]> = [
  [16, 2],   // serve — light
  [100, 7],  // ROLL SPIKE contact — skill/finisher
  [118, 3],  // the dig — medium
  [140, 2],  // DEEP RETURN launch — light
  [198, 2],  // the tip — light (deliberate subversion)
  [212, 3],  // the point bounce — medium
];
export const CRASH = 216; // Jalu's body hits the ground (anim)
// Slow-mo windows (anim): ramp in, hold, ramp out — smoothstepped.
// v6 RESTRUCTURE: each window covers ONLY the anticipation /
// wind-up and its release ramp COMPLETES BEFORE the contact
// (a3 < contact), so the strike itself lands at full speed.
export const SLOWMO = [
  { a0: 70, a1: 78, a2: 90, a3: 96, s: 0.42 },  // ROLL SPIKE wind-up: set descent + rise + cock (contact A100 at full speed)
  { a0: 174, a1: 180, a2: 190, a3: 196, s: 0.44 }, // TIPUAN wind-up: long-set flight + advance + load + leap (tip A198 at full speed)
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
// Broadcast grammar as v4: wide whole-court MASTER, tight side-on
// net shot ONLY for the roll spike, medium for the tipuan finish,
// wide for the point. Fixed framings with <=2% drift.
export type Shot = { f0: number; f1: number; s: number; tx: number; ty: number; driftTx: number };
export const SHOTS: Shot[] = [
  { f0: 0,   f1: 74,  s: 1.00, tx: 0, ty: 0,   driftTx: 0 },  // S1 MASTER: serve/receive/set-from-mid
  { f0: 75,  f1: 101, s: 1.22, tx: -20, ty: 30, driftTx: 0 },  // S2 TIGHT NET: roll spike — v6 reframed on the contact (striker whole in frame)
  { f0: 102, f1: 176, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // S3 MASTER: dig + deep exchange + long set
  { f0: 177, f1: 214, s: 1.18, tx: 6, ty: -26, driftTx: 2 },  // S4 MEDIUM: advance + tipuan + tip
  { f0: 215, f1: 236, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // S5 MASTER: crash + point + victory
];
export const shotAt = (ef: number): Shot => {
  for (const sh of SHOTS) if (ef >= sh.f0 && ef <= sh.f1) return sh;
  return SHOTS[SHOTS.length - 1];
};
// camera punch-in: scale bump riding on the shot framing —
// heavy hit +8% (spike), +4% at the crash; rises fast, eases back.
const PUNCH: Array<[number, number, number]> = [
  [100, 114, 0.08], // spike contact -> settles as the drive leaves
  [216, 226, 0.04], // crash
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
// DIRECTIONAL shake with decay (as v4, re-aimed at v5 contacts).
type ShakeEv = { f: number; dx: number; dy: number; amp: number; dur: number };
export const SHAKES: ShakeEv[] = [
  { f: 16, dx: 1, dy: 0.3, amp: 3, dur: 6 },       // serve
  { f: 100, dx: -0.85, dy: 0.55, amp: 11, dur: 16 }, // spike — finisher class
  { f: 118, dx: -1, dy: 0.25, amp: 5, dur: 9 },    // dig
  { f: 140, dx: 0.85, dy: 0.3, amp: 5, dur: 9 },   // deep return launch (ball driven right)
  { f: 198, dx: 0.4, dy: 0.6, amp: 2, dur: 4 },    // tip — barely a nudge
  { f: 212, dx: 0.2, dy: 1, amp: 6, dur: 10 },     // point bounce
  { f: 216, dx: 0.5, dy: 0.8, amp: 5, dur: 9 },    // crash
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
// uses that key's easing. Distances in the comments are metres
// from the net plane (anchor x vs NET_X=360, 51.3 px per metre).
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
  { f: 0, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "lin" },          // server, deep back circle (4.25 m)
  { f: 6, pose: "jaka_stance", x: 142, y: FEET_Y, ez: "out" },
  { f: 8, pose: "jaka_serve", x: 148, y: FEET_Y, ez: "out" },           // the toss (arm up)
  { f: 12, pose: "jaka_crouch", x: 168, y: FEET_Y, ez: "out" },         // anticipation: step + load
  { f: 15, pose: "jaka_kick", x: 185, y: 955, ez: "lin" },              // STRIKE (3 f in)
  { f: 20, pose: "jaka_kick", x: 186, y: 958, ez: "out" },              // contact A16 inside the hold
  { f: 24, pose: "jaka_stance", x: 180, y: FEET_Y, squash: 0.92, ez: "out" }, // recovery landing
  { f: 30, pose: "jaka_stance", x: 176, y: FEET_Y, ez: "out" },
  { f: 34, pose: "jaka_dash", x: 210, y: FEET_Y, ez: "out" },          // reposition to mid-court
  { f: 44, pose: "jaka_dash", x: 250, y: FEET_Y, ez: "out" },
  { f: 52, pose: "jaka_stance", x: 255, y: FEET_Y, ez: "lin" },         // ready position (2.0 m) — holds through the set
  { f: 96, pose: "jaka_stance", x: 255, y: FEET_Y, ez: "out" },         // tracks the spike wind-up
  { f: 100, pose: "jaka_crouch", x: 245, y: FEET_Y, squash: 0.96, ez: "out" }, // REACTION A100: brace + 10 px recoil on the spike contact beat
  { f: 105, pose: "jaka_crouch", x: 243, y: FEET_Y, squash: 0.97, ez: "out" }, // brace holds through the hit-stop, then the dive
  { f: 108, pose: "jaka_dive", x: 215, y: 952, ez: "out" },             // dive launch toward the driven ball
  { f: 118, pose: "jaka_dive", x: 190, y: 955, ez: "in" },              // DIG CONTACT A118 (3.3 m) — foot at the ball
  { f: 126, pose: "jaka_crouch", x: 200, y: FEET_Y, squash: 0.92, ez: "out" }, // scramble up
  { f: 132, pose: "jaka_stance", x: 205, y: FEET_Y, ez: "out" },
  { f: 134, pose: "jaka_dash", x: 160, y: FEET_Y, ez: "out" },          // RETREAT deep — gets behind his own dig pop
  { f: 138, pose: "jaka_crouch", x: 148, y: FEET_Y, ez: "out" },        // load (4.1 m)
  { f: 140, pose: "jaka_kick", x: 138, y: 950, ez: "lin" },             // DEEP RETURN STRIKE A140 (4.3 m)
  { f: 146, pose: "jaka_kick", x: 140, y: 954, ez: "out" },             // contact inside the hold
  { f: 152, pose: "jaka_stance", x: 150, y: FEET_Y, squash: 0.92, ez: "out" }, // landing
  { f: 160, pose: "jaka_stance", x: 158, y: FEET_Y, ez: "out" },        // watches the tall arc cross
  { f: 166, pose: "jaka_dash", x: 205, y: FEET_Y, ez: "out" },          // advance begins as the long set travels
  { f: 174, pose: "jaka_dash", x: 252, y: FEET_Y, ez: "out" },
  { f: 180, pose: "jaka_stance", x: 262, y: FEET_Y, ez: "out" },        // mid court (2.0 m), tracking the set
  { f: 186, pose: "jaka_crouch", x: 285, y: FEET_Y, ez: "lin" },        // load (skill tell) — enters the net window
  { f: 192, pose: "jaka_jump", x: 300, y: 845, ez: "out" },             // leap
  { f: 196, pose: "jaka_spike", x: 318, y: 762, rot: -12, ez: "in" },   // wind-up apex — body cocked back (rotation-sweep start); lower than v5 (fix 5)
  { f: 198, pose: "jaka_serve", x: 326, y: 778, rot: 6, ez: "in" },     // TIP CONTACT A198 (0.66 m) — swept through; soft tap instead of the spike
  { f: 204, pose: "jaka_serve", x: 322, y: 868, rot: 2, ez: "out" },    // descending
  { f: 210, pose: "jaka_stance", x: 318, y: FEET_Y, squash: 0.9, ez: "out" }, // landing
  { f: 216, pose: "jaka_dash", x: 285, y: FEET_Y, ez: "out" },          // steps back out of the net zone
  { f: 222, pose: "jaka_victory", x: 268, y: FEET_Y, ez: "out" },       // POIN! — victory at MID court (1.8 m)
  { f: 236, pose: "jaka_victory", x: 268, y: FEET_Y },
];

export const JALU_KEYS: Key[] = [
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
  { f: 94, pose: "jalu_kick", x: 474, y: 784, rot: -38, ez: "in" },     // POSE SWAP mid-sweep — fully cocked (foot drawn back at (497,564))
  { f: 100, pose: "jalu_kick", x: 482, y: 794, rot: -10, ez: "out" },   // SPIKE CONTACT A100 — swept through at FULL speed; foot lands at (399,589) on the lowered ball
  { f: 107, pose: "jalu_kick", x: 472, y: 832, rot: 10, ez: "in" },     // follow-through — the sweep completes at +10, foot crosses over the net
  { f: 116, pose: "jalu_fall", x: 452, y: 898, rot: 6, ez: "in" },      // falling
  { f: 124, pose: "jalu_stance", x: 442, y: FEET_Y, squash: 0.88, ez: "out" }, // LANDING (1.6 m)
  { f: 132, pose: "jalu_stance", x: 444, y: FEET_Y, ez: "out" },        // recovered — does NOT camp: retreat starts
  { f: 140, pose: "jalu_dash", x: 478, y: FEET_Y, ez: "out" },          // RETREAT — back-pedals as Jaka launches deep
  { f: 150, pose: "jalu_dash", x: 522, y: FEET_Y, ez: "out" },
  { f: 158, pose: "jalu_stance", x: 545, y: FEET_Y, ez: "lin" },        // deep back (3.6 m), set to receive
  { f: 168, pose: "jalu_crouch", x: 548, y: FEET_Y, ez: "out" },        // DEEP RECEIVE A168 (3.7 m) — cushion
  { f: 174, pose: "jalu_crouch", x: 542, y: FEET_Y, ez: "out" },        // absorbs, ball pops up in front
  { f: 180, pose: "jalu_crouch", x: 540, y: FEET_Y, ez: "out" },        // LONG SET A180 — from deep (3.5 m)
  { f: 186, pose: "jalu_dash", x: 478, y: FEET_Y, ez: "out" },          // ADVANCE — chases his own long set
  { f: 192, pose: "jalu_jump", x: 438, y: 852, ez: "out" },             // rises for the block
  { f: 195, pose: "jalu_block", x: 436, y: 714, ez: "out" },            // block rising — offset BACK +30 (fix 5)
  { f: 198, pose: "jalu_block", x: 432, y: 684, ez: "lin" },            // BLOCK APEX at the tip contact — earlier + higher than v5 (was (402,706) at A200)
  { f: 202, pose: "jalu_block", x: 430, y: 696, ez: "lin" },            // starts to descend, beaten by the tip
  { f: 206, pose: "jalu_fall", x: 428, y: 806, rot: 5, ez: "in" },      // realises — falling
  { f: 212, pose: "jalu_fall", x: 432, y: 902, rot: 9, ez: "in" },
  { f: 216, pose: "jalu_fall", x: 436, y: 956, rot: 4, ez: "out" },     // CRASH A216 (at the net — crash window)
  { f: 222, pose: "jalu_hurt", x: 438, y: FEET_Y + 2, ez: "lin" },      // sits up, dizzy
  { f: 236, pose: "jalu_hurt", x: 438, y: FEET_Y + 2 },
];

// ---------------- ball (ANIM frames) ------------------------------
// Physics per touch type: serve FLAT and fast; receive/set = soft
// cushion pops; set 1 = high lob (peak ~2.6 m); spike = steep
// drive; dig pop high; DEEP RETURN = the slowest ball — a tall
// arc (peak ~3.4 m) crossing the whole court in ~0.95 s; LONG SET
// from deep travels high toward the net; tip creeps over the tape
// and drops dead.
export type BallLeg = {
  f0: number; f1: number; x0: number; y0: number; x1: number; y1: number;
  lift: number; state: "ball" | "fire" | "energy"; spin: number; ease: EaseName;
};
export const BALL_LEGS: BallLeg[] = [
  { f0: 6,   f1: 16,  x0: 158, y0: 896, x1: 302, y1: 721, lift: 14, state: "ball", spin: 40, ease: "out" },   // the toss
  { f0: 16,  f1: 30,  x0: 302, y0: 721, x1: 552, y1: 898, lift: 135, state: "ball", spin: 260, ease: "out" }, // SERVE — flat, skims the tape
  { f0: 30,  f1: 44,  x0: 552, y0: 898, x1: 462, y1: 876, lift: 110, state: "ball", spin: 60, ease: "lin" },  // cushion pop-up (toward mid court)
  { f0: 44,  f1: 74,  x0: 462, y0: 876, x1: 410, y1: 552, lift: 205, state: "ball", spin: 45, ease: "lin" },  // SET 1 — high slow lob from mid
  { f0: 74,  f1: 100, x0: 410, y0: 552, x1: 402, y1: 572, lift: 6, state: "ball", spin: 12, ease: "lin" },    // settles at the top — v6: hangs lower (402,572) where the swept foot lands
  { f0: 100, f1: 118, x0: 402, y0: 572, x1: 245, y1: 872, lift: 8, state: "fire", spin: 340, ease: "in" },    // ROLL SPIKE drive — steep
  { f0: 118, f1: 136, x0: 245, y0: 872, x1: 172, y1: 648, lift: 170, state: "ball", spin: 90, ease: "lin" },  // dig pop — high, drifts back to Jaka
  { f0: 136, f1: 140, x0: 172, y0: 648, x1: 170, y1: 644, lift: 4, state: "ball", spin: 10, ease: "lin" },    // hangs over deep court
  { f0: 140, f1: 168, x0: 170, y0: 644, x1: 545, y1: 860, lift: 380, state: "ball", spin: 200, ease: "out" }, // DEEP RETURN — tall arc, whole court, slowest ball
  { f0: 168, f1: 180, x0: 545, y0: 860, x1: 536, y1: 700, lift: 120, state: "ball", spin: 55, ease: "lin" },  // deep cushion pop-up
  { f0: 180, f1: 198, x0: 536, y0: 700, x1: 334, y1: 538, lift: 150, state: "ball", spin: 70, ease: "lin" },  // LONG SET — high, from deep to the net; v6 tip point lower + forward of the block foot (fix 5)
  { f0: 198, f1: 212, x0: 334, y0: 538, x1: 382, y1: 938, lift: 30, state: "ball", spin: 130, ease: "in" },    // the tip: creeps over the tape, drops dead
  { f0: 212, f1: 222, x0: 382, y0: 938, x1: 394, y1: 944, lift: 28, state: "ball", spin: 60, ease: "lin" },   // the point bounce
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 158, 896], [222, 394, 944],
];
// ball squash at the heavy contacts (struck side, ~2 f)
const SQUASH_WIN: Array<[number, number, number, number]> = [
  // [f0, f1, scaleY, scaleX]
  [16, 18, 0.92, 1.05], [100, 103, 0.82, 1.12], [118, 120, 0.88, 1.08],
  [140, 142, 0.9, 1.06], [212, 214, 0.9, 1.06],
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
    jalu: [[218, 85]], // -15% on the point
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
  for (const [f0, v] of [[16, 1], [30, 2], [44, 3], [100, 4], [118, 5], [140, 6], [168, 7], [180, 8], [198, 9]] as Array<[number, number]>) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => (ef >= 214 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean; skill?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 80, f1: 104, text: "ROLL SPIKE!", skill: true },
  { f0: 186, f1: 210, text: "SPIKE TIPUAN!", skill: true },
  { f0: 224, f1: 240, text: "POIN PENIPUAN!", big: true },
];

// Skill activation frames (aura + screen flash + popup timing).
export const SKILL1 = 78;
export const SKILL2 = 184;

// SFX cue frames in REAL frames — mirror of production-takraw/audio7.
// (Computed from the same integrator; see audio7/sfx_cues.json.)
export const SFX_REAL = {
  serveWhoosh: 13, serveHit: 16,
  receiveTap: 33, jaluDash: 44, setTap: 47,
  skill1Charge: 90, spikeWhoosh: 120, spikeHit: 127, driveWhoosh: 138,
  digWhoosh: 144, digHit: 152, scramble: 165,
  deepWhoosh: 174, deepHit: 177, deepFlight: 194,
  deepReceiveTap: 207, longSetTap: 222,
  skill2Riser: 231, windupWhoosh: 247, tipHit: 256,
  pointBoom: 272, whistle: 276, crashThud: 279,
  fanfare: 281, confettiPop: 285,
};
