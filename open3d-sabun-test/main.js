// Renderer, camera and frame loop for the Uang & Hidup #1 scene.
// Built on KIT v5 (locked Clay Diorama style): setupRenderer + setupLighting
// from ./kit.js. Direct rendering, no post stack.
//   ?light=day|night|warm   ?record=1   ?toff=<seconds> (read by scene.js)
//   ?shadow=1024|2048 (key shadow map size)   ?aa=1 (antialias; hero chunks)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupRenderer, setupLighting } from './kit.js';
import { buildScene } from './scene.js';

const params = new URLSearchParams(location.search);
const RECORD = params.has('record');
const LIGHT = params.get('light') || 'day';
const SHADOW = parseInt(params.get('shadow') || '2048', 10);
const AA = params.get('aa') === '1';

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: AA, powerPreference: 'high-performance', preserveDrawingBuffer: RECORD, stencil: false });
setupRenderer(renderer);
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 1.7, 7.5);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.1, 0);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.maxPolarAngle = 1.52; controls.minDistance = 2; controls.maxDistance = 120;

const lights = setupLighting(scene, LIGHT, { renderer, shadowBounds: 7.5 });
if (SHADOW !== 2048) {
  lights.key.shadow.mapSize.set(SHADOW, SHADOW);
  lights.key.shadow.map?.dispose();
  lights.key.shadow.map = null;
}
// The kit rig is authored around the origin; sets live at x = 0/120/240/360,
// so the rig follows the scene's published focus point (window.__focusX/Z).
const keyOff = lights.key.position.clone().sub(lights.key.target.position);
const rimOff = lights.rim.position.clone().sub(lights.rim.target.position);
function followLights() {
  const fx = window.__focusX ?? 0, fz = window.__focusZ ?? 0;
  lights.key.target.position.set(fx, 0.8, fz - 0.4);
  lights.key.position.copy(lights.key.target.position).add(keyOff);
  lights.key.target.updateMatrixWorld();
  lights.rim.target.position.set(fx, 1.0, fz);
  lights.rim.position.copy(lights.rim.target.position).add(rimOff);
  lights.rim.target.updateMatrixWorld();
}

window.__app = { scene, camera, controls, renderer, lights };
const world = buildScene();
scene.add(world.group);

function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', resize);

if (RECORD) {
  controls.enabled = false;
  for (const el of document.querySelectorAll('.bar, .title, #loader')) el.style.display = 'none';
  window.__recordFrame = (t) => { if (world.recordFrame) world.recordFrame(t); };
}
let frames = 0;
function frame() {
  const now = performance.now() / 1000;
  if (controls.enabled) controls.update();
  if (!RECORD) world.update(now);
  followLights();
  renderer.render(scene, camera);
  if (window.__fxDraw) window.__fxDraw(camera, renderer);
  frames++;
  if (!window.__ready && frames >= 3 && window.__heroReady && (window.__fxReady || frames > 900)) { document.getElementById('loader').classList.add('done'); window.__ready = true; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
