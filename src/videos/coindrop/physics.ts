// CoinDrop — "Koin Jatuh 60 Meter": one continuous shot, real physics.
// Pure functions of time (seconds). Used by the composition; the audio
// builder (production-coindrop/make_audio.py) mirrors IMPACT_TIMES from
// the same solved chain — keep them in sync.
//
// Solved chain (g = 9.81, restitution e = 0.20, horizontal vz *= 0.45/bounce):
//   tip over parapet edge 0.72→1.20 s, release at (y 61.15, z 0.38),
//   vy0 -0.30, vz0 0.85 → fall 3.5017 s, impact speed 34.65 m/s
//   T1 4.7017 (z 3.356) → bounce 1 apex 2.45 m, flight 1.4129 s
//   T2 6.1146 (z 3.896) → bounce 2 apex 0.10 m, flight 0.2826 s, lands ON EDGE
//   T3 6.3868 (z 3.945) → edge spin 0.85 s → topple, face slap at 7.432 s
//   rest from ~7.75 s; total 8.5 s = 255 frames @30 fps.

export const FPS = 30;
export const TOTAL_FRAMES = 255;
export const G = 9.81;

export const REST_Y = 0.023; // coin centre lying flat (thickness 0.045)
export const EDGE_Y = 0.175; // coin centre standing on edge (radius 0.175)

export const T_TIP = 0.72; // tip starts
export const T_REL = 1.2; // release
export const T1 = 4.7017; // first impact
export const T2 = 6.1146; // second impact
export const T3 = 6.3868; // edge catch
export const T_SPIN_END = 7.2368; // topple starts
export const T_SLAP = 7.432; // face slap
export const T_TOPPLE_END = 7.4668;

const REL_Y = 61.15;
const REL_Z = 0.38;
const VY0 = -0.3;
const VZ0 = 0.85;
const TAU1 = 3.5017; // fall duration
const VB1 = 6.93; // rebound speed after impact 1
const FL1 = 1.4129; // bounce-1 flight
const VB2 = 1.386; // rebound speed after impact 2
const FL2 = 0.2826; // bounce-2 flight
const Z1 = 3.356;
const VZ1 = 0.3825;
const Z2 = 3.896;
const VZ2 = 0.172;
const Z3 = 3.945;
const REST_POS: [number, number, number] = [0.04, REST_Y, 4.005];

const THX_REL = 2.1817; // 125° — coin orientation at release
const THX_IMP1 = 39.295; // unwrapped tumble angle at impact 1
const THX_B1_END = 31.151; // at impact 2
const THX_EDGE = 33.161; // edge stance at T3 (mod 2π ≈ 99.9°)
const THX_FLAT = 31.416; // 5·2π — flat after topple
const THY_END = 20.094; // yaw when the spin dies (face upright to camera)

// Rigid-body ground contact: with the coin centre treated as a point, a
// tumbling disc's rim would sink up to R below the pavement near impacts.
// The centre may never go below the disc's vertical half-extent for its
// current orientation (normal's y-component ny = cos θx · cos θz).
const COIN_R = 0.175;
const COIN_T = 0.045;
function extentY(thx: number, thz: number): number {
  const ny = Math.cos(thx) * Math.cos(thz);
  return COIN_R * Math.sqrt(Math.max(0, 1 - ny * ny)) + (COIN_T / 2) * Math.abs(ny);
}

export const IMPACT_TIMES: { t: number; kind: string }[] = [
  { t: T1, kind: "clink1" },
  { t: T2, kind: "clink2" },
  { t: T3, kind: "edge" },
  { t: T_SLAP, kind: "slap" },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const sstep = (v: number) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export type CoinState = {
  pos: [number, number, number];
  euler: [number, number, number]; // order YXZ
};

// Parapet pivot point and the coin centre's rest offset from it.
const EDGE_PT: [number, number] = [61.0, 0.25]; // (y, z)
const OFF0: [number, number] = [0.023, -0.2]; // (dy, dz) flat on parapet

export function coinStateAt(tRaw: number): CoinState {
  const t = Math.min(Math.max(tRaw, 0), TOTAL_FRAMES / FPS);

  // ---------- INTRO: resting on the parapet ----------
  if (t < T_TIP) {
    const wob = 0.012 * Math.sin(t * 9.0) * (0.3 + 0.7 * (t / T_TIP));
    return {
      pos: [0, 61.0 + REST_Y, 0.05],
      euler: [wob, 0, 0.008 * Math.sin(t * 7.3)],
    };
  }

  // ---------- TIP: rotate about the parapet's outer top edge ----------
  if (t < T_REL) {
    const u = (t - T_TIP) / (T_REL - T_TIP);
    const th = THX_REL * Math.pow(u, 1.6); // accelerating tip
    const dy = OFF0[0] * Math.cos(th) - OFF0[1] * Math.sin(th);
    const dz = OFF0[0] * Math.sin(th) + OFF0[1] * Math.cos(th);
    return {
      pos: [0, EDGE_PT[0] + dy, EDGE_PT[1] + dz],
      euler: [th, 0, 0],
    };
  }

  // ---------- FREE FALL ----------
  if (t < T1) {
    const tau = t - T_REL;
    const y = REL_Y + VY0 * tau - (G / 2) * tau * tau;
    const z = REL_Z + VZ0 * tau;
    const thx = THX_REL + 10.5 * tau + 1.4 * (1 - Math.cos(2.0 * tau));
    const thy = 1.3 * tau;
    const thz = 0.3 * Math.sin(5.1 * tau) * Math.min(1, tau / 0.5);
    return { pos: [0, Math.max(y, extentY(thx, thz)), z], euler: [thx, thy, thz] };
  }

  // ---------- BOUNCE 1 (apex 2.45 m) ----------
  if (t < T2) {
    const s = t - T1;
    const y = REST_Y + VB1 * s - (G / 2) * s * s;
    const z = Z1 + VZ1 * s;
    const thx = THX_IMP1 - 5.2 * s + 0.9 * Math.sin(3.0 * s);
    const thy = 4.552 + 0.9 * s;
    const thz = 0.22 * Math.sin(4.2 * s + 1.0);
    return { pos: [0, Math.max(y, extentY(thx, thz)), z], euler: [thx, thy, thz] };
  }

  // ---------- BOUNCE 2 (small hop, rotates onto its edge) ----------
  if (t < T3) {
    const s = t - T2;
    const u = sstep(s / FL2);
    const y = REST_Y + VB2 * s - (G / 2) * s * s + (EDGE_Y - REST_Y) * u;
    const z = Z2 + VZ2 * s;
    const thx = lerp(THX_B1_END, THX_EDGE, u);
    const thy = 5.824 + 0.5 * u;
    const thz = lerp(0.22 * Math.sin(4.2 * FL1 + 1.0), 0.1, u);
    return { pos: [0, Math.max(y, extentY(thx, thz)), z], euler: [thx, thy, thz] };
  }

  // ---------- EDGE SPIN (spin decays, precession grows) ----------
  if (t < T_SPIN_END) {
    const s = t - T3;
    const dur = T_SPIN_END - T3;
    const spin = 19 * s - 3.3 * s * s; // ∫ ω, ω: 19 → 13.4 rad/s
    const tilt = 0.05 + 0.13 * (s / dur);
    const x = 0.04 * (s / dur);
    const z = Z3 + 0.06 * (s / dur);
    const thx = THX_EDGE + tilt * Math.cos(spin * 0.85) * 0.7;
    const thy = 6.324 + spin;
    const thz = tilt * Math.sin(spin * 0.85);
    return { pos: [x, EDGE_Y, z], euler: [thx, thy, thz] };
  }

  // ---------- TOPPLE: tips over backward, face slaps flat ----------
  if (t < T_TOPPLE_END) {
    const s = t - T_SPIN_END;
    const p = s / (T_TOPPLE_END - T_SPIN_END);
    const thx = THX_EDGE + (THX_FLAT - THX_EDGE) * p * p;
    // pivoting on the rim contact point: centre height IS the extent
    const y = extentY(thx, 0.02 * (1 - p));
    return {
      pos: [REST_POS[0], y, REST_POS[2]],
      euler: [thx, THY_END, 0.02 * (1 - p)],
    };
  }

  // ---------- REST (micro rock right after the slap) ----------
  const s = t - T_SLAP;
  const rock = s > 0 ? 0.045 * Math.sin(s * 38) * Math.exp(-s * 9) : 0;
  return {
    pos: REST_POS,
    euler: [THX_FLAT + rock, THY_END, 0],
  };
}

export function coinPosAt(t: number): [number, number, number] {
  return coinStateAt(t).pos;
}

// ---------------- Camera: one continuous path ----------------
// Position is a keyframed Hermite spline (C1 smooth). The look target is
// the coin itself until first impact, then its own keyframed spline over
// the landing area. No cuts, no jumps anywhere.

type Key = { t: number; v: [number, number, number] };

const CAM_KEYS: Key[] = [
  { t: 0.0, v: [3.1, 62.9, 4.4] },
  { t: 0.6, v: [2.55, 62.45, 3.45] },
  { t: 1.2, v: [2.0, 62.0, 2.6] },
  { t: 1.7, v: [1.97, 60.3, 2.9] },
  { t: 2.2, v: [1.95, 56.55, 3.35] },
  { t: 2.7, v: [1.92, 50.35, 3.8] },
  { t: 3.2, v: [1.9, 41.75, 4.25] },
  { t: 3.7, v: [1.9, 30.65, 4.7] },
  { t: 4.2, v: [2.0, 17.3, 5.3] },
  { t: 4.45, v: [2.2, 9.6, 6.1] },
  { t: 4.7, v: [2.45, 2.7, 7.05] },
  { t: 4.9, v: [2.47, 1.7, 7.1] },
  { t: 5.4, v: [2.45, 1.72, 7.05] },
  { t: 6.1, v: [2.35, 1.55, 6.85] },
  { t: 6.39, v: [2.25, 1.45, 6.65] },
  { t: 7.37, v: [1.95, 1.25, 6.25] },
  { t: 8.5, v: [1.7, 1.08, 5.9] },
];

const TGT_KEYS: Key[] = [
  { t: T1, v: [0, 0.1, 3.36] },
  { t: 4.85, v: [0, 0.35, 3.45] },
  { t: 5.4, v: [0, 1.25, 3.62] },
  { t: 6.1, v: [0, 0.3, 3.88] },
  { t: 6.39, v: [0, 0.22, 3.95] },
  { t: 7.37, v: [0.03, 0.08, 4.0] },
  { t: 8.5, v: [0.04, 0.05, 4.03] },
];

function sampleKeys(keys: Key[], t: number): [number, number, number] {
  if (t <= keys[0].t) return keys[0].v;
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1].v;
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
  const k0 = keys[Math.max(0, i - 1)];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[Math.min(keys.length - 1, i + 2)];
  const dt = k2.t - k1.t;
  const u = (t - k1.t) / dt;
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    // Catmull-Rom tangents from finite differences (time-scaled).
    const m1 = (k2.v[c] - k0.v[c]) / (k2.t - k0.t);
    const m2 = (k3.v[c] - k1.v[c]) / (k3.t - k1.t);
    const u2 = u * u;
    const u3 = u2 * u;
    out[c] =
      (2 * u3 - 3 * u2 + 1) * k1.v[c] +
      (u3 - 2 * u2 + u) * dt * m1 +
      (-2 * u3 + 3 * u2) * k2.v[c] +
      (u3 - u2) * dt * m2;
  }
  return out;
}

export function cameraStateAt(tRaw: number): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  const t = Math.min(Math.max(tRaw, 0), TOTAL_FRAMES / FPS);
  const pos = sampleKeys(CAM_KEYS, t);
  pos[1] = Math.max(0.9, pos[1]); // never dip under the pavement
  const target = t < T1 ? coinPosAt(t) : sampleKeys(TGT_KEYS, t);
  return { pos, target };
}
