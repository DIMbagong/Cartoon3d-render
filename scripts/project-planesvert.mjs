// Analytic framing check for PlanesVert720 (720x1280): project every shot's
// key subjects through the vert ortho camera (story.ts CAMKEYS_VERT) and
// confirm they land inside frame with margin (|ndc| <= 0.93). Agent motion
// is replicated from world.ts flyAgent so positions are frame-exact.
// Run: npx tsx scripts/project-planesvert.mjs
import * as THREE from "three";
import { CAMKEYS_VERT, camFromKeys, smooth } from "../src/videos/planes/story.ts";

const LIM = 0.93, ASPECT = 9 / 16;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 50, 800);
const v = new THREE.Vector3();
const ISO = new THREE.Vector3(1, 1, 1).normalize();
let bad = 0, checked = 0;
const rows = [];

function setup(f) {
  const { t, hh } = camFromKeys(CAMKEYS_VERT, f);
  cam.left = -hh * ASPECT; cam.right = hh * ASPECT; cam.top = hh; cam.bottom = -hh;
  cam.position.set(t[0], t[1], t[2]).addScaledVector(ISO, 300);
  cam.up.set(0, 1, 0);
  cam.lookAt(t[0], t[1], t[2]);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return { t, hh };
}
function proj(shot, f, p, label, req = true) {
  setup(f);
  v.set(p[0], p[1], p[2]).project(cam);
  const out = Math.abs(v.x) > LIM || Math.abs(v.y) > LIM || v.z > 1;
  if (req) { checked++; if (out) bad++; }
  rows.push({ shot, f, label, req, x: v.x, y: v.y, out });
  return v;
}

// ---- traffic replication (world.ts flyAgent + agent table) ----
const wrap190 = (x) => { const m = (x + 95) % 190; return (m < 0 ? m + 190 : m) - 95; };
const AGENTS = [
  ["x", 1, 28, -30, 0.34, -60], ["x", -1, 28, 12, 0.30, 40], ["z", 1, 28, 34, 0.28, -20],
  ["x", 1, 22, -38, 0.36, 10], ["z", -1, 22, -48, 0.33, 70], ["x", -1, 16, -60, 0.31, -80],
  ["z", 1, 16, -14, 0.29, 30], ["x", 1, 16, -52, 0.35, 85],
];
const agentPos = ([axis, dir, level, lane, speed, phase], f) => {
  const u = wrap190(phase + dir * speed * f);
  const y = level + Math.sin(f * 0.045 + phase * 1.7) * 0.28;
  return axis === "x" ? [u, y, lane] : [lane, y, u];
};
const heroPos = (f) => {
  const lane = f < 551 ? -20 : f > 736 ? 8 : -20 + 28 * smooth((f - 551) / 185);
  const u = wrap190(-30 + 0.30 * f);
  return [u, 22 + Math.sin(f * 0.045 - 51) * 0.28, lane];
};
const trafficCount = (shot, f) => {
  let n = 0;
  for (const a of AGENTS) {
    setup(f);
    v.set(...agentPos(a, f)).project(cam);
    if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) n++;
  }
  rows.push({ shot, f, label: `traffic inside: ${n}/8`, req: false, x: 0, y: 0, out: false, info: true });
  return n;
};

const LEVELS_P = [[0, 16, 0], [0, 22, 0], [0, 28, 0]];
const TOWER_TOP = [-20, 12.6, 10], TOWER_BASE = [-20, 0, 10];

// S1 wide — level stack + tower inside
for (const f of [10, 100, 200]) {
  for (const p of LEVELS_P) proj(1, f, p, `level${p[1]}`);
  proj(1, f, TOWER_TOP, "towerTop");
  trafficCount(1, f);
}
// S2 pan — level stack
for (const f of [250, 330]) {
  for (const p of LEVELS_P) proj(2, f, p, `level${p[1]}`);
  trafficCount(2, f);
}
// S3 — hero + tower + permission-arc control point & bezier apex
for (const f of [551, 650, 736]) {
  const h = heroPos(f);
  proj(3, f, h, "hero");
  proj(3, f, TOWER_TOP, "towerTop");
  if (f < 736) {
    const p1 = [(TOWER_TOP[0] + h[0]) / 2, (TOWER_TOP[1] + h[1]) / 2 + 9, (TOWER_TOP[2] + h[2]) / 2];
    proj(3, f, p1, "arcCtrl");
    const apex = [0.25 * TOWER_TOP[0] + 0.5 * p1[0] + 0.25 * h[0], 0.25 * TOWER_TOP[1] + 0.5 * p1[1] + 0.25 * h[1], 0.25 * TOWER_TOP[2] + 0.5 * p1[2] + 0.25 * h[2]];
    proj(3, f, apex, "arcApex");
  }
}
// S4 — the slab layer is a 176x136 plane per level (it fills any framing);
// what must hold is the three bands stacked inside the frame vertically at
// the camera's own column, while the camera drifts toward the tower.
for (const f of [900, 1100]) {
  const { t } = camFromKeys(CAMKEYS_VERT, f);
  for (const y of [16, 22, 28]) proj(4, f, [t[0], y, t[2]], `band${y}`);
  trafficCount(4, f);
}
// S5 — tower close-up
for (const f of [1200, 1300]) {
  proj(5, f, TOWER_BASE, "towerBase");
  proj(5, f, TOWER_TOP, "towerTop");
  proj(5, f, [-8, 0, 15], "apronCentre");
  proj(5, f, [18, 1.15, 29], "parkedPlane", false);
}
// S6 — ADS-B: level stack required, traffic density is information
for (const f of [1450, 1510, 1580]) {
  for (const p of LEVELS_P) proj(6, f, p, `level${p[1]}`);
  trafficCount(6, f);
}
// S7 — separation pair: centres required while they cross the stage; all 8
// corners of each 28x6x28 box required at the closest-approach moment
// (f1755, the only window where both full boxes fit a portrait frame —
// entering/exiting corners are information only, as in the landscape cut).
for (const f of [1700, 1740, 1755, 1770, 1800]) {
  const p = (f - 1615) / 278;
  const A = [-58 + 116 * p, 22, -6], B = [6, 28.5, -58 + 116 * p];
  proj(7, f, A, "sepA");
  proj(7, f, B, "sepB");
  for (const [c, name] of [[A, "boxA"], [B, "boxB"]]) {
    for (const dx of [-14, 14]) for (const dy of [-3, 3]) for (const dz of [-14, 14]) {
      proj(7, f, [c[0] + dx, c[1] + dy, c[2] + dz], `${name}(${dx},${dy},${dz})`, f === 1755);
    }
  }
}
// S8 — TCAS pair: approach (2080), convergence at L11 (2115), divergence
for (const f of [2080, 2115, 2180, 2245]) {
  const q = (f - 1893) / 429, div = smooth((f - 2115) / 130);
  proj(8, f, [-64 + 128 * q, 22 + 6 * div, -3], "tcasA");
  proj(8, f, [3, 22 - 6 * div, 64 - 128 * q], "tcasB");
}
// S9 — grey pair: A flies in late (required at 2540), B stays opposite (info)
{
  const gA = (f) => [wrap190(-40 + 0.22 * f), 22, -10];
  const gB = (f) => [14, 22, wrap190(20 + 0.20 * f)];
  proj(9, 2400, gA(2400), "greyA", false);
  proj(9, 2540, gA(2540), "greyA");
  proj(9, 2540, gB(2540), "greyB", false);
}
// S10 — prop plane on its lane + tower + parked plane
for (const f of [2600, 2800, 3000]) {
  const u = wrap190(-50 + 0.16 * f);
  proj(10, f, [u, 6 + Math.sin(f * 0.09) * 0.5, 25], "prop", f < 3000);
  proj(10, f, TOWER_TOP, "towerTop");
  proj(10, f, [18, 1.15, 29], "parkedPlane", false);
}

for (const r of rows) {
  if (r.info) console.log(`INFO S${r.shot} f${r.f} ${r.label}`);
  else if (r.out) console.log(`${r.req ? "OUT" : "info-out"} S${r.shot} f${r.f} ${r.label} ndc(${r.x.toFixed(2)}, ${r.y.toFixed(2)})`);
}
console.log(`\nchecked ${checked} required points, ${bad} outside |ndc|<=${LIM}`);
console.log(bad === 0 ? "FRAMING PASS" : "FRAMING FAIL");
