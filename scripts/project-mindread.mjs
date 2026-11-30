// Analytic framing check for the mindread short (the blackout lesson: project
// HEAD + FEET of EVERY actor in EVERY shot, plus the thought-bubble corners).
// Run: npx tsx scripts/project-mindread.mjs
import * as THREE from "three";
import {
  SHOTS, POS, QUOTE_BUBBLES, DOTS_BUBBLES, BUBBLE_H_RATIO, camAt, S1_CUT, smooth, easeOutBack,
} from "../src/videos/mindread/story.ts";

const W = 720, H = 1280, LIM = 0.93;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 1500);
const v = new THREE.Vector3();
let bad = 0, checked = 0;
const rows = [];
function proj(shotId, f, p, label, kind) {
  const c = camAt(shotId, f);
  cam.position.set(...c.pos); cam.fov = c.fov; cam.aspect = W / H; cam.updateProjectionMatrix();
  cam.lookAt(...c.look); cam.rotateZ(c.roll); cam.updateMatrixWorld();
  v.set(p[0], p[1], p[2]).project(cam);
  checked++;
  const out = Math.abs(v.x) > LIM || Math.abs(v.y) > LIM || v.z > 1;
  if (out) bad++;
  rows.push({ shotId, f, label, kind, x: v.x, y: v.y, out });
  return v;
}
const bubbleScaleAt = (f, b, flicker) => {
  if (f < b.f0 || f > b.f1) return 0;
  let s = easeOutBack((f - b.f0) / 7);
  const o = (b.f1 - f) / 8;
  if (o < 1) s *= Math.max(0, o);
  if (flicker !== undefined) s *= 1; // worst case: gate fully open
  if (b.shot === 12) s *= 1 - smooth((f - 3150) / 55);
  return s;
};

const leadFraction = {};
for (const s of SHOTS) {
  const frames = new Set([s.a + 5, Math.floor((s.a + s.b) / 2), s.b - 5]);
  if (s.id === 1) { frames.add(60); frames.add(200); }
  if (s.id === 2) frames.add(461);
  if (s.id === 3) frames.add(866);
  if (s.id === 4) { frames.add(1000); frames.add(1119); frames.add(1200); }
  if (s.id === 6) frames.add(1600);
  if (s.id === 7) frames.add(1973);
  if (s.id === 12) frames.add(3100);
  for (const f of frames) {
    if (f < s.a || f >= s.b) continue;
    for (const [name, spot] of Object.entries(POS[s.id])) {
      if (spot.f0 !== undefined && f < spot.f0) continue;
      if (spot.f1 !== undefined && f > spot.f1) continue;
      let z = spot.z;
      if (s.id === 4 && name.startsWith("kurir")) {
        if (name === "kurirEnd") continue; // covered by the interpolated check below
        z = spot.z + (f > 1107 ? 0.7 * smooth((f - 1107) / 70) : 0);
      }
      const headY = proj(s.id, f, [spot.x, spot.y + spot.headH, z], name, "head").y;
      const feetY = proj(s.id, f, [spot.x, spot.y, z], name, "feet").y;
      if (name === "mascot" || name === "mascotBed") {
        const frac = Math.abs(headY - feetY) / 2;
        leadFraction[s.id] = Math.max(leadFraction[s.id] ?? 0, frac);
      }
    }
    for (const b of [...QUOTE_BUBBLES, ...DOTS_BUBBLES]) {
      if (b.shot !== s.id) continue;
      const sc = bubbleScaleAt(f, b, b.flicker);
      if (sc < 0.05) continue;
      const w = b.w * Math.min(sc, 1.12), h = w * BUBBLE_H_RATIO;
      proj(s.id, f, [b.x - w / 2, b.y + h / 2, b.z], `bubble"${b.text.slice(0, 12)}"`, "bubTL");
      proj(s.id, f, [b.x + w / 2, b.y + h / 2, b.z], `bubble"${b.text.slice(0, 12)}"`, "bubTR");
      proj(s.id, f, [b.x - w / 2, b.y - h / 2, b.z], `bubble"${b.text.slice(0, 12)}"`, "bubBL");
      proj(s.id, f, [b.x + w / 2, b.y - h / 2, b.z], `bubble"${b.text.slice(0, 12)}"`, "bubBR");
    }
  }
}
for (const r of rows) {
  if (r.out) console.log(`OUT S${r.shotId} f${r.f} ${r.label} ${r.kind} ndc(${r.x.toFixed(2)}, ${r.y.toFixed(2)})`);
}
console.log(`\nchecked ${checked} points, ${bad} outside |ndc|<=${LIM}`);
console.log("lead (mascot) max frame-height fraction per shot:");
for (const s of SHOTS) console.log(`  S${s.id}: ${((leadFraction[s.id] ?? 0) * 100).toFixed(0)}%`);
console.log(bad === 0 ? "FRAMING PASS" : "FRAMING FAIL");
