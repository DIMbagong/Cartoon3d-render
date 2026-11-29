// Analytic checks for the phantom-jam sim (run: npx tsx scripts/project-jam.mjs).
// Verifies the traffic model itself, before any render:
//  1. ring cars never interpenetrate (min bumper gap over ALL frames)
//  2. the wave centre moves backward monotonically during S7
//  3. the hero's gap in S10 is >= 2x the typical gap
//  4. S3 settles to clean even flow; S6 straight rear cars actually stop
import { simulateJam, RING_N, RING_R, CAR_LEN, HERO, STR_N, V_FREE } from "../src/videos/jam/sim.ts";

const sim = simulateJam();
const TAU = Math.PI * 2;
const ringGap = (f, i) => {
  const a = sim.ringTheta[f * RING_N + i];
  const b = sim.ringTheta[f * RING_N + ((i + 1) % RING_N)];
  let d = (b - a) % TAU; if (d < 0) d += TAU;
  return d * RING_R - CAR_LEN;
};

// 1. global min ring gap + spot frames
let minGap = 1e9, minAt = -1;
for (let f = 0; f < 3213; f++) for (let i = 0; i < RING_N; i++) {
  const g = ringGap(f, i);
  if (g < minGap) { minGap = g; minAt = f; }
}
console.log(`ring min bumper gap (all frames): ${minGap.toFixed(3)} @f${minAt}  ${minGap >= 0.3 ? "OK" : "FAIL"}`);
for (const f of [100, 500, 1000, 1300, 1550, 2350, 2600]) {
  let m = 1e9;
  for (let i = 0; i < RING_N; i++) m = Math.min(m, ringGap(f, i));
  console.log(`  f${f}: min gap ${m.toFixed(2)}`);
}
// straight min gap
let minS = 1e9;
for (let f = 0; f < 3213; f++) for (let i = 1; i < STR_N; i++) {
  const g = sim.strX[f * STR_N + (i - 1)] - sim.strX[f * STR_N + i] - CAR_LEN;
  if (g < minS) minS = g;
}
console.log(`straight min bumper gap (all frames): ${minS.toFixed(3)}  ${minS >= 0.3 ? "OK" : "FAIL"}`);

// 2. wave monotonic backward during S7 (1398..1671)
let mono = true, worst = -1e9;
for (let f = 1398; f < 1671; f++) {
  const d = sim.waveAngle[f + 1] - sim.waveAngle[f];
  if (d > worst) worst = d;
  if (d > 1e-9) mono = false;
}
const travelled = sim.waveAngle[1398] - sim.waveAngle[1671];
console.log(`S7 wave: monotonic backward = ${mono} (worst step ${worst.toExponential(1)}), travelled ${travelled.toFixed(2)} rad in 273 f (expect ≈1.38)`);

// 3. hero gap vs typical gap in S10
for (const f of [2250, 2350, 2450]) {
  const gaps = [];
  for (let i = 0; i < RING_N; i++) gaps.push(ringGap(f, i));
  const others = gaps.filter((_, i) => i !== HERO).sort((a, b) => a - b);
  const med = others[Math.floor(others.length / 2)];
  console.log(`f${f}: hero gap ${gaps[HERO].toFixed(2)} vs median ${med.toFixed(2)} → ratio ${(gaps[HERO] / med).toFixed(2)}x ${gaps[HERO] >= 2 * med ? "OK" : "FAIL"}`);
}

// 4a. S3 clean flow: speed spread + gap spread at f600
{
  const f = 600;
  const vs = [], gs = [];
  for (let i = 0; i < RING_N; i++) { vs.push(sim.ringV[f * RING_N + i]); gs.push(ringGap(f, i)); }
  const vMin = Math.min(...vs), vMax = Math.max(...vs), gMin = Math.min(...gs), gMax = Math.max(...gs);
  console.log(`S3 f600: speeds ${vMin.toFixed(2)}..${vMax.toFixed(2)} (free ${V_FREE}), gaps ${gMin.toFixed(2)}..${gMax.toFixed(2)}`);
}
// 4b. S6 straight: rear cars stopped near the dip bottom (f≈1330)
{
  const f = 1330;
  const vs = [];
  for (let i = 0; i < STR_N; i++) vs.push(sim.strV[f * STR_N + i]);
  console.log(`S6 f1330 straight speeds: ${vs.map((v) => v.toFixed(2)).join(", ")}`);
}
// S5 cascade snapshot: brake values mid-cascade (f≈1080)
{
  const f = 1080;
  const bs = [];
  for (let i = 0; i < STR_N; i++) bs.push(sim.strBrake[f * STR_N + i]);
  console.log(`S5 f1080 straight brakes: ${bs.map((v) => v.toFixed(2)).join(", ")}`);
}
// S2 ring: is there a stopped cluster at the wave? min speed at f300
{
  const f = 300;
  let stopped = 0;
  for (let i = 0; i < RING_N; i++) if (sim.ringV[f * RING_N + i] < 0.8) stopped++;
  console.log(`S2 f300: ring cars slower than 0.8 u/s: ${stopped}/22, wave depth ${sim.waveDepth[f].toFixed(2)}`);
}
