// Analytic framing check for BrainIso720 (720x1280): project HEAD + FEET
// of every staged char3d actor through each shot's iso ortho camera
// (start, mid, end). All points must sit inside |ndc| <= 0.93.
// Run: npx tsx scripts/project-brain.mjs
import * as THREE from "three";
import { SHOTS, camAt, groundY, CHAR_H } from "../src/videos/brain/story.ts";

const LIM = 0.93, ASPECT = 9 / 16;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
const v = new THREE.Vector3();
const ISO = new THREE.Vector3(1, 1, 1).normalize();
let bad = 0, checked = 0;

function setup(f) {
  const { t, hh } = camAt(f);
  cam.left = -hh * ASPECT; cam.right = hh * ASPECT; cam.top = hh; cam.bottom = -hh;
  cam.position.set(t[0], t[1], t[2]).addScaledVector(ISO, 120);
  cam.up.set(0, 1, 0);
  cam.lookAt(t[0], t[1], t[2]);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function proj(shot, f, p, label) {
  setup(f);
  v.set(p[0], p[1], p[2]).project(cam);
  checked++;
  const out = Math.abs(v.x) > LIM || Math.abs(v.y) > LIM;
  if (out) { bad++; console.log(`OUT s${shot + 1} f${f} ${label} ndc=(${v.x.toFixed(2)}, ${v.y.toFixed(2)})`); }
}
SHOTS.forEach((s, si) => {
  const frames = [s.from, Math.floor((s.from + s.to) / 2), s.to];
  for (const f of frames) {
    for (const a of s.cast) {
      const y = groundY(a.z), sc = a.scale ?? 1;
      proj(si, f, [a.x, y, a.z], `${a.preset} feet`);
      proj(si, f, [a.x, y + CHAR_H * sc, a.z], `${a.preset} head`);
    }
  }
});
console.log(`checked=${checked} out=${bad}`);
process.exit(bad ? 1 : 0);
