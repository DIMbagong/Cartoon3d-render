// Seri Waktu #2 REMAKE GERAK VARIATIF — dunia interior malam / ruang kontrol tubuh.
// Anti-template: nol alarm/warung/zebra/setir/kalender/atap/sakura/gerbang.
// Timing + audio + subtitle lama persis (47,20 dtk).
import * as K from './kit.js';
window.__record = new URLSearchParams(location.search).has('record');
const style = document.createElement('style'); style.textContent = K.ANIME_CSS; document.head.appendChild(style);
const stage = K.createStage(document.getElementById('gl'));
const sets = K.buildSets(stage.scene);
const hero = K.loadTechnician(stage.scene, './technician.glb');
const lines = K.makeSpeedLines(); lines.scale.setScalar(.55); lines.position.set(-.3,-.55,.4); stage.scene.add(lines);
const P = {};
const put = (key, obj, x, y, z, s = 1) => { obj.position.set(x, y, z);
  obj.scale.setScalar(s); obj.visible = false; stage.scene.add(obj); P[key] = obj; return obj; };
put('cable', K.makeSignalCable(), .2, 1.86, -1.0, .58);
put('eye', K.makeEye(), .28, 2.26, -1.3, .46);
put('signal', K.makeSignalX(), .34, 2.24, -1.3, .4);
put('brain', K.makeBrain(), .27, 2.12, -1.2, .46);
put('gauge', K.makeGauge(), .27, 1.98, -1.35, .48);
put('phone', K.makePhone(), .36, 1.82, -1.1, .56);
put('exclaim', K.makeExclaim(), .62, 2.55, -.8, .6);
put('heart', K.makeHeart(), .58, 1.22, -.95, .44);
put('dizzy', K.makeDizzyStars(), -.34, 2.24, .55, .48);
put('book', K.makeBook('#7A4FD0'), .16, 1.72, -1.05, .56);
put('chart', K.makeChart(), .3, 2.02, -1.3, .56);
put('question', K.makeQuestionMarks(), .28, 2.1, -.9, .44);
put('zzz', K.makeZzz(), -.15, 1.95, .3, .72);
put('bolt', K.makeLightning(), .64, 2.48, -.95, .48);
put('burst', K.makeImpactBurst('#FFE600'), -.25, 1.15, -1.6, 1.5);
// Overlay tint malam: set kit terang ditint indigo/teal/merah agar dunia
// interior malam terbaca (backdrop di belakang z=-2.95, hero/properti di depan).
const tint = K.box(stage.scene, 11, 6.5, .02, 0, 2.4, -2.95, '#1b1748');
tint.material = K.basic('#1b1748'); tint.material.transparent = true;
tint.material.opacity = .52; tint.material.depthWrite = false;
tint.castShadow = tint.receiveShadow = false;
const TINTS = { deepNight: ['#141038', .62], night: ['#1b1748', .58],
  dream: ['#2a1a5e', .55], danger: ['#5e1020', .52] };
const bigEl = document.getElementById('big');
// [start,set,pose,shot,heroX,faceY,big,shadow,props,mood]
const BEATS = [
 [0,'clinic','smash','cu',-.12,.18,'STOP! SKIP\nVIDEO INI!','#FF2E63','cable,eye,bolt','deepNight'],
 [2.2,'workshop','surprised','cu',-.48,.12,'MELEK TERUS\nTANPA NGANTUK!','#00B4D8','signal,cable','night'],
 [4.3,'clinic','shake','ecu',-.34,.15,'SINYAL NGANTUK\nHILANG!','#FF2E63','brain,signal','deepNight'],
 [6.5,'library','walk','medium',-.15,.55,'KEBUTUHAN TIDUR\nTETAP SAMA!','#00B4D8','gauge','dream'],
 [9.63,'livingRoom','sit','medium',-.5,.18,'MALAM PERTAMA\nSANTAI AJA','#7A4FD0','phone','night'],
 [11.8,'livingRoom','tired','cu',-.15,.1,'SAMPAI MATAHARI\nTERBIT LAGI','#FFB703','eye','night'],
 [13.91,'office','wobble','medium',-.15,.35,'MELEK\n17 JAM','#FF7A00','gauge','deepNight'],
 [15.9,'office','crouch','ecu',-.34,.15,'REFLEKS\nANJLOK!','#FF2E63','gauge,heart','danger'],
 [17.8,'clinic','fall','wide',-1.0,.2,'MELEK 24 JAM!\nREFLEKS RUNTUH','#14102a','gauge,lines,burst','danger'],
 [19.8,'station','nod','cu',-.5,.08,'SETARA DILARANG\nMENYETIR!','#FF2E63','eye,dizzy','deepNight'],
 [21.83,'classroom','carry','medium',-.15,.2,'1964\nRANDY GARDNER','#7A4FD0','book,brain','dream'],
 [24.6,'classroom','lift','medium',-.5,.12,'264 JAM\n11 HARI!','#FF2E63','chart','dream'],
 [27.35,'library','think','ecu',-.34,.2,'HITUNG MUNDUR\nLUPA...','#00B4D8','brain,question','dream'],
 [29.4,'library','kneel','cu',-.5,.15,'BERHENTI\nDI 65','#FFB703','brain,dizzy','night'],
 [31.1,'bedroomNight','lie','wide',-1.1,.15,'TIDUR 14 JAM\n46 MENIT','#3D5AFE','zzz','deepNight'],
 [34.71,'workshop','push','cu',-.3,.18,'KANTUK = SINYAL\nTUBUH','#00E676','cable','night'],
 [37.2,'clinic','stretch','cu',-.5,.08,'DEWASA TETAP\n7-9 JAM','#00E676','gauge','dream'],
 [40,'station','point','cu',-.25,.05,'KAMU TIDUR\nJAM BERAPA?','#00B4D8','question','deepNight'],
 [43.3,'workshop','run','medium',-.15,.55,'SEHARI JADI\n48 JAM?','#FFB703','cable,bolt','night'],
 [45.6,'clinic','smash','cu',-.12,.18,'48 JAM?','#FF2E63','cable,eye,bolt','deepNight'],
];
const TOTAL = 47.2;
window.__ready = false; hero.onReady = () => { window.__ready = true; };
function update(t) {
  let bi = 0; BEATS.forEach((b, i) => { if (t >= b[0]) bi = i; });
  const [start, setId, pose, shot, heroX, faceY, big, shadow, prop, mood] = BEATS[bi];
  const bt = t - start;
  const def = sets.show(stage, setId);
  stage.setMood(mood); // palet indigo-teal-merah mengunci dunia malam
  const [tc, to] = TINTS[mood] || TINTS.night;
  tint.material.color.set(tc); tint.material.opacity = to;
  stage.updateAmbient(t, { clouds: false, sakura: false });
  K.setBigText(bigEl, big, shadow, bt);
  const on = new Set((prop || '').split(',').filter(Boolean));
  for (const [k, o] of Object.entries(P)) { o.visible = on.has(k);
    if (o.visible && o.userData.update) o.userData.update(t); }
  lines.visible = on.has('lines'); lines.position.y = pose === 'fall' ? -1.35 : -.55;
  if (lines.visible) lines.userData.update(t);
  if (P.cable.visible) P.cable.userData.setGap(bi === 15 ? Math.max(0, 1 - bt * 1.4) : 1);
  if (P.signal.visible) P.signal.rotation.z = Math.sin(t * 6) * .06;
  if (P.gauge.visible) {
    const target = bi === 16 ? 2.1 : bi === 8 ? -2.15 : bi === 7 ? -1.7 : bi === 6 ? -1.1 : -.4;
    P.gauge.userData.needle.rotation.z = K.lerp(1.6, target, K.ss(0, 1.6, bt));
  }
  if (P.phone.visible) P.phone.rotation.z = Math.sin(t * 2.2) * .07;
  if (P.brain.visible) P.brain.position.y = 2.12 + Math.sin(t * 2.6) * .06;
  if (P.eye.visible) P.eye.position.y = 2.26 + Math.sin(t * 1.9) * .045;
  const off = hero.pose(pose, t, bt, bi > 0 ? BEATS[bi-1][2] : null);
  const s = K.SHOTS[shot];
  hero.place(heroX, pose === 'fall' ? -.12 : 0, faceY, s.heroScale, off);
  K.applyShot(stage.camera, shot, t, bt, heroX, { camX: pose === 'lie' ? .05 : pose === 'fall' ? -.45 : undefined,
    camY: pose === 'fall' ? 1.05 : pose === 'lie' ? 1.25 : undefined,
    lookY: pose === 'fall' ? .65 : pose === 'lie' ? .9 : undefined,
    shake: on.has('lines'), dutch: pose === 'wobble' ? .06 : 0 });
}
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
window.__recordFrame = t => { update(t + TOFF); stage.renderer.render(stage.scene, stage.camera); };
update(0); stage.renderer.render(stage.scene, stage.camera);
(function loop() { requestAnimationFrame(loop);
  if (!window.__record) { update(performance.now() / 1000 % TOTAL);
    stage.renderer.render(stage.scene, stage.camera); } })();