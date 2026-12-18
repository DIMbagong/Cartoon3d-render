import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
window.__record=new URLSearchParams(location.search).has('record');
const TOTAL=48.7, D2R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.setSize(innerWidth,innerHeight,false);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');
const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#2E9BFF');gr.addColorStop(.55,'#7ED6FF');gr.addColorStop(.8,'#D8F6FF');gr.addColorStop(1,'#FFF3D6');
g.fillStyle=gr;g.fillRect(0,0,16,512);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;scene.background=tex;}
scene.fog=new THREE.Fog('#BFE9FF',14,30);
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,100);
scene.add(new THREE.HemisphereLight('#ffffff','#8fd0ff',1.5));
const key=new THREE.DirectionalLight('#fff6e0',3.0); key.position.set(3,6,5); key.castShadow=true;
key.shadow.mapSize.set(1024,1024); scene.add(key);
const rim=new THREE.PointLight('#A626FF',60,18); rim.position.set(-3.5,3,-2); scene.add(rim);
const rim2=new THREE.PointLight('#00E5FF',35,16); rim2.position.set(3.5,2,-1); scene.add(rim2);
const spot=new THREE.SpotLight('#FFE600',80,20,.5,.5); spot.position.set(0,7,3); scene.add(spot,spot.target);

const gradTex=(()=>{const d=new Uint8Array([90,160,255]);const t=new THREE.DataTexture(d,3,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const mat=(c,r=.55,e=0)=>new THREE.MeshToonMaterial({color:c,gradientMap:gradTex,emissive:c,emissiveIntensity:e*.35});
function box(w,h,d,x,y,z,c,r=.5,e=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,r,e));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
function cyl(rt,rb,h,x,y,z,c,e=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,40),mat(c,.45,e));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}

// stage: dark disc + neon rings + manga panel wall
const floor=cyl(4.6,5,.28,0,-.14,-.4,'#58C24A'); floor.receiveShadow=true;
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5+i*.85,.035,10,90),mat(['#FF8FB5','#ffffff','#FFE600'][i],.3,.9));
 ring.rotation.x=Math.PI/2; ring.position.set(0,.02,-.4); scene.add(ring);}
// panel wall
const panels=[];
for(let i=0;i<5;i++){const p=box(1.55,4.6,.12,-3.2+i*1.6,2.3,-3.4,['#3D7BD6','#2F63B8','#4A8FE0','#27579F','#3570C4'][i],.7);
 p.rotation.y=(i-2)*-.09; panels.push(p);
 const edge=box(1.6,.07,.14,-3.2+i*1.6,4.63,-3.38,'#ffffff',.4,.35); edge.rotation.y=p.rotation.y;}
// giant clock ring
const clock=new THREE.Group(); clock.position.set(0,2.75,-2.9); scene.add(clock);
const cring=new THREE.Mesh(new THREE.TorusGeometry(1.85,.13,14,80),mat('#FF2E63',.35,.25)); clock.add(cring);
const hourH=box(.1,.62,.08,0,0,0,'#14102a',.4,.1); hourH.geometry.translate(0,.42,0); hourH.position.set(0,2.75,-2.78);
const minH=box(.07,.95,.08,0,0,0,'#FF2E63',.4,.15); minH.geometry.translate(0,.65,0); minH.position.set(0,2.75,-2.76);
for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const tick=box(.09,.3,.07,Math.sin(a)*1.58,2.75+Math.cos(a)*1.58,-2.8,'#ffffff',.4,.25);tick.rotation.z=-a;}
// speed lines
const lines=new THREE.Group(); scene.add(lines);
for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const l=box(.045,1.15,.03,Math.cos(a)*3.1,2.5+Math.sin(a)*2.6,-2.55,'#ffffff',.4,.5);
 l.rotation.z=a+Math.PI/2; lines.add(l);} lines.visible=false;
// gauge bars (reflex)
const bars=[];
for(let i=0;i<7;i++){const b=box(.3,.2,.16,-1.65+i*.55,.12,-1.95,'#00E676',.4,.5);bars.push(b);}
// phone slab
const phone=box(.95,1.9,.1,1.55,1.5,-1.4,'#0d1b3e',.25,.25); phone.rotation.z=-.12;
const phoneGlow=box(.78,1.65,.04,1.55,1.5,-1.32,'#7dd7ff',.2,.85); phoneGlow.rotation.z=-.12;
// bed panel
const bed=new THREE.Group(); bed.position.set(-.55,.0,-.9); bed.rotation.y=.35; scene.add(bed);
const bb=new THREE.Mesh(new THREE.BoxGeometry(2.3,.35,1.2),mat('#7A4FD0')); bb.position.y=.35; bb.castShadow=bb.receiveShadow=true; bed.add(bb);
const bl=new THREE.Mesh(new THREE.BoxGeometry(2.15,.24,1.1),mat('#FF2E63',.8)); bl.position.y=.62; bl.castShadow=true; bed.add(bl);
const pil=new THREE.Mesh(new THREE.BoxGeometry(.55,.18,.8),mat('#ffffff',.85)); pil.position.set(-.75,.78,0); bed.add(pil);
// falling calendar cards
const cards=[];
for(let i=0;i<9;i++){const c=box(.62,.8,.04,-2.6+i*.62,4.6,-1.9,'#ffffff',.6,.12);cards.push(c);}
// particles
const pgeo=new THREE.BufferGeometry(), ppos=new Float32Array(240*3);
for(let i=0;i<240;i++){ppos[i*3]=(Math.random()-.5)*9;ppos[i*3+1]=Math.random()*5.5;ppos[i*3+2]=-3+Math.random()*4;}
pgeo.setAttribute('position',new THREE.BufferAttribute(ppos,3));
const points=new THREE.Points(pgeo,new THREE.PointsMaterial({color:'#FFB7D5',size:.09,transparent:true,opacity:.8})); scene.add(points);

// anime clouds (flat white blobs) + sun
const clouds=[];
for(let i=0;i<7;i++){const cl=new THREE.Group();
 for(let j=0;j<4;j++){const b=new THREE.Mesh(new THREE.SphereGeometry(.42-j*.06,20,14),new THREE.MeshBasicMaterial({color:'#ffffff'}));
  b.position.set(j*.5-.7,(j%2)*.14,0);b.scale.y=.55;cl.add(b);}
 cl.position.set(-5+i*1.7,4.1+(i%3)*.55,-5.5-(i%2));scene.add(cl);clouds.push(cl);}
const sun=new THREE.Mesh(new THREE.CircleGeometry(.85,40),new THREE.MeshBasicMaterial({color:'#FFE94D'}));
sun.position.set(2.9,4.6,-6);scene.add(sun);
const sunRing=new THREE.Mesh(new THREE.TorusGeometry(1.05,.05,8,48),new THREE.MeshBasicMaterial({color:'#FFB703'}));
sunRing.position.copy(sun.position);scene.add(sunRing);
// sweat drops (anime)
const sweats=[];
for(let i=0;i<3;i++){const d=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,12),new THREE.MeshBasicMaterial({color:'#4DC9FF'}));
 d.rotation.x=Math.PI;scene.add(d);sweats.push(d);}
// technician
const heroGroup=new THREE.Group(); scene.add(heroGroup);
let bones={},rest={},ready=false; window.__ready=false;
new GLTFLoader().load('technician.glb',g=>{
 g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;
   const ms=Array.isArray(o.material)?o.material:[o.material];
   const conv=ms.map(m=>new THREE.MeshToonMaterial({color:m.color?m.color.clone():new THREE.Color('#fff'),gradientMap:gradTex}));
   o.material=Array.isArray(o.material)?conv:conv[0];}
  if(o.isBone){bones[o.name]=o;rest[o.name]=o.quaternion.clone()}});
 heroGroup.add(g.scene);
 const outline=SkeletonUtils.clone(g.scene);
 const origMeshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh)origMeshes.push(o)});
 let oi=0;
 outline.traverse(o=>{if(o.isSkinnedMesh&&origMeshes[oi]){o.skeleton=origMeshes[oi].skeleton;o.bindMatrix.copy(origMeshes[oi].bindMatrix);o.bindMatrixInverse.copy(origMeshes[oi].bindMatrixInverse);oi++;}
  if(o.isMesh){o.castShadow=o.receiveShadow=false;
  o.material=new THREE.MeshBasicMaterial({color:'#14102a',side:THREE.BackSide});
  o.material.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(objectNormal) * 0.014;')};}});
 heroGroup.add(outline);
 ready=true; window.__ready=true;
},undefined,e=>{console.log('LOAD ERR',e);window.__ready=true});
function rot(n,x=0,y=0,z=0){const b=bones[n];if(!b)return;b.quaternion.copy(rest[n]);b.rotateX(x);b.rotateY(y);b.rotateZ(z)}
// FIXED FIST: fingers curl; thumb lies ACROSS front of fingers (not dangling down)
function applyFists(){
 for(const side of ['Left','Right']){const s=side==='Left'?1:-1;
  for(const f of ['Index','Middle','Ring','Little']){
   rot(side+f+'1',0,s*1.45,0);rot(side+f+'2',0,s*1.6,0);rot(side+f+'3',0,s*1.1,0);}
  // thumb: rotate base toward palm front, then curl across knuckles
  rot(side+'Thumb1',-s*.55,s*1.25,-s*1.15);
  rot(side+'Thumb2',0,s*1.05,0);rot(side+'Thumb3',0,s*.85,0);
 }}
const HIP=[[0,28],[.12,22],[.31,4],[.5,-12],[.6,-10],[.73,14],[.87,27],[1,28]];
const KNEE=[[0,5],[.12,18],[.31,8],[.5,6],[.6,40],[.73,58],[.87,34],[1,5]];
const FOOT=[[0,-12],[.1,0],[.4,0],[.5,16],[.6,34],[.73,14],[.87,-2],[1,-12]];
function curve(p,k){p=((p%1)+1)%1;for(let i=0;i<k.length-1;i++){const[a,va]=k[i],[b,vb]=k[i+1];
 if(p>=a&&p<=b){const u=(p-a)/(b-a),w=u*u*(3-2*u);return(va+(vb-va)*w)*D2R}}return k[0][1]*D2R}

// beats: [t0,big,sub,heroX,faceY,pose]
const BEATS=[
 [0,'STOP! SKIP\nVIDEO INI!','kalau kalian mau sehari jadi dua hari',0,0,'pump'],
 [3.92,'SEHARI\n48 JAM!','Bumi berputar dua kali lebih lambat',-.7,.8,'walk'],
 [8.75,'SIANG 24 JAM\nMALAM 24 JAM','tanpa jeda',-.5,.7,'wobble'],
 [12.83,'16 JAM\nSISA TERANG','buat main hape',.3,.35,'phone'],
 [16.74,'JAM TUBUH\n24,2 JAM','tetap berdetak segitu',.55,.2,'shake'],
 [20.84,'MAKSA TIDUR\nSIANG BOLONG!','seperti tengah malam',0,0,'impact'],
 [24.84,'SETAHUN CUMA\n182 HARI','kalender ikut kacau',-.65,.75,'walk'],
 [28.69,'ULANG TAHUN\n2× LEBIH JARANG','umurmu tetap sama',.55,.2,'shake'],
 [32.85,'SIANG PANAS\nMALAM DINGIN','tak selesai-selesai',-.55,.35,'lie'],
 [37.38,'CUMA +1,7 MS\nTIAP 100 TAHUN','untungnya pelan banget',0,0,'pump'],
 [41.73,'48 JAM\nATAU 24 JAM?','tulis di komentar',0,0,'point'],
 [45.29,'SEMINGGU\nCUMA 3 HARI?','episode berikutnya',0,0,'pump'],
];
const bigEl=document.getElementById('big'),subEl=document.getElementById('sub');
function beatAt(t){let b=BEATS[0];for(const x of BEATS)if(t>=x[0])b=x;return b}

function update(t){
 const beat=beatAt(t), bt=t-beat[0];
 bigEl.innerText=beat[1]; subEl.innerText=beat[2];
 const pop=1+.18*Math.exp(-bt*7); bigEl.style.transform=`scale(${pop}) rotate(${-1.5*Math.exp(-bt*5)}deg)`;
 bigEl.style.transformOrigin='left top';
 // clock spins faster as beats progress
 const spin=t*.25+ss(9,22,t)*9;
 hourH.rotation.z=-spin*.12; minH.rotation.z=-spin;
 clock.rotation.z=Math.sin(t*.7)*.03;
 cring.material.emissiveIntensity=.45+.35*Math.sin(t*4);
 lines.visible=(t>20.7&&t<24.8)||bt<.35;
 lines.rotation.z=t*.15; lines.scale.setScalar(1+.12*Math.sin(t*22));
 phone.visible=phoneGlow.visible=t>12.5&&t<17;
 bed.visible=t>32.5&&t<37.6;
 cards.forEach((c,i)=>{const lt=ss(24.8+i*.45,27.5+i*.45,t);c.position.y=lerp(4.8,.55,lt);
  c.rotation.z=lt*(i%2? .5:-.4);c.visible=t>24.5&&t<29;});
 bars.forEach((b,i)=>{b.visible=t>16.5&&t<25;const drop=ss(16.7,24.4,t);const h=Math.max(.12,1.5-drop*(.25+i*.19));
  b.scale.y=h/.2;b.position.y=h/2;b.material=mat(drop>.55&&i>3?'#FF2E63':'#00E676',.4,.55);});
 points.rotation.y=t*.03; points.position.y=-((t*.35)%1.2);
 clouds.forEach((cl,i)=>{cl.position.x=-5+i*1.7+Math.sin(t*.12+i)*.35;});
 sunRing.rotation.z=t*.2;
 sweats.forEach((d,i)=>{const on=t>16.7&&t<24.8;d.visible=on;
  if(on){const a=t*5+i*2.1;d.position.set(beat[3]+Math.sin(a)*.34,1.95+Math.cos(a*1.3)*.18,.75);d.rotation.z=Math.sin(a)*.5;}});
 if(!ready)return;
 for(const n in bones)bones[n].quaternion.copy(rest[n]);
 const pose=beat[5];
 const walkAmp=(pose==='walk')?1:(pose==='wobble'?.75:0);
 const phase=t/1.14;
 const leg=(side,p)=>{const hip=curve(p,HIP)*walkAmp,knee=curve(p,KNEE)*walkAmp+.05*(1-walkAmp);
  rot(side+'UpperLeg',-hip);rot(side+'LowerLeg',knee);
  const yaw=side==='Left'?-.57:.57;
  rot(side+'Foot',curve(p,FOOT)*walkAmp-(-hip+knee),yaw,0);return hip};
 const hipL=leg('Left',phase),hipR=leg('Right',phase+.5);
 const bob=Math.abs(Math.sin(phase*Math.PI*2))*.035*walkAmp;
 const wob=pose==='wobble'?Math.sin(t*3.2)*.09:0;
 rot('Hips',.05*walkAmp,-.1*Math.cos(phase*Math.PI*2)*walkAmp,wob);
 rot('Spine',pose==='impact'?.22:pose==='shake'?.18:.04,pose==='shake'?Math.sin(t*7)*.16:0,wob*.6);
 rot('Head',pose==='phone'?.38:pose==='impact'?.3:pose==='shake'?.3:-.05,pose==='shake'?Math.sin(t*7)*.3:0,pose==='wobble'?Math.sin(t*3.2)*.12:0);
 // arms by pose (asymmetric)
 const arm=(side,px,pz,pe,py=0)=>{const b=bones[side+'UpperArm'];if(!b)return;
  b.quaternion.copy(rest[side+'UpperArm']);b.rotateZ(pz);b.rotateX(px);
  const lb=bones[side+'LowerArm'];lb.quaternion.copy(rest[side+'LowerArm']);lb.rotateY(py);
  lb.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pe));};
 const pumpOsc=Math.sin(t*Math.PI*3.2)*.16;
 if(pose==='pump'){arm('Left',-.35,-1.05,-1.25,-.5);arm('Right',-2.65+pumpOsc,.15,-.35,2.0);}
 else if(pose==='impact'){arm('Left',-.45,-1.0,-1.1,-.4);arm('Right',-2.35,.08,-.25,1.9);}
 else if(pose==='phone'){arm('Left',-.7,-.85,-1.35,-.7);arm('Right',-.8,.85,-1.4,1.2);}
 else if(pose==='point'){arm('Left',-.35,-1.05,-1.2,-.5);arm('Right',-2.2,.25,-.2,1.85);}
 else if(pose==='lie'){arm('Left',-.2,-1.05,-.3);arm('Right',-.2,1.05,-.3);}
 else{ // walk/wobble/shake: swing opposite legs
  arm('Left',-hipR*.7,-1.18,-.45);arm('Right',-hipL*.7,1.18,-.45);}
 applyFists();
 const lie=pose==='lie'?ss(32.85,33.6,t)*(1-ss(36.8,37.4,t)):0;
 const hx=lerp(heroGroup.position.x||0,beat[3],.12);
 heroGroup.position.set(beat[3],bob+lie*.72,.35);
 heroGroup.quaternion.setFromEuler(new THREE.Euler(0,beat[4],0))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-lie*Math.PI/2,0,0)));
 // camera: manga cuts + push
 const cuts=[[0,1.35,3.9],[3.92,1.5,4.4],[8.75,1.6,4.6],[12.83,1.35,3.7],[16.74,1.45,3.8],[20.84,1.4,3.7],[24.84,1.7,5],[28.69,1.45,3.8],[32.85,1.7,4.3],[37.38,1.45,4.0],[41.73,1.55,3.5],[45.29,1.6,4.6]];
 let cam=cuts[0];for(const c of cuts)if(t>=c[0])cam=c;
 const push=1-.1*ss(beat[0],beat[0]+3,t);
 const shake=(t>20.84&&t<21.3)?Math.sin(t*90)*.05:0;
 camera.position.set(Math.sin(t*.35)*.35+shake,cam[1]+.25,cam[2]*push);
 camera.lookAt(beat[3]*.55,1.15,.2);
 camera.rotation.z+=pose==='wobble'?.045:0;
 spot.target.position.set(beat[3],1,.3);
}
const TOFF=parseFloat(new URLSearchParams(location.search).get('toff')||'0');
window.__recordFrame=t=>{update(t+TOFF);renderer.render(scene,camera)};
update(0);renderer.render(scene,camera);
let n=0;(function loop(){requestAnimationFrame(loop);if(!window.__record){update(performance.now()/1000%TOTAL);renderer.render(scene,camera);}})();
