// Phantom-jam traffic simulation — PURE math, precomputed once, deterministic
// and frame-exact (Remotion renders frames out of order, so world.ts may only
// LOOK UP state, never integrate it). Two systems:
//
// RING (the Sugiyama 2008 experiment): 22 cars on a circular track. Each car
// wants the speed of a travelling speed FIELD: v = V_FREE everywhere except a
// gaussian dip centred on the wave angle wa(t). The wave centre itself rotates
// BACKWARD (opposite the cars) at 20 km/h against the cars' 30 km/h. A damped
// follow law keeps order without overlap: the field sets the pace, a gap cap
// keeps cars off their leader, and once a car's gap drops below its desired
// gap (which itself shrinks toward the stop gap as the leader slows — drivers
// close up in a crawl, space out at speed) its speed is pulled BELOW the
// leader's in proportion to the deficit. The dip therefore makes cars bunch,
// brake (brake value ∝ deceleration + jam floor), stop, and escape at the
// cluster front — the phantom jam. A scripted depth envelope depth(f)
// choreographs the shots: wave on (S2), dissolved for the clean experiment
// (S3), regrown (S4), max density (S9), dissolved by the hero (S10).
//
// STAGING BLENDS: two shot windows are staged exactly, the way the real
// experiment is staged — S3/S12 blend the ring to perfectly even spacing
// (following the traffic's own centroid, so motion stays continuous), and
// S10–S11 blend to a profile where the hero holds a 7.5-unit gap while the
// rest flow evenly. Physics owns everything else.
//
// STRAIGHT (the close-up road): 10 cars behind a leader whose speed profile
// is scripted — a gentle wobble in S1, a distinct brake dip in S5, a near-
// stop in S6. Followers use the same follow law fed with a DELAYED leader
// speed, so the brake cascade amplifies car by car like the narration says.
import { TOTAL } from "./story";

export const RING_R = 25;                 // ring radius (inner 19 / outer 31 asphalt)
export const RING_N = 22;                 // the 22 experiment cars
export const CAR_LEN = 4.3;               // library car bumper-to-bumper length
export const CIRC = 2 * Math.PI * RING_R; // ≈157.1 units of track
export const GAP_EQ = CIRC / RING_N - CAR_LEN; // ≈2.84 even bumper gap
export const V_FREE = 5.7;                // units/s ≈ 30 km/h at ring scale
export const WAVE_OMEGA = (2 / 3) * V_FREE / RING_R; // rad/s backward ≈ 0.152 (20 km/h)
export const SIGMA = 0.38;                // wave dip width (rad)
export const HERO = 0;                    // ring car index of the hero
export const HERO_GAP = 7.5;              // the gap the hero holds in S10–S11
export const STR_N = 10;
export const STR_V = 6.3;                 // straight-road free speed (units/s)
export const STR_Z = 58;                  // straight lane z
export const STR_GAP_EQ = 3.4;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sstep = (x: number) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const TAU = Math.PI * 2;
const wrapPi = (a: number) => { let d = a % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const angDiff = (a: number, b: number) => wrapPi(a - b);

/** piecewise-smooth envelope through [frame, value] keys */
const envelope = (keys: [number, number][]) => (f: number) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i], [f1, v1] = keys[i + 1];
    if (f < f1) return v0 + (v1 - v0) * sstep((f - f0) / (f1 - f0));
  }
  return keys[keys.length - 1][1];
};

/** wave depth per frame — the shot choreography (see header) */
export const depthAt = envelope([
  [0, 0.65], [217, 0.97], [380, 0.97], [450, 0],       // S1 bg, S2 strong, dissolve into S3
  [760, 0], [896, 0.85],                                // S4: regrows from zero
  [1186, 0.92], [1398, 0.9], [1859, 1.0], [2083, 1.0],  // S5–S9: full jam
  [2200, 0.12], [2502, 0.12], [2725, 0.12],             // S10–S11: hero dissolves it
  [2900, 0], [3213, 0],                                 // S12: gone
]);
/** jam stopping gap: tighter during S9 (dense shot) */
export const gapStopAt = envelope([
  [0, 0.9], [1859, 0.9], [1960, 0.5], [2083, 0.5], [2160, 0.9], [3213, 0.9],
]);
/** hero physics blend (its desired gap grows): just before S10 → through S11 */
export const heroKAt = envelope([
  [0, 0], [2000, 0], [2150, 1], [2600, 1], [2725, 0], [3213, 0],
]);
/** staging blend to perfectly even spacing: S3 (released as the S4 wave
 * regrows) and the calm S12 ending */
const evenKAt = envelope([
  [0, 0], [455, 0], [580, 1], [745, 1], [800, 0],
  [2760, 0], [2920, 1], [3213, 1],
]);
/** staging blend to the hero profile (hero gap = HERO_GAP, rest even) */
const heroStageKAt = envelope([
  [0, 0], [2150, 0], [2350, 1], [2725, 1], [2850, 0], [3213, 0],
]);

export type JamSim = {
  ringTheta: Float32Array;  // [f * RING_N + i]
  ringV: Float32Array;
  ringBrake: Float32Array;  // 0..1
  waveAngle: Float32Array;  // [f]
  waveDepth: Float32Array;  // [f]
  strX: Float32Array;       // [f * STR_N + i], car 0 = leader (front)
  strV: Float32Array;
  strBrake: Float32Array;
};

const ACCEL = 2.0, DECEL = 3.2; // units/s²

export const simulateJam = (): JamSim => {
  const waveAngle = new Float32Array(TOTAL);
  const waveDepth = new Float32Array(TOTAL);
  const strX = new Float32Array(TOTAL * STR_N);
  const strV = new Float32Array(TOTAL * STR_N);
  const strBrake = new Float32Array(TOTAL * STR_N);

  // ---------------- ring physics ----------------
  const thetaAll = new Float64Array(TOTAL * RING_N);
  const th = new Float64Array(RING_N), vv = new Float64Array(RING_N);
  for (let i = 0; i < RING_N; i++) { th[i] = (i * TAU) / RING_N; vv[i] = V_FREE; }
  let wa = 2.2;
  const gapRing = (i: number) => {
    const lead = (i + 1) % RING_N;
    let d = (th[lead] - th[i]) % TAU; if (d < 0) d += TAU;
    return d * RING_R - CAR_LEN;
  };
  for (let f = 0; f < TOTAL; f++) {
    const depth = depthAt(f), gapStop = gapStopAt(f), heroK = heroKAt(f);
    waveAngle[f] = wa; waveDepth[f] = depth;
    for (let s = 0; s < 2; s++) {
      const dt = 1 / 60;
      const gaps = new Float64Array(RING_N);
      for (let i = 0; i < RING_N; i++) gaps[i] = gapRing(i);
      const newV = new Float64Array(RING_N);
      for (let i = 0; i < RING_N; i++) {
        const lead = (i + 1) % RING_N;
        const dAng = angDiff(th[i], wa);
        const vField = V_FREE * (1 - depth * Math.exp(-(dAng * dAng) / (2 * SIGMA * SIGMA)));
        const gapTarget = i === HERO ? GAP_EQ * (1 + 1.6 * heroK) : GAP_EQ;
        const mod = clamp(1 + 0.22 * (gaps[i] - gapTarget) / gapTarget, 0.7, 1.15);
        const jamK = clamp(1 - vv[lead] / 2.2, 0, 1);
        const center = gapTarget * (1 - jamK) + gapStop * jamK;
        const followCap = vv[lead] + Math.max(0, gaps[i] - gapStop) * 1.6;
        let desired = Math.min(vField * mod, followCap);
        if (gaps[i] < center) {
          desired = Math.min(desired, vv[lead] + clamp((gaps[i] - center) * 0.55, -1.6, 0));
        }
        const dv = clamp(desired - vv[i], -DECEL * dt, ACCEL * dt);
        newV[i] = Math.max(0, vv[i] + dv);
      }
      for (let i = 0; i < RING_N; i++) { vv[i] = newV[i]; th[i] += (vv[i] / RING_R) * dt; }
      // hard non-overlap clamp (order is preserved, so this is a pure safety net)
      for (let i = 0; i < RING_N; i++) {
        const lead = (i + 1) % RING_N;
        if (gapRing(i) < 0.35) {
          th[i] = th[lead] - (CAR_LEN + 0.35) / RING_R;
          vv[i] = Math.min(vv[i], vv[lead]);
        }
      }
    }
    for (let i = 0; i < RING_N; i++) thetaAll[f * RING_N + i] = th[i];
    if (depth > 0.02) wa -= WAVE_OMEGA / 30; // wave travels backward, one frame's worth
  }

  // ---------------- staging blends ----------------
  const evenOff = new Float64Array(RING_N);
  for (let i = 0; i < RING_N; i++) evenOff[i] = (i * TAU) / RING_N;
  const heroOff = new Float64Array(RING_N);
  {
    const restGap = (CIRC - RING_N * CAR_LEN - HERO_GAP) / (RING_N - 1);
    let acc = 0;
    for (let i = 0; i < RING_N; i++) {
      heroOff[i] = acc;
      acc += (CAR_LEN + (i === HERO ? HERO_GAP : restGap)) / RING_R;
    }
  }
  const blendRow = (f: number, off: Float64Array, k: number) => {
    if (k <= 0) return;
    const base = f * RING_N;
    const anchor = thetaAll[base];
    const resid = new Float64Array(RING_N);
    let m = 0;
    for (let i = 0; i < RING_N; i++) { resid[i] = wrapPi(thetaAll[base + i] - anchor - off[i]); m += resid[i]; }
    m /= RING_N;
    for (let i = 0; i < RING_N; i++) thetaAll[base + i] -= k * (resid[i] - m);
  };
  for (let f = 0; f < TOTAL; f++) {
    blendRow(f, heroOff, heroStageKAt(f));
    blendRow(f, evenOff, evenKAt(f));
  }

  // ---------------- derive ring v / brake from final angles ----------------
  const ringTheta = new Float32Array(TOTAL * RING_N);
  const ringV = new Float32Array(TOTAL * RING_N);
  const ringBrake = new Float32Array(TOTAL * RING_N);
  for (let i = 0; i < TOTAL * RING_N; i++) ringTheta[i] = thetaAll[i];
  const gapAt = (f: number, i: number) => {
    const a = thetaAll[f * RING_N + i], b = thetaAll[f * RING_N + ((i + 1) % RING_N)];
    let d = (b - a) % TAU; if (d < 0) d += TAU;
    return d * RING_R - CAR_LEN;
  };
  for (let i = 0; i < RING_N; i++) {
    let br = 0, prevV = V_FREE;
    for (let f = 0; f < TOTAL; f++) {
      const f0 = Math.max(0, f - 1) * RING_N + i, f1 = Math.min(TOTAL - 1, f + 1) * RING_N + i;
      let d = thetaAll[f1] - thetaAll[f0];
      if (d < -Math.PI) d += TAU; // (angles are cumulative, this is just a guard)
      const v = (d * RING_R * 30) / (Math.min(TOTAL - 1, f + 1) - Math.max(0, f - 1));
      ringV[f * RING_N + i] = v;
      let raw = clamp((-(v - prevV) * 30) / 2.6, 0, 1);
      if (v < 0.6 && gapAt(f, i) < 2.6) raw = Math.max(raw, 0.8); // stopped in the jam: brake stays lit
      br += (raw - br) * 0.25;
      ringBrake[f * RING_N + i] = br;
      prevV = v;
    }
  }

  // ---------------- straight ----------------
  const sx = new Float64Array(STR_N), sv = new Float64Array(STR_N), sb = new Float64Array(STR_N);
  const initPlatoon = (leaderX: number) => {
    for (let i = 0; i < STR_N; i++) {
      sx[i] = leaderX - i * (CAR_LEN + STR_GAP_EQ);
      sv[i] = STR_V; sb[i] = 0;
    }
  };
  initPlatoon(-30);
  const hist: number[][] = Array.from({ length: STR_N }, () => []); // per-car speed history (reaction delay)
  const leaderSpeed = (f: number) => {
    let v = STR_V;
    if (f < 217) v *= 0.88 + 0.12 * Math.sin(f * 0.02);                    // S1 gentle wobble
    const g = (c: number, w: number) => Math.exp(-(((f - c) / w) ** 2));
    v -= STR_V * 0.62 * g(1015, 60);                                      // S5 brake dip
    v -= STR_V * 0.96 * g(1255, 95);                                      // S6 near-stop
    return Math.max(0, v);
  };
  const gapStr = (i: number) => sx[i - 1] - sx[i] - CAR_LEN; // i ≥ 1
  for (let f = 0; f < TOTAL; f++) {
    if (f === 880) initPlatoon(-38);                 // re-stage the platoon just before the S5 close-up
    if (sx[0] > 100) initPlatoon(-100);              // leader left the diorama: recycle behind
    for (let i = 0; i < STR_N; i++) hist[i].push(sv[i]);
    for (let s = 0; s < 2; s++) {
      const dt = 1 / 60;
      const newV = new Float64Array(STR_N);
      newV[0] = leaderSpeed(f);
      for (let i = 1; i < STR_N; i++) {
        const gap = gapStr(i);
        const delayed = hist[i - 1][Math.max(0, hist[i - 1].length - 1 - 10)] ?? STR_V;
        const mod = clamp(1 + 0.22 * (gap - STR_GAP_EQ) / STR_GAP_EQ, 0.7, 1.08);
        const jamK = clamp(1 - delayed / 2.2, 0, 1);
        const center = STR_GAP_EQ * (1 - jamK) + 0.9 * jamK;
        const followCap = delayed + Math.max(0, gap - 0.9) * 1.6;
        let desired = Math.min(STR_V * mod, followCap);
        if (gap < center) {
          desired = Math.min(desired, delayed + clamp((gap - center) * 0.55, -1.6, 0));
        }
        const dv = clamp(desired - sv[i], -DECEL * dt, ACCEL * dt);
        newV[i] = Math.max(0, sv[i] + dv);
        const decel = -dv / dt;
        let raw = clamp(decel / 2.6, 0, 1);
        if (newV[i] < 0.6 && gap < 2.6) raw = Math.max(raw, 0.8);
        sb[i] += (raw - sb[i]) * 0.3;
      }
      sb[0] += (clamp(-(newV[0] - sv[0]) / dt / 2.6, 0, 1) - sb[0]) * 0.3;
      for (let i = 0; i < STR_N; i++) { sv[i] = newV[i]; sx[i] += sv[i] * dt; }
      for (let i = 1; i < STR_N; i++) {
        if (gapStr(i) < 0.35) { sx[i] = sx[i - 1] - CAR_LEN - 0.35; sv[i] = Math.min(sv[i], sv[i - 1]); }
      }
    }
    for (let i = 0; i < STR_N; i++) {
      strX[f * STR_N + i] = sx[i];
      strV[f * STR_N + i] = sv[i];
      strBrake[f * STR_N + i] = sb[i];
    }
  }

  return { ringTheta, ringV, ringBrake, waveAngle, waveDepth, strX, strV, strBrake };
};
