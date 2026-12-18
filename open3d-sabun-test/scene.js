// Seri Waktu #3 — kit anime v3, 20 shot ECU Pendekatan A.
// Timing mengikuti TTS terukur (voice-raw.wav 51,56 dtk, silence grid).
import * as K from './kit.js';
window.__record = new URLSearchParams(location.search).has('record');
const style = document.createElement('style'); style.textContent = K.ANIME_CSS; document.head.appendChild(style);
const stage = K.createStage(document.getElementById('gl'));
const sets = K.buildSets(stage.scene);
const hero = K.loadTechnician(stage.scene, './technician.glb');
const lines = K.makeSpeedLines(); stage.scene.add(lines);
const sweat = K.makeSweatDrops(); sweat.drops.forEach(d => stage.scene.add(d));
const P = {};
const put = (key, obj, x, y, z, s = 1) => { obj.position.set(x, y, z);
  obj.scale.setScalar(s); obj.visible = false; stage.scene.add(obj); P[key] = obj; return obj; };
put('alarm', K.makeAlarmClock(), .4, 1.85, -1.1, .74);
put('sun', K.makeSunDisc(.42), .4, 2.3, -1.8, 1);
put('stopwatch', K.makeStopwatch(), .42, 1.95, -1.1, .72);
put('batt', K.makeBattery(), .08, 2.25, -1.15, .58);
put('laptop', K.makeLaptop(), .32, 1.55, .25, .58);
put('confetti', K.makeConfetti(), 0, 0, 0);
put('brain', K.makeBrain(), .34, 2.2, -1.05, .55);
put('gauge', K.makeGauge(), .34, 2.0, -1.4, .58);
put('coffee', K.makeCoffeeCup(), .38, 1.6, -1.05, .7);
put('dizzy', K.makeDizzyStars(), -.42, 2.2, .55, .5);
put('signal', K.makeSignalX(), .4, 2.45, -1.25, .42);
put('zzz', K.makeZzz(), -.35, 1.85, .3, .85);
put('wheel', K.makeSteeringWheel(), .28, 1.72, -1.35, 1);
put('moon', K.makeMoon(), .72, 2.7, -1.9, 1.05);
put('question', K.makeQuestionMarks(), .26, 2.2, -.4, .5);
const cards = [];
for (let i = 0; i < 9; i++) { const c = K.makeCalendarCard(i); c.visible = false; stage.scene.add(c); cards.push(c); }
const bigEl = document.getElementById('big');
// [start,set,pose,shot,heroX,faceY,big,shadow,props]
const BEATS = [
 [0,'bedroomDawn','smash','ecu',-.18,.1,'STOP! SKIP\nVIDEO INI!','#FF2E63','alarm'],
 [1.8,'rooftopSunrise','pump','cu',-.3,.05,'HARI\nDOBEL!','#FFB703','sun'],
 [3.35,'gateDayNight','walk','medium',-.42,.55,'SEHARI\n48 JAM','#FF2E63','stopwatch'],
 [5.25,'bedroomDawn','point','cu',-.48,.1,'BADANMU\nTETAP 24','#00B4D8','batt'],
 [7.68,'kampungStreet','walk','medium',-.45,1.0,'TERBIT\nJAM 6','#FFB703','sun'],
 [11.18,'office','carry','medium',-.45,.2,'DUA SHIFT','#FFB703','laptop,confetti'],
 [14.03,'library','shake','ecu',-.48,.2,'SIRKADIAN\n24,2 JAM','#7A4FD0','brain'],
 [16.95,'zebraCross','wobble','medium',-.35,.7,'JAM\nKE-30','#FF7A00','gauge'],
 [18.85,'warungKopi','nod','ecu',-.3,.05,'MATA MAKSA\nMEREM!','#FFB703','coffee'],
 [21.04,'bedroomNight','shake','cu',-.42,.2,'ADENOSIN\nMENUMPUK','#3D5AFE','brain,dizzy'],
 [23.95,'warungKopi','drink','ecu',-.3,.15,'KOPI MENUTUPI\nSINYAL','#FFB703','coffee,signal'],
 [26.85,'bedroomNight','lie','medium',-1.2,.15,'TIDUR\nDEWASA','#3D5AFE','zzz'],
 [29.55,'rooftopSunrise','stretch','cu',-.45,.05,'7-9 JAM','#FF8FB5','batt'],
 [31.08,'highwayImpact','impact','medium',-.5,.1,'MELEK\n40 JAM!','#14102a','wheel,lines'],
 [33.75,'office','faceplant','cu',-.45,.3,'REFLEKS\nHANCUR','#FFB703',''],
 [35.35,'bedroomDawn','buried','medium',-.4,.35,'TIDUR 2x\nTERPOTONG','#FF2E63','cards'],
 [38.55,'bedroomNight','stretch','wide',-.35,.1,'MALAM 24 JAM\nGELAP','#3D5AFE','moon'],
 [41.95,'sakuraPark','tired','cu',-.42,.25,'CAPEKNYA\nDOBEL!','#2FA84F',''],
 [45.4,'sakuraPark','point','cu',0,0,'PILIH YANG\nMANA?','#2FA84F','question'],
 [48.65,'bedroomDawn','smash','ecu',-.18,.1,'WAKTU BERHENTI\n10 MENIT?','#FF2E63','alarm'],
];
const TOTAL = 52.3;
window.__ready = false; hero.onReady = () => { window.__ready = true; };
function update(t) {
  let bi = 0; BEATS.forEach((b, i) => { if (t >= b[0]) bi = i; });
  const [start, setId, pose, shot, heroX, faceY, big, shadow, prop] = BEATS[bi];
  const bt = t - start;
  const def = sets.show(stage, setId);
  stage.updateAmbient(t, { clouds: !!def.clouds, sakura: !!def.sakura });
  let label = big;
  if (bi === 4 && bt > 1.7) label = 'TERBENAM\nBESOKNYA';
  if (bi === 5 && bt > 1.4) label = 'MAIN LEBIH\nLAMA';
  K.setBigText(bigEl, label, shadow, (bi === 4 && bt > 1.7) || (bi === 5 && bt > 1.4) ? bt - 1.6 : bt);
  const on = new Set((prop || '').split(',').filter(Boolean));
  for (const [k, o] of Object.entries(P)) { o.visible = on.has(k);
    if (o.visible && o.userData.update) o.userData.update(t); }
  lines.visible = on.has('lines'); if (lines.visible) lines.userData.update(t);
  if (P.alarm.visible) { P.alarm.rotation.z = Math.sin(t * 30) * .05 * Math.exp(-bt * 2);
    P.alarm.userData.hands[1].rotation.z = -t * 2.4; }
  if (P.sun.visible) { const u = bi === 4 ? K.ss(0, 3.4, bt) : .25;
    P.sun.position.set(K.lerp(-.1, .62, u), 2.05 + Math.sin(u * Math.PI) * .6, -1.9); }
  if (P.stopwatch.visible) P.stopwatch.userData.hand.rotation.z = -bt * 3.2;
  if (P.batt.visible) P.batt.userData.setLevel(4, true);
  if (P.gauge.visible) P.gauge.userData.needle.rotation.z = K.lerp(2.2, -2.2, K.ss(0, 1.7, bt));
  if (P.signal.visible) P.signal.rotation.z = Math.sin(t * 6) * .06;
  if (P.wheel.visible) P.wheel.rotation.z = Math.sin(t * 9) * .12 * Math.exp(-bt * 1.2);
  cards.forEach((c, i) => { c.visible = on.has('cards');
    const lt = K.ss(i * .16, .95 + i * .16, bt), side = i % 2 ? 1 : -1;
    const col = Math.floor(i / 2) % 2, row = Math.floor(i / 4);
    const tx = heroX + side * (.82 + col * .42), ty = .34 + row * .3;
    c.position.set(K.lerp(tx + side * .5, tx, lt), K.lerp(4.6, ty, lt), -1.0);
    c.rotation.z = lt * (i % 2 ? .28 : -.22); });
  sweat.update(t, heroX, pose === 'wobble' || pose === 'shake' || pose === 'impact');
  const off = hero.pose(pose, t, bt);
  const s = K.SHOTS[shot];
  hero.place(heroX, pose === 'buried' ? -.28 : pose === 'faceplant' ? -.15 : 0, faceY, s.heroScale, off);
  K.applyShot(stage.camera, shot, t, bt, heroX, { camX: pose === 'lie' ? -.3 : undefined, shake: on.has('lines') || bi === 0 || bi === 19,
    dutch: pose === 'wobble' ? .06 : 0 });
}
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
window.__recordFrame = t => { update(t + TOFF); stage.renderer.render(stage.scene, stage.camera); };
update(0); stage.renderer.render(stage.scene, stage.camera);
(function loop() { requestAnimationFrame(loop);
  if (!window.__record) { update(performance.now() / 1000 % TOTAL);
    stage.renderer.render(stage.scene, stage.camera); } })();
