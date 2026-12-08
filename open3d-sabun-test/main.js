// Renderer, camera, environment and the frame loop for the Lift What-If scene.
// Fork of the Pisa main.js (threejs-scene starter lineage): direct rendering, no
// post stack, so SwiftShader frames stay cheap to record.
//   ?light=morning|golden|night   ?record=1   ?toff=<seconds>
//   ?shadow=1024|2048 (shadow map size; 1024 default, 2048 hero chunks)
//   ?aa=1 (antialias on; hero chunks only)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createEnvironment, U } from './env.js';
import { buildScene } from './scene.js';

const params = new URLSearchParams(location.search);
const RECORD = params.has('record');
const AA = params.get('aa') === '1';
const SHADOW = parseInt(params.get('shadow') || '1024', 10);

export const VANTAGE = {
  front:  { pos: [30, 4, 38], tgt: [0, 20, 0] },
  corner: { pos: [38, 14, 30], tgt: [0, 22, 0] },
  low:    { pos: [12, 2, 27], tgt: [2, 19, 0] },
  aerial: { pos: [60, 60, 60], tgt: [0, 10, 0] },
};

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: AA, powerPreference: 'high-performance', preserveDrawingBuffer: RECORD, stencil: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.3, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.maxPolarAngle = 1.52; controls.minDistance = 3; controls.maxDistance = 400;

function fitFov(aspect, base = 38, baseAspect = 16 / 9) {
  // INTEGRATION FIX (Neon test): the scene's camera table and in-scene card
  // billboard math are authored for a fixed vertical FOV of 42 degrees
  // (scene.js DEFAULT_FOV). The stock fitFov would yield 75 degrees at the
  // 720x1280 aspect and misplace/shrink the billboards, so pin FOV to 42.
  return 42;
}
camera.fov = fitFov(camera.aspect); camera.updateProjectionMatrix();
const startView = VANTAGE[params.get('view')] || VANTAGE.front;
camera.position.set(...startView.pos); controls.target.set(...startView.tgt); controls.update();

const env = createEnvironment(renderer, scene, { preset: params.get('light') || 'morning', scale: 90 });
env.sun.shadow.mapSize.set(SHADOW, SHADOW); env.sun.shadow.map?.dispose(); env.sun.shadow.map = null;
const world = buildScene();
scene.add(world.group);

function resize() {
  camera.aspect = innerWidth / innerHeight; camera.fov = fitFov(camera.aspect); camera.updateProjectionMatrix();
  renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', resize);

const buttons = [...document.querySelectorAll('[data-light]')];
const pressLight = (name) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.light === name)));
buttons.forEach((b) => b.addEventListener('click', () => { env.set(b.dataset.light); pressLight(b.dataset.light); }));
pressLight(env.current);

if (RECORD) {
  controls.enabled = false;
  for (const el of document.querySelectorAll('.bar, .title, #loader')) el.style.display = 'none';
  window.__recordFrame = (t) => { if (world.recordFrame) world.recordFrame(t); };
}
window.__app = { scene, camera, controls, renderer, env, VANTAGE, U };

let frames = 0;
function frame() {
  const now = performance.now() / 1000;
  U.uTime.value = now;
  if (controls.enabled) controls.update();
  env.update(camera, controls.target);
  if (!RECORD) world.update(now);
  renderer.render(scene, camera);
  if (++frames === 3) { document.getElementById('loader').classList.add('done'); window.__ready = true; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
