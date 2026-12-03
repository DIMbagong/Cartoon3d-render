// Analytic framing check for Foto720: project HEAD + FEET of
// every staged actor (story.ts ACTORS — the staging source of
// truth) through the REAL camera math (story.ts camAt) at each
// shot's start / mid / end. Gate: |ndc| <= 0.93.
// S2 carries two angles (hard cut at f320): both actors are
// gated on angle A; on angle B only the hero is in frame by
// design, so only he is gated there.
// Run: npx tsx scripts/project-foto.mjs
import * as THREE from "three";
import { ACTORS, LINE_FRAMES, S2_CUT, TOTAL, camAt } from "../src/videos/foto/story.ts";

const LIM = 0.93;
const cam = new THREE.PerspectiveCamera(38, 720 / 1280, 0.1, 220);
const v = new THREE.Vector3();
let bad = 0, checked = 0, worst = 0;

function proj(f, p, label, kind) {
  const { pos, target } = camAt(f);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(target[0], target[1], target[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(); // lookAt alone leaves matrixWorldInverse stale
  v.set(p[0], p[1], p[2]).project(cam);
  checked++;
  const m = Math.max(Math.abs(v.x), Math.abs(v.y));
  if (m > worst) worst = m;
  const out = Math.abs(v.x) > LIM || Math.abs(v.y) > LIM || v.z > 1;
  if (out) bad++;
  console.log(`f${String(f).padStart(4)} ${label.padEnd(28)} ${kind.padEnd(5)} ndc(${v.x.toFixed(2)}, ${v.y.toFixed(2)}) ${out ? "OUT" : "in"}`);
}

const shotRange = (id) => ({
  from: LINE_FRAMES[id - 1],
  to: id < 12 ? LINE_FRAMES[id] : TOTAL,
});

for (let id = 1; id <= 12; id++) {
  const actors = ACTORS[id] ?? [];
  if (!actors.length) continue;
  const { from, to } = shotRange(id);
  const frames = [from + 2, Math.floor((from + to) / 2), to - 2];
  for (const f of frames) {
    actors.forEach((a, ai) => {
      if (id === 2 && f >= S2_CUT && ai > 0) return; // angle B: hero only, by design
      proj(f, a.pos, `S${id} ${a.label}`, "feet");
      proj(f, [a.pos[0], a.pos[1] + a.h, a.pos[2]], `S${id} ${a.label}`, "head");
    });
  }
}

console.log(`\nchecked ${checked} points, ${bad} outside the gate, worst |ndc| = ${worst.toFixed(3)}`);
console.log(bad === 0 ? "FRAMING PASS" : "FRAMING FAIL");
process.exit(bad === 0 ? 0 : 1);
