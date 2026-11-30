// Analytic framing check for WheelIso720 (720x1280): project HEAD + FEET
// of every staged actor (positions mirrored from cast.ts specsAt, motion
// from story.ts helpers) plus each shot's key props through the iso ortho
// camera. Classes: STATIC/PROP must be inside |ndc| <= 0.93 at start, mid
// and end of their shot; MOVERs (walkers, crews, boatman) must be inside
// at mid-shot; GROUPs (porter files) need a minimum count inside at mid.
// Run: npx tsx scripts/project-wheel.mjs
import * as THREE from "three";
import {
  SHOTS, camAt, CITY_C, POTTER_AT, TOY_AT, CLOCK_AT, MILL_AT, PYR_BIG_AT, PYR_SMALL_AT,
  plazaPorterPos, sledgeCrewPos, sledgePos, boatPos, millWorkerPos, cityPorterPos, journeyPorterPos, blockPos,
} from "../src/videos/wheel/story.ts";

const LIM = 0.93, ASPECT = 9 / 16;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 50, 1600);
const v = new THREE.Vector3();
const ISO = new THREE.Vector3(1, 1, 1).normalize();
let bad = 0, checked = 0;
const rows = [];

function setup(f) {
  const { t, hh } = camAt(f);
  cam.left = -hh * ASPECT; cam.right = hh * ASPECT; cam.top = hh; cam.bottom = -hh;
  cam.position.set(t[0], t[1], t[2]).addScaledVector(ISO, 300);
  cam.up.set(0, 1, 0);
  cam.lookAt(t[0], t[1], t[2]);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function projRaw(f, p) {
  setup(f);
  v.set(p[0], p[1], p[2]).project(cam);
  return { x: v.x, y: v.y, out: Math.abs(v.x) > LIM || Math.abs(v.y) > LIM || v.z > 1 };
}
function proj(shot, f, p, label, req = true) {
  const r = projRaw(f, p);
  if (req) { checked++; if (r.out) bad++; }
  rows.push({ shot, f, label, x: +r.x.toFixed(2), y: +r.y.toFixed(2), out: r.out, req });
  return r;
}
function actor(shot, f, x, y, z, scale, label, req = true) {
  proj(shot, f, [x, y, z], `${label} feet`, req);
  proj(shot, f, [x, y + 2.11 * scale, z], `${label} head`, req);
}
const mid = (s) => Math.floor((s.a + s.b) / 2);

// ---- per-shot checks ----
for (const s of SHOTS) {
  const F = [s.a + 5, mid(s), s.b - 5];
  const M = mid(s);
  if (s.id === 1 || s.id === 10) {
    for (const f of F) {
      actor(s.id, f, CITY_C[0] - 6, 0, CITY_C[2] + 1, 1, "ped1");
      actor(s.id, f, CITY_C[0] + 3, 0, CITY_C[2] + 4, 0.78, "kid");
      proj(s.id, f, [CITY_C[0], 0, CITY_C[2]], "crossroads");
    }
    if (s.id === 1) {
      for (const f of F) actor(s.id, f, CITY_C[0] + 6, 0, CITY_C[2] - 1, 1, "ped2");
      const wx = CITY_C[0] - 10 + ((M % 300) / 300) * 16;
      actor(s.id, M, wx, 0, CITY_C[2] + 5.5, 1, "walker@mid");
    } else {
      let inside = 0;
      for (let i = 0; i < 6; i++) { const p = cityPorterPos(i, M); const r = projRaw(M, p); if (!r.out) inside++; }
      checked++; if (inside < 3) { bad++; rows.push({ shot: 10, f: M, label: `city porters in frame: ${inside}/6 (need >=3)`, x: 0, y: 0, out: true, req: true }); }
      else rows.push({ shot: 10, f: M, label: `city porters in frame: ${inside}/6`, x: 0, y: 0, out: false, req: false });
    }
  }
  if (s.id === 2 || s.id === 3 || s.id === 12 || s.id === 13) {
    for (const f of F) {
      proj(s.id, f, [POTTER_AT[0], 1.6, POTTER_AT[2]], "table/disc");
      if (s.id !== 12) actor(s.id, f, POTTER_AT[0], 0, POTTER_AT[2] + 1.7, 1, "potter", s.id !== 13);
      if (s.id === 2) actor(s.id, f, POTTER_AT[0] - 2.6, 0, POTTER_AT[2] - 1.6, 1, "helper");
      if (s.id === 12 || s.id === 13) actor(s.id, f, POTTER_AT[0] - 2.2, 0, POTTER_AT[2] + 1.8, 1, "potter");
      if (s.id === 13) actor(s.id, f, POTTER_AT[0] + 2.6, 0, POTTER_AT[2] + 2.2, 1, "mascot");
    }
  }
  if (s.id === 4) {
    for (const f of F) {
      actor(s.id, f, -28, 0, 33, 1, "overseer");
      actor(s.id, f, -18, 0, 36, 1, "overseer2");
      proj(s.id, f, [PYR_BIG_AT[0], 9.5, PYR_BIG_AT[2]], "big pyramid top");
    }
    let inside = 0;
    for (let i = 0; i < 5; i++) { const p = plazaPorterPos(i, M); if (!projRaw(M, p).out) inside++; }
    checked++; if (inside < 2) { bad++; rows.push({ shot: 4, f: M, label: `plaza porters in frame: ${inside}/5 (need >=2)`, x: 0, y: 0, out: true, req: true }); }
    else rows.push({ shot: 4, f: M, label: `plaza porters in frame: ${inside}/5`, x: 0, y: 0, out: false, req: false });
  }
  if (s.id === 5) {
    for (const f of F) {
      actor(s.id, f, TOY_AT[0] + 1.3, 0, TOY_AT[2] + 1.6, 0.78, "kid1");
      actor(s.id, f, TOY_AT[0] - 1.5, 0, TOY_AT[2] + 1.4, 0.8, "kid2");
      proj(s.id, f, [TOY_AT[0], 0.5, TOY_AT[2]], "toy");
    }
  }
  if (s.id === 6) {
    for (const f of F) {
      actor(s.id, f, 22, 0, -20, 1, "bank1");
      actor(s.id, f, 21.5, 0, -30, 1, "bank2");
    }
    const b = boatPos(2, M);
    actor(s.id, M, b.p[0], 0.52, b.p[2], 1, "boatman@mid");
    proj(s.id, M, [b.p[0], 0.8, b.p[2]], "loaded boat@mid");
    for (let i = 0; i < 2; i++) { const sp = sledgePos(i, M); proj(s.id, M, [24.5, 0.4, sp.z], `sledge${i}@mid`); }
  }
  if (s.id === 7) {
    for (const f of F) {
      actor(s.id, f, -5.5, 1.6, 58.7, 1, "crewL");
      actor(s.id, f, -2.5, 1.6, 58.7, 1, "crewR");
      actor(s.id, f, -6.5, 0, 62.5, 1, "ground1");
      actor(s.id, f, -1, 0, 63.5, 1, "ground2");
      actor(s.id, f, -4, 0, 64, 1, "ground3");
      actor(s.id, f, 1.5, 0, 60, 1, "overseer");
      proj(s.id, f, blockPos(f), "hauled block");
      proj(s.id, f, [PYR_SMALL_AT[0], 4.8, PYR_SMALL_AT[2]], "small pyramid top", false);
    }
  }
  if (s.id === 8) {
    for (const f of F) {
      actor(s.id, f, CLOCK_AT[0] - 2.5, 0, CLOCK_AT[2] + 2.5, 1, "watcher1");
      actor(s.id, f, CLOCK_AT[0] + 2.8, 0, CLOCK_AT[2] + 3, 1, "watcher2");
      actor(s.id, f, CLOCK_AT[0] - 1, 0, CLOCK_AT[2] - 3.5, 0.78, "kid");
      proj(s.id, f, [CLOCK_AT[0], 2.4, CLOCK_AT[2]], "water clock top");
    }
  }
  if (s.id === 9) {
    for (const f of F) {
      actor(s.id, f, 23.5, 0, -54, 1, "door");
      proj(s.id, f, [25.2, 2.0, MILL_AT[2]], "empty axle mount");
    }
    const w0 = millWorkerPos(0, M), w1 = millWorkerPos(1, M);
    actor(s.id, M, w0[0], w0[1], w0[2], 1, "worker0@mid");
    actor(s.id, M, w1[0], w1[1], w1[2], 1, "worker1@mid");
  }
  if (s.id === 11) {
    const p = journeyPorterPos(M);
    actor(s.id, M, p[0], p[1], p[2], 1, "journey@mid");
  }
}
for (const r of rows) {
  if (r.out && r.req) console.log(`OUT  S${r.shot} f${r.f} ${r.label} -> ndc (${r.x}, ${r.y})`);
}
console.log(`checked ${checked} required points, ${bad} outside |ndc|<=${LIM}`);
const worst = rows.filter((r) => r.req).sort((a, b) => Math.max(Math.abs(b.x), Math.abs(b.y)) - Math.max(Math.abs(a.x), Math.abs(a.y))).slice(0, 6);
for (const r of worst) console.log(`  near-edge: S${r.shot} f${r.f} ${r.label} (${r.x}, ${r.y})`);
process.exit(bad ? 1 : 0);
