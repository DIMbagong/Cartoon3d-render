// TAKRAW CLASH v8 — 10 s REVIEW SCENE. v7 plus deaji's three
// fixes (2026-12-03, after his v6/v7 review):
//   1. THE NET IS A REAL DIVIDER: the procedural net is redrawn
//      as a SUBSTANTIAL barrier — a wide mesh panel (NET_X +-120)
//      with a thick white top tape and posts at its edges (TSX).
//      HARD SEPARATION RULE: a fighter's BODY (torso/head) may
//      NEVER cross the net plane; only the striking FOOT may
//      cross OVER the tape, as in real takraw. Both contacts are
//      choreographed to it: at the tip, Jaka's body stays 25+ px
//      on his side while his foot reaches over the tape; Jalu's
//      block body stays 30+ px on his side — the mesh shows in
//      the gap between them. Verified by pixel measurement
//      (production-takraw/v8work/measure.py).
//   2. LONG LOB + RETREAT: after the dig, Jaka launches a LONG
//      HIGH LOB from deep that sails OVER Jalu's head to the
//      deep back of Jalu's side (ball reaches 5.61 m from the
//      net, peak ~3.4 m). Jalu — recovered to home base after
//      his spike — TURNS AND RUNS BACK ~2.7 m during the flight
//      to get under it at the back line and plays his long set
//      FROM THERE.
//   3. HOME-BASE RECOVERY: HOME BASE is defined per fighter at
//      mid-court (Jaka 232 = 2.50 m, Jalu 495 = 2.63 m). After
//      EVERY net action the actor visibly recovers to home base
//      (dash + dust) and settles BEFORE his next ball contact:
//      Jalu lands from the roll spike -> home -> only then the
//      run back; Jaka tips -> recovers -> victory AT home base.
//      The final crash is the only exception (rally over).
// Kept from v7/v6/v5: all effect-placement fixes (burst sizes
// and anchors, foot glow, chip at the HUD, no spike smear, SVG
// birds), ball x1.25 + trail, stage raised 80 px, scale lock,
// parallax, ambient life, hit-stop ladder, slow-mo covering
// ONLY the wind-ups, CC0 sound design. Audio:
// production-takraw/audio8/mix.wav (audio7 design retimed).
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
// Platform spans past both frame edges, marked court runs
// x 16..704 (688 px = 13.4 m), net at its centre, feet on the deck.
export const PLAT = { w: 1240, h: 298, x: -263, y: 748 };
export const FEET_Y = 960;
export const NET_X = 360;
export const NET_TOP = 696;               // 960 - 264 = 0.88 x 300
export const NET_BOTTOM = 828;            // mesh band ~0.76 m deep
// v8 (fix 1): the net panel is a wide divider, posts at its edges.
export const NET_LEFT = NET_X - 120;      // 240
export const NET_RIGHT = NET_X + 120;     // 480
export const COURT_L = 16;
export const COURT_R = 704;
export const SERVER_JAKA_X = 142;         // 360 - 0.634 x 344 (4.25 m)
export const SERVER_JALU_X = 578;         // 360 + 0.634 x 344
// v8 (fix 3): HOME BASE per fighter — mid-court ready position
// each actor recovers to after a net action (metres from net).
export const JAKA_HOME_X = 232;           // 2.50 m
export const JALU_HOME_X = 495;           // 2.63 m

// ---------------- scale lock (v4: pulled-back master) -------------
export const JAKA_SCALE = 300 / SPR.jaka_stance[1]; // 0.5525
export const JALU_SCALE = 310 / SPR.jalu_stance[1]; // 0.5391

// ---------------- time mapping: hit-stop + slow motion ------------
// Hit-stop ladder at 30 fps: light 2f, medium 3f, skill 7f.
// Contacts: serve, ROLL SPIKE, dig, LOB launch, tip, point bounce.
export const STOPS: Array<[number, number]> = [
  [16, 2],   // serve — light
  [100, 7],  // ROLL SPIKE contact — skill/finisher
  [118, 3],  // the dig — medium
  [140, 2],  // LOB launch — light
  [208, 2],  // the tip — light (deliberate subversion)
  [222, 3],  // the point bounce — medium
];
export const CRASH = 226; // Jalu's body hits the ground (anim)
// Slow-mo windows (anim): ramp in, hold, ramp out — smoothstepped.
// Each window covers ONLY the anticipation / wind-up and its
// release ramp COMPLETES BEFORE the contact (a3 < contact), so
// the strike itself lands at full speed.
export const SLOWMO = [
  { a0: 70, a1: 78, a2: 90, a3: 96, s: 0.42 },  // ROLL SPIKE wind-up (contact A100 at full speed)
  { a0: 192, a1: 198, a2: 204, a3: 207, s: 0.44 }, // TIPUAN wind-up: long-set arrival + load + leap (tip A208 at full speed)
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
// shot ONLY for the roll spike, medium for the tipuan finish,
// wide for the point. Fixed framings with <=2% drift.
export type Shot = { f0: number; f1: number; s: number; tx: number; ty: number; driftTx: number };
export const SHOTS: Shot[] = [
  { f0: 0,   f1: 74,  s: 1.00, tx: 0, ty: 0,   driftTx: 0 },  // S1 MASTER: serve/receive/set-from-mid
  { f0: 75,  f1: 101, s: 1.22, tx: -20, ty: 30, driftTx: 0 },  // S2 TIGHT NET: roll spike (striker whole in frame)
  { f0: 102, f1: 186, s: 1.00, tx: 0, ty: 0,   driftTx: 3 },  // S3 MASTER: dig + recovery + LOB + run back + long set
  { f0: 187, f1: 224, s: 1.18, tx: 6, ty: -26, driftTx: 2 },  // S4 MEDIUM: advance + tipuan vs block across the divider
  { f0: 225, f1: 248, s: 0.98, tx: 0, ty: 0,   driftTx: 0 },  // S5 MASTER: crash + point + victory at home base
];
export const shotAt = (ef: number): Shot => {
  for (const sh of SHOTS) if (ef >= sh.f0 && ef <= sh.f1) return sh;
  return SHOTS[SHOTS.length - 1];
};
// camera punch-in: scale bump riding on the shot framing —
// heavy hit +8% (spike), +4% at the crash; rises fast, eases back.
const PUNCH: Array<[number, number, number]> = [
  [100, 114, 0.08], // spike contact -> settles as the drive leaves
  [226, 236, 0.04], // crash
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
// DIRECTIONAL shake with decay, re-aimed at the v8 contacts.
type ShakeEv = { f: number; dx: number; dy: number; amp: number; dur: number };
export const SHAKES: ShakeEv[] = [
  { f: 16, dx: 1, dy: 0.3, amp: 3, dur: 6 },       // serve
  { f: 100, dx: -0.85, dy: 0.55, amp: 11, dur: 16 }, // spike — finisher class
  { f: 118, dx: -1, dy: 0.25, amp: 5, dur: 9 },    // dig
  { f: 140, dx: 0.85, dy: 0.3, amp: 5, dur: 9 },   // LOB launch (ball driven right, high)
  { f: 208, dx: 0.4, dy: 0.6, amp: 2, dur: 4 },    // tip — barely a nudge
  { f: 222, dx: 0.2, dy: 1, amp: 6, dur: 10 },     // point bounce
  { f: 226, dx: 0.5, dy: 0.8, amp: 5, dur: 9 },    // crash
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
// uses that key's easing. `flip` (v8) overrides the actor's
// default facing from that key on — Jalu's run back to his back
// line is the one place he turns away from the net.
// Distances in the comments are metres from the net plane
// (anchor x vs NET_X=360, 51.3 px per metre).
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
  { f: 54, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "lin" },         // HOME BASE (2.50 m) — holds through the set + spike
  { f: 96, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "out" },         // tracks the spike wind-up
  { f: 100, pose: "jaka_crouch", x: 222, y: FEET_Y, squash: 0.96, ez: "out" }, // REACTION A100: brace + recoil on the spike contact beat
  { f: 105, pose: "jaka_crouch", x: 220, y: FEET_Y, squash: 0.97, ez: "out" }, // brace holds through the hit-stop, then the dive
  { f: 108, pose: "jaka_dive", x: 222, y: 950, ez: "out" },             // dive launch toward the driven ball
  { f: 118, pose: "jaka_dive", x: 198, y: 953, ez: "in" },              // DIG CONTACT A118 (3.16 m) — foot at the ball
  { f: 126, pose: "jaka_crouch", x: 205, y: FEET_Y, squash: 0.92, ez: "out" }, // scramble up
  { f: 132, pose: "jaka_stance", x: 210, y: FEET_Y, ez: "out" },
  { f: 134, pose: "jaka_dash", x: 165, y: FEET_Y, ez: "out" },          // RETREAT deep — gets behind his own dig pop
  { f: 138, pose: "jaka_crouch", x: 150, y: FEET_Y, ez: "out" },        // load (4.09 m)
  { f: 140, pose: "jaka_kick", x: 140, y: 950, ez: "lin" },             // LOB LAUNCH A140 (4.32 m)
  { f: 146, pose: "jaka_kick", x: 142, y: 954, ez: "out" },             // contact inside the hold
  { f: 152, pose: "jaka_stance", x: 152, y: FEET_Y, squash: 0.92, ez: "out" }, // landing
  { f: 158, pose: "jaka_dash", x: 190, y: FEET_Y, ez: "out" },          // advance toward home under his own lob
  { f: 166, pose: "jaka_dash", x: 224, y: FEET_Y, ez: "out" },
  { f: 172, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "out" },        // HOME BASE again — settled before the long set arrives
  { f: 186, pose: "jaka_stance", x: 232, y: FEET_Y, ez: "lin" },        // holds home, tracks the long set in
  { f: 194, pose: "jaka_crouch", x: 258, y: FEET_Y, ez: "out" },        // load (skill tell) — leaves home toward the net
  { f: 198, pose: "jaka_crouch", x: 262, y: FEET_Y, ez: "out" },        // load deepens
  { f: 203, pose: "jaka_kick", x: 290, y: 800, rot: -18, ez: "in" },     // LEAP — leg cocked back HIGH (the fake spike); body stays home-side of the plane
  { f: 208, pose: "jaka_kick", x: 288, y: 806, rot: 4, ez: "in" },      // TIP CONTACT A208 — swept through; the FOOT crosses over the tape, the body does not (body edge ~25 px home-side)
  { f: 211, pose: "jaka_kick", x: 284, y: 838, rot: 2, ez: "in" },     // follow-through — leg still extended but HIGH (shoe above the tape); slow segment so the tuck swap does not rush the leg down across the mesh
  { f: 212, pose: "jaka_stance", x: 246, y: 912, squash: 0.95, ez: "out" }, // early tuck swap: legs under him for the drop (the extended kick pose never descends across the mesh band); lands left enough that even his guard fist clears the plane
  { f: 220, pose: "jaka_stance", x: 244, y: FEET_Y, squash: 0.9, ez: "out" }, // landing (2.26 m) — shifted left so even his lead fist clears the plane
  { f: 226, pose: "jaka_dash", x: 238, y: FEET_Y, ez: "out" },          // RECOVERY toward home base
  { f: 232, pose: "jaka_victory", x: 232, y: FEET_Y, ez: "out" },       // POIN! — victory AT HOME BASE (2.50 m)
  { f: 248, pose: "jaka_victory", x: 232, y: FEET_Y },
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
  { f: 94, pose: "jalu_kick", x: 474, y: 784, rot: -38, ez: "in" },     // POSE SWAP mid-sweep — fully cocked
  { f: 100, pose: "jalu_kick", x: 482, y: 794, rot: -10, ez: "out" },   // SPIKE CONTACT A100 — swept through at FULL speed; foot over the tape, body home-side
  { f: 107, pose: "jalu_kick", x: 476, y: 798, rot: 13, ez: "out" },    // follow-through rides HIGH — the striking foot stays OVER the tape until it retracts (v8 fix 1)
  { f: 113, pose: "jalu_kick", x: 472, y: 806, rot: 8, ez: "out" },     // descending HIGH, leg retracting to his side (foot clears the tape before it comes down)
  { f: 116, pose: "jalu_fall", x: 494, y: 898, rot: 6, ez: "in" },      // falling — wide fall sprite shifted right so even its raised foot clears the plane
  { f: 124, pose: "jalu_stance", x: 486, y: FEET_Y, squash: 0.88, ez: "out" }, // LANDING (2.46 m) — body fully home-side, lead fist clear of the plane
  { f: 130, pose: "jalu_dash", x: 492, y: FEET_Y, ez: "out" },          // RECOVERY (fix 3): back-pedals to home base, still facing play
  { f: 138, pose: "jalu_dash", x: 494, y: FEET_Y, ez: "out" },
  { f: 144, pose: "jalu_stance", x: 495, y: FEET_Y, ez: "lin" },        // HOME BASE (2.63 m) — SETTLED before his next contact
  { f: 150, pose: "jalu_dash", x: 495, y: FEET_Y, flip: false, ez: "out" }, // TURN (fix 2): wheels around in place at home base, now facing his own back line
  { f: 158, pose: "jalu_dash", x: 565, y: FEET_Y, flip: false, ez: "out" },
  { f: 166, pose: "jalu_dash", x: 610, y: FEET_Y, flip: false, ez: "out" },
  { f: 172, pose: "jalu_crouch", x: 634, y: FEET_Y, ez: "out" },         // arrives at the back line (5.34 m), turns back to play the ball
  { f: 176, pose: "jalu_crouch", x: 636, y: FEET_Y, ez: "out" },        // DEEP RECEIVE A176 (5.38 m) — cushion, reaching back under the lob
  { f: 182, pose: "jalu_crouch", x: 632, y: FEET_Y, ez: "out" },        // absorbs, ball pops up in front of him
  { f: 186, pose: "jalu_crouch", x: 630, y: FEET_Y, ez: "out" },        // LONG SET CONTACT A186 — from deep (5.26 m)
  { f: 192, pose: "jalu_dash", x: 560, y: FEET_Y, ez: "out" },          // ADVANCE — chases his own long set
  { f: 198, pose: "jalu_dash", x: 515, y: FEET_Y, ez: "out" },
  { f: 203, pose: "jalu_jump", x: 498, y: 852, ez: "out" },             // rises for the block
  { f: 206, pose: "jalu_block", x: 492, y: 724, ez: "out" },            // block rising — body stays on HIS side of the divider
  { f: 208, pose: "jalu_block", x: 490, y: 706, ez: "lin" },            // BLOCK APEX at the tip contact (body edge ~30 px home-side of the plane)
  { f: 212, pose: "jalu_block", x: 490, y: 724, ez: "lin" },            // starts to descend, beaten by the tip
  { f: 216, pose: "jalu_fall", x: 492, y: 812, rot: 5, ez: "in" },      // realises — falling back
  { f: 222, pose: "jalu_fall", x: 494, y: 908, rot: 9, ez: "in" },
  { f: 226, pose: "jalu_fall", x: 496, y: 956, rot: 4, ez: "out" },     // CRASH A226 — on HIS side (rally over: the one recovery exception)
  { f: 232, pose: "jalu_hurt", x: 498, y: FEET_Y + 2, ez: "lin" },      // sits up, dizzy
  { f: 248, pose: "jalu_hurt", x: 498, y: FEET_Y + 2 },
];

// ---------------- ball (ANIM frames) ------------------------------
// Physics per touch type: serve FLAT and fast; receive/set = soft
// cushion pops; set 1 = high lob (peak ~2.6 m); spike = steep
// drive; dig pop high; the LOB (fix 2) = the slowest ball of the
// rally — a tall arc (peak ~3.4 m) from Jaka's deep court OVER
// Jalu's head to the deep back of Jalu's side (5.61 m), ~1.2 s of
// flight while Jalu runs back under it; LONG SET from the back
// line travels high forward to the tape; tip creeps over the
// tape and drops dead on Jalu's side.
export type BallLeg = {
  f0: number; f1: number; x0: number; y0: number; x1: number; y1: number;
  lift: number; state: "ball" | "fire" | "energy"; spin: number; ease: EaseName;
};
export const BALL_LEGS: BallLeg[] = [
  { f0: 6,   f1: 16,  x0: 158, y0: 896, x1: 302, y1: 721, lift: 14, state: "ball", spin: 40, ease: "out" },   // the toss
  { f0: 16,  f1: 30,  x0: 302, y0: 721, x1: 552, y1: 898, lift: 135, state: "ball", spin: 260, ease: "out" }, // SERVE — flat, skims the tape
  { f0: 30,  f1: 44,  x0: 552, y0: 898, x1: 462, y1: 876, lift: 110, state: "ball", spin: 60, ease: "lin" },  // cushion pop-up (toward mid court)
  { f0: 44,  f1: 74,  x0: 462, y0: 876, x1: 410, y1: 552, lift: 205, state: "ball", spin: 45, ease: "lin" },  // SET 1 — high slow lob from mid
  { f0: 74,  f1: 100, x0: 410, y0: 552, x1: 402, y1: 572, lift: 6, state: "ball", spin: 12, ease: "lin" },    // settles at the top — hangs where the swept foot lands
  { f0: 100, f1: 118, x0: 402, y0: 572, x1: 245, y1: 872, lift: 8, state: "fire", spin: 340, ease: "in" },    // ROLL SPIKE drive — steep
  { f0: 118, f1: 136, x0: 245, y0: 872, x1: 172, y1: 648, lift: 170, state: "ball", spin: 90, ease: "lin" },  // dig pop — high, drifts back to Jaka
  { f0: 136, f1: 140, x0: 172, y0: 648, x1: 170, y1: 644, lift: 4, state: "ball", spin: 10, ease: "lin" },    // hangs over deep court
  { f0: 140, f1: 176, x0: 170, y0: 644, x1: 648, y1: 868, lift: 400, state: "ball", spin: 220, ease: "lin" }, // THE LOB (fix 2) — tall arc over Jalu's head to his deep back (5.61 m), the slowest ball
  { f0: 176, f1: 186, x0: 648, y0: 868, x1: 612, y1: 692, lift: 115, state: "ball", spin: 55, ease: "lin" },  // deep cushion pop-up at the back line
  { f0: 186, f1: 208, x0: 612, y0: 692, x1: 368, y1: 580, lift: 165, state: "ball", spin: 80, ease: "lin" },  // LONG SET — high, from the back line to the tape
  { f0: 208, f1: 222, x0: 368, y0: 580, x1: 400, y1: 938, lift: 24, state: "ball", spin: 130, ease: "in" },   // the tip: creeps over the tape, drops dead
  { f0: 222, f1: 232, x0: 400, y0: 938, x1: 410, y1: 944, lift: 26, state: "ball", spin: 60, ease: "lin" },   // the point bounce
];
export const BALL_REST: Array<[number, number, number]> = [
  [0, 158, 896], [232, 410, 944],
];
// ball squash at the heavy contacts (struck side, ~2 f)
const SQUASH_WIN: Array<[number, number, number, number]> = [
  // [f0, f1, scaleY, scaleX]
  [16, 18, 0.92, 1.05], [100, 103, 0.82, 1.12], [118, 120, 0.88, 1.08],
  [140, 142, 0.9, 1.06], [222, 224, 0.9, 1.06],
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
    jalu: [[228, 85]], // -15% on the point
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
  for (const [f0, v] of [[16, 1], [30, 2], [44, 3], [100, 4], [118, 5], [140, 6], [176, 7], [186, 8], [208, 9]] as Array<[number, number]>) {
    if (ef >= f0) r = v;
  }
  return r;
};
export const scoreAt = (ef: number): [number, number] => (ef >= 224 ? [1, 0] : [0, 0]);

export type Caption = { f0: number; f1: number; text: string; big?: boolean; skill?: boolean };
export const CAPTIONS: Caption[] = [
  { f0: 80, f1: 104, text: "ROLL SPIKE!", skill: true },
  { f0: 196, f1: 220, text: "SPIKE TIPUAN!", skill: true },
  { f0: 234, f1: 250, text: "POIN PENIPUAN!", big: true },
];

// Skill activation frames (aura + screen flash + popup timing).
export const SKILL1 = 78;
export const SKILL2 = 192;

// SFX cue frames in REAL frames — mirror of production-takraw/audio8.
// (Computed from the same integrator; see audio8/sfx_cues.json.
//  Filled in from the esbuild probe of this file's ANIM_TABLE.)
export const SFX_REAL = {
  serveWhoosh: 13, serveHit: 16,
  receiveTap: 33, jaluDash: 43, setTap: 47,
  skill1Charge: 88, spikeWhoosh: 120, spikeHit: 127, driveWhoosh: 137,
  digWhoosh: 144, digHit: 152, scramble: 165,
  lobWhoosh: 174, lobHit: 177, lobFlight: 195,
  deepReceiveTap: 215, longSetTap: 225,
  skill2Riser: 234, windupWhoosh: 250, tipHit: 259,
  pointBoom: 275, whistle: 279, crashThud: 282,
  fanfare: 284, confettiPop: 288,
};
