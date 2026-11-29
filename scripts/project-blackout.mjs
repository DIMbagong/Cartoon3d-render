import * as THREE from "three";
import { camAt } from "../src/videos/blackout/story.ts";
const W = 720, H = 1280;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 1500);
const v = new THREE.Vector3();
function proj(shotId, f, p, label) {
  const c = camAt(shotId, f);
  cam.position.set(...c.pos); cam.fov = c.fov; cam.aspect = W / H; cam.updateProjectionMatrix();
  cam.lookAt(...c.look); cam.updateMatrixWorld();
  v.set(p[0], p[1], p[2]).project(cam);
  const inside = Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1 ? "IN " : "OUT";
  console.log(`S${shotId} f${f} ${label.padEnd(14)} ndc(${v.x.toFixed(2)}, ${v.y.toFixed(2)}) ${inside}`);
}
proj(4, 830, [1.2, 1.1, -5.5], "sit R");
proj(5, 1200, [-3.3, 1.3, -5.6], "mascot");
proj(11, 2800, [1.15, 1.3, -6.2], "petugas");
