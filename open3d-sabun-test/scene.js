// Seri Waktu #5 — Umur Berhenti di 25, Selmu Tetap Menua.
// Workflow 3D standar: anime cel+outline, Teknisi Ungu GLB, kit anime,
// ECU Pendekatan A, anti-template dunia lab sel mint-magenta
// (beda W2 interior malam / W3 hari emas / W4 hujan beku cyan).
// Gerak variatif: 19 pose beda + loop smash, blend 0,38 dtk di kit.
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
put('cake', K.makeBirthdayCake(), .58, .72, -1.05, .92);
put('chart', K.makeChart(), .4, 1.85, -1.2, .72);
put('book', K.makeBook('#7A4FD0'), .45, 1.35, -1.25, .85);
put('npc', K.makeNPC('#00B4D8'), .62, 0, -1.35, .92);
put('backpack', K.makeBackpack('#FF2E63'), .08, .48, -1.0, .55);
put('dna', K.makeDNAHelix(), .42, 1.55, -1.2, .85);
put('chromo', K.makeChromosome(), .42, 1.6, -1.2, .8);
put('trophy', K.makeTrophy(), .42, 1.35, -1.15, .8);
put('question', K.makeQuestionMarks(), .4, 2.0, -1.1, .8);
put('confetti', K.makeConfetti(), 0, 0, 0);
put('sparkles', K.makeSparkles(), 0, 0, 0);
put('burst', K.makeImpactBurst('#FF2E63'), -.1, 1.4, -1.6, 1.5);
put('glow', K.makeGlowRing('#FF2E63'), .42, .35, -1.2, 1.1);
const bigEl = document.getElementById('big');
// [start,set,pose,shot,heroX,faceY,big,shadow,props,mood]
const BEATS = [
 [0,'clinic','smash','ecu',-.38,.1,'STOP! SKIP\nVIDEO INI!','#FF2E63','cake,confetti','clinic'],
 [2.2,'clinic','pump','cu',-.42,.08,'MUDA\nTERUS!','#00B4D8','cake,sparkles','clinic'],
 [3.4,'classroom','point','medium',-.45,.1,'UMUR\n25!','#FF2E63','chart','classroom'],
 [5.55,'library','walk','wide',-.15,.55,'SELAMANYA','#7A4FD0','book','dream'],
 [6.45,'station','carry','medium',-.15,.2,'WAJAH TETAP\nMUDA','#FF7A00','npc,backpack','station'],
 [8.3,'station','wave','cu',-.45,.1,'TEMAN TERUS\nBERJALAN','#00B4D8','npc','station'],
 [9.95,'clinic','crouch','ecu',-.4,.1,'TELOMER','#FF2E63','dna','clinic'],
 [12.05,'workshop','climb','medium',-.5,.15,'UJUNG\nKROMOSOM','#7A4FD0','chromo','workshop'],
 [14.3,'clinic','nod','cu',-.42,.08,'TELOMER\nMEMENDEK','#FF2E63','chromo','clinic'],
 [16.55,'workshop','lift','medium',-.45,.1,'BERHENTI\nMEMBELAH','#00B4D8','chromo','workshop'],
 [18.3,'classroom','shake','ecu',-.38,.15,'40-60x\nPEMBELAHAN','#FF7A00','chart','classroom'],
 [20.9,'library','kneel','cu',-.45,.1,'BATAS\nHAYFLICK','#7A4FD0','book','dream'],
 [22.3,'livingRoom','stretch','wide',-.45,.08,'TERTUA\n122 TAHUN','#FFB703','trophy','living'],
 [24.35,'livingRoom','tired','cu',-.15,.15,'122\nTAHUN','#FF7A00','trophy','living'],
 [26.45,'clinic','push','medium',-.52,.12,'TANPA\nREM!','#FF2E63','dna,glow','clinic'],
 [29.8,'clinic','surprised','ecu',-.42,.1,'85-90%\nKANKER','#FF2E63','dna,glow','clinic'],
 [32.3,'clinic','impact','medium',-.5,.12,'TELOMERASE\nMENYALA!','#14102a','dna,lines,burst','clinic'],
 [33.85,'clinic','fall','wide',-1.0,.2,'REM\nDILEPAS','#FF2E63','chromo','clinic'],
 [37.05,'sakuraPark','think','cu',-.42,.05,'PILIH UMUR\nBERAPA?','#00B4D8','question,sparkles','park'],
 [39.95,'clinic','smash','ecu',-.38,.1,'INGATAN\nBERHENTI?','#FF2E63','cake,confetti','clinic'],
];
const TOTAL = 44.0;
window.__ready = false; hero.onReady = () => { window.__ready = true; };
function update(t) {
  let bi = 0; BEATS.forEach((b, i) => { if (t >= b[0]) bi = i; });
  const [start, setId, pose, shot, heroX, faceY, big, shadow, prop, mood] = BEATS[bi];
  const bt = t - start;
  const def = sets.show(stage, setId);
  stage.setMood(mood);
  stage.updateAmbient(t, { clouds: !!def.clouds, sakura: false });
  K.setBigText(bigEl, big, shadow, bt);
  const on = new Set((prop || '').split(',').filter(Boolean));
  for (const [k, o] of Object.entries(P)) { o.visible = on.has(k);
    if (o.visible && o.userData.update) o.userData.update(t); }
  lines.visible = on.has('lines'); if (lines.visible) lines.userData.update(t);
  // telomer menyusut saat beat 9-10, pulih sebagian beat 18 (rem dilepas)
  if (P.chromo.visible) {
    const cap = bi === 8 ? 1 - K.ss(0, 2.1, bt) * .65
      : bi === 9 ? .35 : bi === 17 ? .35 + K.ss(0, 2.5, bt) * .65 : 1;
    P.chromo.userData.setCap(cap);
    P.chromo.position.y = bi === 9 ? 1.6 + K.ss(.1, .55, bt) * .35 : 1.6;
  }
  // DNA membesar saat dipaksa tanpa rem + impact
  if (P.dna.visible) {
    const s = bi === 14 ? .85 + K.ss(0, 3, bt) * .25
      : bi === 16 ? 1.15 - K.ss(0, .8, bt) * .2 : .85;
    P.dna.scale.setScalar(s);
    P.dna.position.x = bi === 14 ? .42 + Math.sin(bt * 5.2) * .03 : .42;
  }
  // NPC teman menjauh saat wave (kalender terus berjalan)
  if (P.npc.visible) {
    P.npc.position.x = bi === 5 ? .62 + K.ss(0, 1.5, bt) * .3 : .62;
    P.npc.position.y = Math.abs(Math.sin(t * 3.4)) * .04;
  }
  if (P.cake.visible) P.cake.rotation.z = Math.sin(t * 2.2) * .03;
  if (P.trophy.visible) P.trophy.position.y = 1.35 + Math.sin(t * 2.4) * .06;
  sweat.update(t, heroX, pose === 'shake' || pose === 'impact' || pose === 'push');
  const off = hero.pose(pose, t, bt, bi > 0 ? BEATS[bi-1][2] : null);
  const s = K.SHOTS[shot];
  hero.place(heroX, pose === 'fall' ? -.12 : 0, faceY, s.heroScale, off);
  K.applyShot(stage.camera, shot, t, bt, heroX, {
    camX: pose === 'fall' ? -.45 : undefined,
    camY: pose === 'fall' ? 1.05 : undefined,
    lookY: pose === 'fall' ? .65 : undefined,
    shake: on.has('lines'), dutch: pose === 'shake' ? .05 : 0 });
}
const TOFF = parseFloat(new URLSearchParams(location.search).get('toff') || '0');
window.__recordFrame = t => { update(t + TOFF); stage.renderer.render(stage.scene, stage.camera); };
update(0); stage.renderer.render(stage.scene, stage.camera);
(function loop() { requestAnimationFrame(loop);
  if (!window.__record) { update(performance.now() / 1000 % TOTAL);
    stage.renderer.render(stage.scene, stage.camera); } })();
