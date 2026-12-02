// Analytic framing check for the ZeroIso720 isometric test:
// project HEAD + FEET of the scholar at the start / middle / end
// camera states through the REAL iso camera math (iso.ts), plus
// the whole-room corners at the wide opening. |ndc| <= 0.93 gate
// for the scholar; room corners must be inside the frame (|ndc|
// <= 1.0) at content frame 0.
// Run: npx tsx scripts/project-zeroiso.mjs
import * as THREE from "three";
import { ISO_LAST, SCHOLAR_H, SCHOLAR_POS, applyIsoCamera, isoCamAt } from "../src/videos/zero/iso.ts";

const LIM = 0.93;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
const v = new THREE.Vector3();
let bad = 0, checked = 0, worst = 0;

function proj(cf, p, label, kind, lim) {
  applyIsoCamera(cam, cf);
  v.set(p[0], p[1], p[2]).project(cam);
  checked++;
  const m = Math.max(Math.abs(v.x), Math.abs(v.y));
  if (m > worst) worst = m;
  const out = Math.abs(v.x) > lim || Math.abs(v.y) > lim || v.z > 1;
  if (out) bad++;
  console.log(`cf${String(cf).padStart(3)} ${label.padEnd(22)} ${kind.padEnd(6)} ndc(${v.x.toFixed(2)}, ${v.y.toFixed(2)}) ${out ? "OUT" : "in"}`);
}

for (const cf of [0, Math.floor(ISO_LAST / 2), ISO_LAST]) {
  const c = isoCamAt(cf);
  console.log(`-- cf${cf}: az ${c.az.toFixed(1)}° el ${c.el.toFixed(2)}° frustumH ${c.frustumH.toFixed(2)}`);
  proj(cf, [SCHOLAR_POS[0], SCHOLAR_POS[1] + SCHOLAR_H, SCHOLAR_POS[2]], "Brahmagupta", "head", LIM);
  proj(cf, [SCHOLAR_POS[0], SCHOLAR_POS[1], SCHOLAR_POS[2]], "Brahmagupta", "feet", LIM);
}

// the whole room in frame at the wide opening: floor corners +
// the tops of the two standing walls (room 3.5 x 2.9, h 2.6)
const roomPts = [
  [-1.75, 0, -1.45], [1.75, 0, -1.45], [-1.75, 0, 1.45], [1.75, 0, 1.45],
  [-1.75, 2.6, -1.45], [1.75, 2.6, -1.45], [-1.75, 2.6, 1.45],
];
console.log("-- cf0: room corners (gate |ndc| <= 1.0)");
for (const p of roomPts) proj(0, p, "room", "corner", 1.0);

console.log(`\nchecked ${checked} points, ${bad} outside their gate, worst |ndc| = ${worst.toFixed(3)}`);
console.log(bad === 0 ? "FRAMING PASS" : "FRAMING FAIL");
