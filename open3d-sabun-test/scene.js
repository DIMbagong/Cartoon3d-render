// Seri Waktu #3 REMAKE GERAK VARIATIF — dunia eksterior hari panjang / matahari lambat.
// Anti-template: nol set/properti sama dengan W2 remake, nol alarm/warung/
// zebra/setir/kalender/faceplant kantor/sakura. Timing+audio+subs lama persis.
import * as K from './kit.js';
window.__record = new URLSearchParams(location.search).has('record');
const style = document.createElement('style'); style.textContent = K.ANIME_CSS; document.head.appendChild(style);
const stage = K.createStage(document.getElementById('gl'));
const sets = K.buildSets(stage.scene);
const hero = K.loadTechnician(stage.scene, './technician.glb');
const lines = K.makeSpeedLines(); lines.scale.setScalar(.55); lines.position.set(-.2,-.55,.4); stage.scene.add(lines);
const sweat = K.makeSweatDrops(); sweat.drops.forEach(d => stage.scene.add(d));
const P = {};
const put = (key, obj, x, y, z, s = 1) => { obj.position.set(x, y, z);
  obj.scale.setScalar(s); obj.visible = false; stage.scene.add(obj); P[key] = obj; return obj; };
put('sun', K.makeSunDisc(.42), .38, 2.35, -1.8, 1);
put('umbrella', K.makeUmbrella('#FF2E63'), .52, 1.55, -1.5, .72);
put('stopwatch', K.makeStopwatch(), .36, 2.05, -1.2, .62);
put('backpack', K.makeBackpack('#FF7A00'), .6, 1.28, -1.25, .5);
put('globe', K.makeGlobe(), .38, 2.0, -1.2, .68);
put('bag', K.makeShoppingBag(), .42, 1.7, -1.05, .66);
put('confetti', K.makeConfetti(), 0, 0, 0);
put('planet', K.makePlanet('#A626FF'), .28, 2.18, -1.3, .54);
put('rocket', K.makeRocket(), .56, 1.4, -1.2, .47);
put('dumbbell', K.makeDumbbell(), .38, 1.95, -1.15, .78);
put('arrow', K.makeArrowUp('#FF7A00'), .6, 2.4, -1.0, .54);
put('bottle', K.makeBottle('#FFB703'), .38, 1.85, -1.05, .66);
put('shadow', K.makeLongShadow(), -.55, .04, .55, 1);
put('bus', K.makeBus('#00B4D8'), .62, 1.0, -1.55, .56);
put('moon', K.makeMoon(), .42, 2.4, -1.6, .85);
put('wind', K.makeWindLines(), 0, 0, 0);
put('sparkles', K.makeSparkles(), 0, 0, 0);
put('burst', K.makeImpactBurst('#FF7A00'), -.15, 1.35, -1.6, 1.45);
const bigEl = document.getElementById('big');
// [start,set,pose,shot,heroX,faceY,big,shadow,props,mood]
const BEATS = [
 [0,'beach','jump','cu',-.3,.1,'STOP! SKIP\nVIDEO INI!','#FF2E63','sun,umbrella','beach'],
 [1.8,'beach','dance','cu',-.42,.08,'HARI\nDOBEL!','#FFB703','sun,umbrella','dusk'],
 [3.35,'city','walk','medium',-.15,.55,'SEHARI\n48 JAM','#FF7A00','stopwatch,backpack','city'],
 [5.25,'farm','point','cu',-.45,.1,'BADANMU\nTETAP 24','#2FA84F','globe,sun','farm'],
 [7.68,'mountain','climb','wide',-.15,.7,'TERBIT\nJAM 6','#FFB703','sun,shadow','mountain'],
 [11.18,'market','carry','medium',-.15,.2,'DUA SHIFT','#FF7A00','bag,confetti','market'],
 [14.03,'space','shake','ecu',-.34,.15,'SIRKADIAN\n24,2 JAM','#7A4FD0','planet,rocket','space'],
 [16.95,'city','wobble','medium',-.15,.35,'JAM KE-30\nLANGIT TERANG','#FF7A00','sun,shadow','dusk'],
 [18.85,'beach','nod','cu',-.34,.08,'MATA MAKSA\nMEREM!','#FFB703','umbrella,sun','beach'],
 [21.04,'gym','push','medium',-.5,.12,'ADENOSIN\nMENUMPUK','#FF2E63','dumbbell,arrow','gym'],
 [23.95,'market','drink','ecu',-.34,.12,'KOPI MENUTUPI\nSINYAL','#FFB703','bottle,wind','market'],
 [26.85,'farm','lie','wide',-1.1,.15,'TIDUR\nDEWASA','#2FA84F','backpack,sun','farm'],
 [29.55,'mountain','stretch','cu',-.42,.08,'7-9 JAM','#FF8FB5','sun','mountain'],
 [31.08,'gym','impact','medium',-.5,.12,'MELEK\n40 JAM!','#14102a','dumbbell,lines,burst','gym'],
 [33.75,'gym','fall','wide',-1.0,.2,'REFLEKS\nHANCUR','#FF2E63','dumbbell','gym'],
 [35.35,'city','run','medium',-.15,.65,'TIDUR 2x\nTERPOTONG','#00B4D8','backpack,bus','city'],
 [38.55,'space','surprised','wide',-.45,.1,'MALAM 24 JAM\nGELAP','#3D5AFE','moon','space'],
 [41.95,'mountain','tired','cu',-.15,.15,'CAPEKNYA\nDOBEL!','#FF7A00','sun','dusk'],
 [45.4,'beach','think','cu',-.2,.05,'PILIH YANG\nMANA?','#00B4D8','umbrella,sparkles','beach'],
 [48.65,'beach','jump','cu',-.3,.1,'WAKTU BERHENTI\n10 MENIT?','#FF2E63','sun,umbrella','beach'],
];
const TOTAL = 52.3;
window.__ready = false; hero.onReady = () => { window.__ready = true; };
function update(t) {
  let bi = 0; BEATS.forEach((b, i) => { if (t >= b[0]) bi = i; });
  const [start, setId, pose, shot, heroX, faceY, big, shadow, prop, mood] = BEATS[bi];
  const bt = t - start;
  const def = sets.show(stage, setId);
  stage.setMood(mood);
  stage.updateAmbient(t, { clouds: !!def.clouds, sakura: false });
  let label = big, labelBt = bt;
  if (bi === 4 && bt > 1.7) { label = 'TERBENAM\nBESOKNYA'; labelBt = bt - 1.6; }
  if (bi === 5 && bt > 1.4) { label = 'MAIN LEBIH\nLAMA'; labelBt = bt - 1.3; }
  K.setBigText(bigEl, label, shadow, labelBt);
  const on = new Set((prop || '').split(',').filter(Boolean));
  for (const [k, o] of Object.entries(P)) { o.visible = on.has(k);
    if (o.visible && o.userData.update) o.userData.update(t); }
  lines.visible = on.has('lines'); if (lines.visible) lines.userData.update(t);
  if (P.sun.visible) {
    // matahari nyaris tidak bergerak: geser sangat lambat antar-beat
    const u = bi === 4 ? K.ss(0, 3.4, bt) * .18 : bi === 7 ? .55 : bi === 17 ? .8 : .3;
    P.sun.position.set(K.lerp(.05, .55, u), 2.25 + Math.sin(u * Math.PI) * .35, -1.8);
  }
  if (P.stopwatch.visible) P.stopwatch.userData.hand.rotation.z = -bt * 3.2;
  if (P.shadow.visible) P.shadow.userData.setStretch(bi === 7 ? .95 : .45 + bt * .12);
  if (P.dumbbell.visible) {
    if (bi === 13) { const drop = K.ss(.15, .6, bt);
      P.dumbbell.position.set(.38, K.lerp(2.15, .45, drop * drop), -1.0);
      P.dumbbell.rotation.z = drop * 1.2; }
    else if (bi === 14) { P.dumbbell.position.set(.55, .42, -1.0);
      P.dumbbell.rotation.z = 1.2 + Math.sin(t * 3) * .06; }
    else { P.dumbbell.position.set(.38, 1.95 + Math.sin(t * 2.4) * .07, -1.15);
      P.dumbbell.rotation.z = Math.sin(t * 2.4) * .1; }
  }
  if (P.bus.visible) P.bus.position.x = .62 + Math.sin(t * 1.6) * .14;
  if (P.backpack.visible) { if (bi === 11) P.backpack.position.set(.62, .42, -1.0);
    else P.backpack.position.set(.6, 1.28, -1.25); }
  sweat.update(t, heroX, pose === 'wobble' || pose === 'impact' || pose === 'tired');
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