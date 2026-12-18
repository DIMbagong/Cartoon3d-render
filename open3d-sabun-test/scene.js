import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
window.__record=new URLSearchParams(location.search).has('record');
const TOTAL=47.2,D2R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const scene=new THREE.Scene();scene.background=new THREE.Color('#FFD9A0');
scene.fog=new THREE.Fog('#FFE8C8',16,34);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);
scene.add(new THREE.HemisphereLight('#ffffff','#8fd0ff',1.6));
const key=new THREE.DirectionalLight('#fff6e0',3.0);key.position.set(3,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
const rim=new THREE.PointLight('#A626FF',45,18);rim.position.set(-3.5,3,-2);scene.add(rim);
const gradTex=(()=>{const d=new Uint8Array([90,160,255]);const t=new THREE.DataTexture(d,3,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const mat=(c,e=0)=>new THREE.MeshToonMaterial({color:c,gradientMap:gradTex,emissive:c,emissiveIntensity:e*.35});
const basic=c=>new THREE.MeshBasicMaterial({color:c});
function add(parent,geo,c,x,y,z,e=0){const m=new THREE.Mesh(geo,mat(c,e));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const box=(p,w,h,d,x,y,z,c,e=0)=>add(p,new THREE.BoxGeometry(w,h,d),c,x,y,z,e);
const cyl=(p,rt,rb,h,x,y,z,c,e=0)=>add(p,new THREE.CylinderGeometry(rt,rb,h,36),c,x,y,z,e);
const sph=(p,r,x,y,z,c,e=0)=>add(p,new THREE.SphereGeometry(r,24,18),c,x,y,z,e);
const cone=(p,r,h,x,y,z,c,e=0)=>add(p,new THREE.ConeGeometry(r,h,28),c,x,y,z,e);
const tor=(p,r,t,x,y,z,c,e=0)=>add(p,new THREE.TorusGeometry(r,t,12,64),c,x,y,z,e);

// shared floor (recolored per set) + sakura particles + clouds
const floor=cyl(scene,5.2,5.6,.28,0,-.14,-.6,'#C98A5A');
const pgeo=new THREE.BufferGeometry(),ppos=new Float32Array(240*3);
for(let i=0;i<240;i++){ppos[i*3]=(Math.random()-.5)*10;ppos[i*3+1]=Math.random()*6;ppos[i*3+2]=-4+Math.random()*5}
pgeo.setAttribute('position',new THREE.BufferAttribute(ppos,3));
const points=new THREE.Points(pgeo,new THREE.PointsMaterial({color:'#FFB7D5',size:.09,transparent:true,opacity:.85}));scene.add(points);
const clouds=[];
for(let i=0;i<6;i++){const cl=new THREE.Group();for(let j=0;j<4;j++){const b=new THREE.Mesh(new THREE.SphereGeometry(.42-j*.06,20,14),basic('#ffffff'));b.position.set(j*.5-.7,(j%2)*.14,0);b.scale.y=.55;cl.add(b)}cl.position.set(-5+i*2,4.3+(i%3)*.5,-6);scene.add(cl);clouds.push(cl)}

// ---- 11 distinct sets ----
const sets=[];
function newSet(){const g=new THREE.Group();scene.add(g);sets.push(g);return g}
// 1 bedroom dawn: bed, window, alarm clock
{const g=newSet();box(g,7,5,.15,0,2.5,-3.6,'#FFE3B3');box(g,1.7,2,.1,1.9,2.9,-3.45,'#FF9E4D',.5);box(g,.08,2,.12,1.9,2.9,-3.4,'#7A4A21');box(g,1.7,.08,.12,1.9,2.9,-3.4,'#7A4A21');
 const bed=box(g,2.6,.4,1.3,-1.7,.35,-1.2,'#7A4FD0');box(g,2.45,.25,1.2,-1.7,.65,-1.2,'#FF2E63');box(g,.6,.2,.9,-2.6,.85,-1.2,'#ffffff');box(g,.18,1.2,1.3,-3,.8,-1.2,'#5B3A8E');
 const al=tor(g,.62,.11,1.05,1.7,-1.6,'#FF2E63',.3);cyl(g,.53,.53,.1,1.05,1.7,-1.62,'#ffffff').rotation.x=Math.PI/2;
 const h1=box(g,.07,.42,.05,1.05,1.7,-1.5,'#14102a');h1.geometry.translate(0,.18,0);h1.rotation.z=-2.6;const h2=box(g,.05,.55,.05,1.05,1.7,-1.48,'#FF2E63');h2.geometry.translate(0,.24,0);
 sph(g,.16,.62,2.42,-1.6,'#FFE600',.6);sph(g,.16,1.48,2.42,-1.6,'#FFE600',.6);cyl(g,1.5,1.5,.05,-.4,.03,-.4,'#FF8FB5');}
// 2 kampung street
{const g=newSet();const cols=['#FF8FB5','#FFE600','#7ED6FF','#9BE15D'];
 for(let i=0;i<4;i++){const x=-3.6+i*2.4;box(g,2,2.2,.9,x,1.1,-3.2,cols[i]);const roof=cone(g,1.55,.9,x,2.65,-3.2,'#C0392B');roof.rotation.y=Math.PI/4;box(g,.55,.9,.1,x,0.45,-2.7,'#7A4A21');box(g,.5,.5,.1,x+.55,1.45,-2.7,'#DFF6FF',.4)}
 box(g,10,.06,1.6,0,.03,-1,'#5A5A6E');for(let i=0;i<6;i++)box(g,.8,.07,.14,-3.5+i*1.4,.07,-1,'#ffffff');
 for(const x of[-3.2,3.2]){cyl(g,.12,.16,1.1,x,.55,-1.9,'#7A4A21');sph(g,.75,x,1.7,-1.9,'#2FA84F');sph(g,.5,x+.45,2.15,-1.9,'#FFB7D5')}}
// 3 warung kopi night
{const g=newSet();box(g,7.5,5,.15,0,2.5,-3.6,'#2B2A5E');
 for(let i=0;i<4;i++){cyl(g,.02,.02,1,-2.7+i*1.8,4.4,-2,'#14102a');sph(g,.22,-2.7+i*1.8,3.85,-2,'#FFE94D',.9)}
 box(g,4.6,.18,1,1.2,1.05,-2.2,'#B07D4F');box(g,4.6,1,.9,1.2,.5,-2.2,'#8A5A33');
 const cup=cyl(g,.5,.38,.75,1.15,1.5,-1.7,'#ffffff');tor(g,.27,.07,1.72,1.5,-1.7,'#ffffff');cyl(g,.45,.45,.06,1.15,1.9,-1.7,'#5B3416');
 const ph=box(g,.8,1.6,.09,-1.5,1.85,-2.1,'#0d1b3e',.2);ph.rotation.z=-.14;const pg=box(g,.65,1.4,.04,-1.5,1.85,-2.02,'#7dd7ff',.85);pg.rotation.z=-.14;
 for(let i=0;i<3;i++)cyl(g,.32,.32,.08,-.6+i*.9,.45,-.9,'#FF2E63');}
// 4 zebra cross + cones + gauge
{const g=newSet();box(g,10,.06,4.5,0,.03,-1.4,'#3E3E52');
 for(let i=0;i<5;i++)box(g,3.4,.07,.42,-1.2,.07,-2.9+i*.85,'#ffffff');
 for(let i=0;i<4;i++){cone(g,.34,.95,1.5+i*.75,.48,-2.2+(i%2)*1.3,'#FF7A00');box(g,.5,.12,.5,1.5+i*.75,.06,-2.2+(i%2)*1.3,'#ffffff')}
 box(g,.16,2.6,.16,-3.1,1.3,-2.6,'#5A5A6E');sph(g,.3,-3.1,2.85,-2.6,'#FF2E63',.8);sph(g,.3,-3.1,2.2,-2.6,'#FFE600',.8);sph(g,.3,-3.1,1.55,-2.6,'#00E676',.8);}
// 5 impact highway + steering wheel + speed lines
{const g=newSet();box(g,10,.06,4.5,0,.03,-1.4,'#26262E');
 for(let i=0;i<5;i++)box(g,.25,.07,1.1,0,.07,-3.4+i*1.2,'#FFE600');
 const wheel=tor(g,.58,.1,.2,1.72,-1.55,'#14102a');box(g,1.08,.13,.09,.2,1.72,-1.55,'#14102a');box(g,.13,.56,.09,.2,1.44,-1.55,'#14102a');
 const hub=cyl(g,.17,.17,.14,.2,1.72,-1.5,'#FFE600',.35);hub.rotation.x=Math.PI/2;
 const diag1=box(g,.1,.52,.08,-.02,1.52,-1.55,'#14102a');diag1.rotation.z=.65;const diag2=box(g,.1,.52,.08,.42,1.52,-1.55,'#14102a');diag2.rotation.z=-.65;
 box(g,.15,.7,.15,.2,.92,-1.62,'#3A3A4A');
 const car=box(g,2.4,.65,1.1,-2.4,.55,-2.6,'#FF2E63');box(g,1.3,.55,1,-2.4,1.1,-2.6,'#7dd7ff',.4);
 cyl(g,.34,.34,.22,-3.2,.34,-2,'#14102a').rotation.x=Math.PI/2;cyl(g,.34,.34,.22,-1.6,.34,-2,'#14102a').rotation.x=Math.PI/2;
 sph(g,.2,-1.25,.62,-2,'#FFE94D',.9);}
const lines=new THREE.Group();scene.add(lines);
for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const l=box(lines,.045,1.2,.03,Math.cos(a)*3.2,2.5+Math.sin(a)*2.7,-2.4,'#ffffff',.6);l.rotation.z=a+Math.PI/2}lines.visible=false;
// 6 library calendar
{const g=newSet();box(g,7.5,5,.15,0,2.5,-3.6,'#4A3577');
 const cols=['#FF2E63','#00B4D8','#FFE600','#9BE15D','#FF8FB5'];
 for(let s=0;s<3;s++){box(g,6.8,.12,.7,0,.75+s*1.35,-3.1,'#7A4A21');
  for(let i=0;i<11;i++)box(g,.42,1.05,.55,-3+i*.6,1.32+s*1.35,-3.1,cols[(i+s)%5])}}
const cards=[];
for(let i=0;i<9;i++){const c=new THREE.Group();
 box(c,.4,.5,.035,0,0,0,'#ffffff',.12);               // lembar kalender kecil
 box(c,.4,.11,.045,0,.195,.004,'#FF2E63',.3);          // kepala merah kalender
 for(let r=0;r<3;r++)for(let col=0;col<4;col++)          // titik tanggal
  box(c,.05,.05,.045,-.13+col*.09,.06-r*.11,.006,(r*4+col===i)?'#FF2E63':'#8A93B8',.25);
 c.position.set(-2.6+i*.62,4.6,-1.7);scene.add(c);cards.push(c);c.visible=false}
// 7 office desk
{const g=newSet();box(g,7.5,5,.15,0,2.5,-3.6,'#FFF3C4');box(g,2.2,1.6,.1,-2.2,3,-3.45,'#BFE9FF',.3);
 box(g,3,.16,1.4,.9,.95,-1.9,'#B07D4F');box(g,.16,.95,1.2,-.1,.48,-1.9,'#8A5A33');box(g,.16,.95,1.2,3.1,.48,-1.9,'#8A5A33');
 box(g,.95,.65,.06,1.35,1.42,-2.1,'#14102a');box(g,.82,.52,.04,1.35,1.42,-2.05,'#7dd7ff',.7);
 cyl(g,.16,.13,.3,.45,1.18,-1.6,'#FF2E63');
 for(let i=0;i<7;i++){const p=box(g,.55,.75,.03,-1.8+i*.55,2.6+((i*37)%10)/8,-2.4,'#ffffff',.1);p.rotation.z=(i%3-1)*.5}}
// 8 bedroom night
{const g=newSet();box(g,7,5,.15,0,2.5,-3.6,'#1E3A6E');box(g,1.6,1.9,.1,2.1,3,-3.45,'#0F2148');sph(g,.42,2.35,3.45,-3.35,'#FFF6C9',.8);
 for(let i=0;i<14;i++)sph(g,.05,-3+((i*53)%60)/10,3.4+((i*29)%14)/10,-3.4,'#ffffff',.9);
 box(g,3.2,.4,1.5,-.6,.35,-1.1,'#3D5AFE');box(g,3,.28,1.4,-.6,.68,-1.1,'#7A4FD0');box(g,.7,.22,1,-1.9,.88,-1.1,'#ffffff');box(g,.18,1.3,1.5,-2.25,.85,-1.1,'#2B2A5E');
 cyl(g,.05,.05,.9,2.6,.45,-1.4,'#14102a');cone(g,.4,.5,2.6,1.15,-1.4,'#FFE94D',.7);}
// 9 rooftop sunrise
{const g=newSet();box(g,8,.5,3.4,0,.05,-2,'#C0392B');for(let i=0;i<7;i++)box(g,8,.1,.3,0,.34,-3.3+i*.45,'#E74C3C');
 const sun=new THREE.Mesh(new THREE.CircleGeometry(.95,40),basic('#FFE94D'));sun.position.set(2.7,3.4,-5.5);g.add(sun);
 tor(g,1.18,.06,2.7,3.4,-5.5,'#FFB703',.6);
 cyl(g,.13,.17,1.3,-3,.65,-2,'#7A4A21');sph(g,.95,-3,1.95,-2,'#FFB7D5');sph(g,.65,-2.35,2.4,-2,'#FF8FB5');
 box(g,1.4,1.1,.8,3.2,.55,-2.6,'#7ED6FF');box(g,1,.8,.8,-3.4,.4,-3,'#FFE600');}
// 10 sakura park
{const g=newSet();cyl(g,2.6,2.6,.06,0,.03,-.8,'#F2D8A0');
 for(const x of[-3,3]){cyl(g,.14,.19,1.7,x,.85,-2.2,'#7A4A21');sph(g,1.05,x,2.6,-2.2,'#FFB7D5');sph(g,.7,x+.6,3.15,-2.2,'#FF8FB5')}
 box(g,1.9,.12,.55,2.2,.55,-1.2,'#B07D4F');box(g,.12,.55,.5,1.45,.28,-1.2,'#8A5A33');box(g,.12,.55,.5,2.95,.28,-1.2,'#8A5A33');
 sph(g,.5,-2.4,.4,-.8,'#2FA84F');sph(g,.38,2.9,.3,-.4,'#2FA84F');}
// 11 gate day/night
{const g=newSet();box(g,2.6,4.6,.18,-1.35,2.3,-3.2,'#7ED6FF',.25);box(g,2.6,4.6,.18,1.35,2.3,-3.2,'#1E3A6E');
 const sun=new THREE.Mesh(new THREE.CircleGeometry(.6,36),basic('#FFE94D'));sun.position.set(-1.35,3.4,-3);g.add(sun);
 sph(g,.45,1.5,3.5,-3,'#FFF6C9',.8);
 box(g,.35,4.9,.35,-2.85,2.45,-3,'#FF2E63');box(g,.35,4.9,.35,2.85,2.45,-3,'#FF2E63');box(g,6,.4,.35,0,4.95,-3,'#FFE600',.3);
 cyl(g,1.7,1.7,.06,0,.03,-.8,'#FF8FB5');}
const sweats=[];for(let i=0;i<3;i++){const d=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,12),basic('#4DC9FF'));d.rotation.x=Math.PI;scene.add(d);sweats.push(d)}


// ECU props: battery bars, passing car, gauge needle, signal X
const batt=new THREE.Group();scene.add(batt);
box(batt,1.5,.62,.12,0,0,0,'#14102a');box(batt,.16,.34,.12,.84,0,0,'#14102a');
const battBars=[];for(let i=0;i<4;i++)battBars.push(box(batt,.3,.42,.14,-.52+i*.35,0,.02,'#00E676',.6));
batt.position.set(.45,2.3,-1.2);batt.visible=false;
const carPass=new THREE.Group();scene.add(carPass);
box(carPass,2.6,.7,1.1,0,.55,0,'#FF2E63');box(carPass,1.4,.6,1,0,1.15,0,'#7dd7ff',.4);
cyl(carPass,.36,.36,.24,-.85,.36,.55,'#14102a').rotation.x=Math.PI/2;cyl(carPass,.36,.36,.24,.85,.36,.55,'#14102a').rotation.x=Math.PI/2;
sph(carPass,.22,1.35,.62,.4,'#FFE94D',.9);carPass.visible=false;
const gauge=new THREE.Group();scene.add(gauge);
tor(gauge,.85,.13,0,0,0,'#14102a');cyl(gauge,.76,.76,.09,0,0,-.03,'#ffffff').rotation.x=Math.PI/2;
for(let i=0;i<7;i++){const a=Math.PI*(.85-i*.28);box(gauge,.09,.3,.05,Math.cos(a)*.58,Math.sin(a)*.58,.04,i<2?'#00E676':i<5?'#FFB703':'#FF2E63',.5).rotation.z=a-Math.PI/2}
const needle=box(gauge,.09,.68,.05,0,0,.07,'#FF2E63',.4);needle.geometry.translate(0,.26,0);
gauge.position.set(.75,2.15,-1.5);gauge.visible=false;
const sigX=new THREE.Group();scene.add(sigX);
for(let i=0;i<3;i++)tor(sigX,.28+i*.26,.045,0,0,0,'#00B4D8',.6);
const x1=box(sigX,1.5,.16,.06,0,0,.1,'#FF2E63',.6);x1.rotation.z=.7;const x2=box(sigX,1.5,.16,.06,0,0,.1,'#FF2E63',.6);x2.rotation.z=-.7;
sigX.position.set(.72,2.62,-1.3);sigX.scale.setScalar(.8);sigX.visible=false;

// technician (same approved model/fist/gait)
const heroGroup=new THREE.Group();scene.add(heroGroup);
let bones={},rest={},ready=false;window.__ready=false;
new GLTFLoader().load('technician.glb',g=>{
 g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;
   const ms=Array.isArray(o.material)?o.material:[o.material];
   const conv=ms.map(m=>new THREE.MeshToonMaterial({color:m.color?m.color.clone():new THREE.Color('#fff'),gradientMap:gradTex}));
   o.material=Array.isArray(o.material)?conv:conv[0]}
  if(o.isBone){bones[o.name]=o;rest[o.name]=o.quaternion.clone()}});
 heroGroup.add(g.scene);
 const outline=SkeletonUtils.clone(g.scene);const orig=[];g.scene.traverse(o=>{if(o.isSkinnedMesh)orig.push(o)});let oi=0;
 outline.traverse(o=>{if(o.isSkinnedMesh&&orig[oi]){o.skeleton=orig[oi].skeleton;o.bindMatrix.copy(orig[oi].bindMatrix);o.bindMatrixInverse.copy(orig[oi].bindMatrixInverse);oi++}
  if(o.isMesh){o.castShadow=o.receiveShadow=false;o.material=new THREE.MeshBasicMaterial({color:'#14102a',side:THREE.BackSide});
  o.material.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(objectNormal) * 0.014;')}}});
 heroGroup.add(outline);ready=true;window.__ready=true;
},undefined,e=>{console.log('LOAD ERR',e);window.__ready=true});
function rot(n,x=0,y=0,z=0){const b=bones[n];if(!b)return;b.quaternion.copy(rest[n]);b.rotateX(x);b.rotateY(y);b.rotateZ(z)}
function applyFists(){for(const side of['Left','Right']){const s=side==='Left'?1:-1;
 for(const f of['Index','Middle','Ring','Little']){rot(side+f+'1',0,s*1.45,0);rot(side+f+'2',0,s*1.6,0);rot(side+f+'3',0,s*1.1,0)}
 rot(side+'Thumb1',-s*.55,s*1.25,-s*1.15);rot(side+'Thumb2',0,s*1.05,0);rot(side+'Thumb3',0,s*.85,0)}}
const HIP=[[0,28],[.12,22],[.31,4],[.5,-12],[.6,-10],[.73,14],[.87,27],[1,28]];
const KNEE=[[0,5],[.12,18],[.31,8],[.5,6],[.6,40],[.73,58],[.87,34],[1,5]];
const FOOT=[[0,-12],[.1,0],[.4,0],[.5,16],[.6,34],[.73,14],[.87,-2],[1,-12]];
function curve(p,k){p=((p%1)+1)%1;for(let i=0;i<k.length-1;i++){const[a,va]=k[i],[b,vb]=k[i+1];
 if(p>=a&&p<=b){const u=(p-a)/(b-a),w=u*u*(3-2*u);return(va+(vb-va)*w)*D2R}}return k[0][1]*D2R}

// SHOTS pendekatan A: ECU/eskalasi/interaksi. t,big,sub,heroX,faceY,pose,bg,floor,camX,camY,camZ,shadow,set,heroScale,lookY,heroY
const BEATS=[
 [0,'STOP! SKIP\nVIDEO INI!','melek terus tanpa ngantuk',.15,.1,'smash','#FFD9A0','#C98A5A',.35,1.55,2.15,'#FF2E63',0,1.15,1.55,0],
 [2.2,'03.00!','alarm dihantam, tetap melek',-.25,.05,'pump','#FFD9A0','#C98A5A',-.15,1.7,2.5,'#FF2E63',0,1.1,1.65,0],
 [4.3,'SINYAL NGANTUK\nHILANG!','kebutuhan tidur tetap sama',-.55,.25,'shake','#BFE9FF','#7AC74F',-.2,1.85,2.7,'#00B4D8',1,1.05,1.7,0],
 [6.5,'BATERAI TUBUH\nTETAP TURUN','sinyalnya saja yang mati',-.75,1.05,'walk','#BFE9FF','#7AC74F',1.5,1.45,3.4,'#00B4D8',1,1,1.25,0],
 [9.63,'MAIN HAPE\nSAMPAI TERBIT','malam pertama santai saja',-.7,.3,'coffee','#23214F','#3A3566',-1.35,1.9,2.9,'#7A4FD0',2,1,1.55,0],
 [11.8,'KOPI LAGI!','matahari terbit, belum tidur',-.45,.15,'drink','#23214F','#3A3566',.15,1.75,2.45,'#FFB703',2,1.12,1.6,0],
 [13.91,'MELEK 17 JAM','refleks anjlok parah',-.25,.75,'wobble','#FFE1B0','#3E3E52',.9,1.25,3.3,'#FF7A00',3,1,1.2,0],
 [15.9,'REFLEKS\nANJLOK!','jarum masuk zona merah',-.75,.2,'shake','#FFE1B0','#3E3E52',-.15,1.8,2.6,'#FF2E63',3,1.05,1.6,0],
 [17.8,'MELEK 24 JAM!','',-.45,.1,'impact','#FF5A5A','#26262E',-.05,1.68,3.45,'#14102a',4,1.05,1.5,0],
 [19.8,'SETARA DILARANG\nMENYETIR!','',-.45,.05,'nod','#FF5A5A','#26262E',-.05,1.72,3.45,'#14102a',4,1.05,1.52,0],
 [21.83,'264 JAM','',-.35,.35,'buried','#D8C7FF','#6B4FA1',.1,1.7,3.35,'#7A4FD0',5,1,1.3,-.28],
 [24.6,'11 HARI PENUH!','Randy Gardner, 1964',-.4,.15,'jump','#D8C7FF','#6B4FA1',.5,1.5,3.8,'#7A4FD0',5,1,1.3,0],
 [27.35,'BERHENTI\nDI 65','lupa tugas hitung mundurnya',-.6,.1,'shake','#FFF3C4','#D9B380',-.1,1.85,2.45,'#FFB703',6,1.12,1.65,0],
 [29.4,'65... 65... 65','otaknya macet di angka itu',-.5,.3,'faceplant','#FFF3C4','#D9B380',.7,1.35,2.9,'#FFB703',6,1,1.05,-.15],
  [31.1,'TIDUR 14 JAM\n46 MENIT','sekali jalan, tanpa bangun',-1.35,.15,'lie','#16295C','#24365E',.35,1.45,3.6,'#3D5AFE',7,1.05,1.0,0],
 [34.71,'KANTUK = ALARM','baterai tubuh penuh lagi',-.35,.05,'stretch','#FFC7D9','#C0392B',-.1,1.75,2.6,'#FF8FB5',8,1.1,1.6,0],
 [37.2,'7-9 JAM','kebutuhan dewasa tetap segitu',-.3,.1,'jump','#FFC7D9','#C0392B',-.7,1.15,4.6,'#FF8FB5',8,1,1.35,0],
 [40,'KAMU TIDUR\nJAM BERAPA?','tulis di komentar',0,0,'point','#C8F2C8','#58C24A',.35,1.75,2.55,'#2FA84F',9,1.15,1.65,0],
 [43.3,'SEHARI JADI\n48 JAM?','episode berikutnya',-.3,.55,'walk','#FFE600','#58C24A',1.2,1.5,3.9,'#FF2E63',10,1,1.3,0],
 [45.6,'48 JAM?','alarm berikutnya menunggu',.15,.1,'smash','#FFD9A0','#C98A5A',.35,1.55,2.15,'#FF2E63',0,1.15,1.55,0],
];
const bigEl=document.getElementById('big'),subEl=document.getElementById('sub');
function beatAt(t){let b=BEATS[0],i=0;BEATS.forEach((x,j)=>{if(t>=x[0]){b=x;i=j}});return[b,i]}
function update(t){
 const[beat,bi]=beatAt(t),bt=t-beat[0];
 bigEl.innerText=beat[1];subEl.innerText='';subEl.style.display='none'; // pill catatan aksi storyboard DIHAPUS dari render (acc deaji 2026-12-18 09:45)
 bigEl.style.textShadow=`5px 5px 0 ${beat[11]},-2px -2px 0 #14102a,2px -2px 0 #14102a,-2px 2px 0 #14102a`;
 const pop=1+.18*Math.exp(-bt*7);bigEl.style.transform=`scale(${pop}) rotate(${-1.5*Math.exp(-bt*5)}deg)`;bigEl.style.transformOrigin='left top';
 scene.background.set(beat[6]);floor.material=mat(beat[7]);
 sets.forEach((g,i)=>g.visible=i===beat[12]);
 clouds.forEach((cl,i)=>{cl.visible=[1,8,9,10].includes(beat[12]);cl.position.x=-5+i*2+Math.sin(t*.15+i)*.4});
 points.visible=[1,8,9].includes(beat[12]);points.rotation.y=t*.04;points.position.y=-((t*.35)%1.2);
 lines.visible=bi===8||bi===9;lines.rotation.z=t*.18;lines.scale.setScalar(1+.12*Math.sin(t*22));
 cards.forEach((c,i)=>{c.visible=bi===10||bi===11;const lt=ss(21.9+i*.16,22.85+i*.16,t);
  // mendarat sebagai tumpukan di KIRI/KANAN kaki teknisi (x hero -.35), tidak menutup badan
  const side=i%2?1:-1,col=Math.floor(i/2)%2,row=Math.floor(i/4);
  const tx=-.35+side*(.78+col*.42),ty=.34+row*.3;
  c.position.set(lerp(tx+(side*.5),tx,lt),lerp(4.6,ty,lt),-1.0);c.rotation.z=lt*(i%2?.28:-.22)});
 sweats.forEach((d,i)=>{const on=bi===6||bi===7||bi===8;d.visible=on;
  if(on){const a=t*5+i*2.1;d.position.set(beat[3]+Math.sin(a)*.36,2+Math.cos(a*1.3)*.18,.8);d.rotation.z=Math.sin(a)*.5}});
 batt.visible=bi===3||bi===15;const bl=bi===15?4:Math.max(1,4-Math.floor(bt*1.4));
 battBars.forEach((b,i)=>{b.visible=i<bl;b.material=mat(bi===15?'#00E676':i<2?'#FF2E63':'#FFB703',.6)});
 sigX.visible=bi===2;sigX.rotation.z=Math.sin(t*6)*.06;
 gauge.visible=bi===7;needle.rotation.z=lerp(2.2,-2.2,ss(15.9,17.4,t));
 carPass.visible=bi===6;if(bi===6){const cp=ss(14.6,15.7,t);carPass.position.set(lerp(-4.5,4.5,cp),0,.9);carPass.rotation.y=0}
 if(!ready)return;
 for(const n in bones)bones[n].quaternion.copy(rest[n]);
 const pose=beat[5];
 const walkAmp=pose==='walk'?1:pose==='tired'?.65:pose==='wobble'?.8:0;
 const phase=t/(pose==='tired'?1.5:1.14);
 const leg=(side,p)=>{const hip=curve(p,HIP)*walkAmp,knee=curve(p,KNEE)*walkAmp+.05*(1-walkAmp);
  rot(side+'UpperLeg',-hip);rot(side+'LowerLeg',knee);
  rot(side+'Foot',curve(p,FOOT)*walkAmp-(-hip+knee),side==='Left'?-.57:.57,0);return hip};
 const hipL=leg('Left',phase),hipR=leg('Right',phase+.5);
 const bob=Math.abs(Math.sin(phase*Math.PI*2))*.035*walkAmp;
 const jump=pose==='jump'?Math.abs(Math.sin(bt*3.4))*.34:0;
 const wob=pose==='wobble'?Math.sin(t*3.2)*.1:0;
 rot('Hips',pose==='tired'?.16:.05*walkAmp,-.1*Math.cos(phase*Math.PI*2)*walkAmp,wob);
 rot('Spine',pose==='faceplant'?.75:pose==='buried'?.35:pose==='impact'?.22:pose==='shake'||pose==='tired'?.2:.04,pose==='shake'?Math.sin(t*7)*.16:0,wob*.6);
 rot('Head',pose==='nod'?.45+Math.sin(t*4.5)*.28:pose==='faceplant'?.7:pose==='coffee'?.38:pose==='impact'||pose==='shake'||pose==='tired'?.32:-.05,pose==='shake'?Math.sin(t*7)*.3:0,wob);
 const arm=(side,px,pz,pe,py=0)=>{const b=bones[side+'UpperArm'];if(!b)return;
  b.quaternion.copy(rest[side+'UpperArm']);b.rotateZ(pz);b.rotateX(px);
  const lb=bones[side+'LowerArm'];lb.quaternion.copy(rest[side+'LowerArm']);lb.rotateY(py);
  lb.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pe))};
 const osc=Math.sin(t*Math.PI*3.2)*.16;
 if(pose==='smash'){arm('Left',-.15,-1.38,-.85,-.5);arm('Right',-2.5+Math.sin(Math.min(bt*5,Math.PI))*.9,.15,-.1,2.0)}
 else if(pose==='drink'){arm('Left',-.3,-1.2,-.6,-.5);arm('Right',-1.15,.55,-2.15,1.5)}
 else if(pose==='stretch'){arm('Left',-2.35,-.45,-.2,-.5);arm('Right',-2.35,.45,-.2,2.0)}
 else if(pose==='buried'||pose==='faceplant'){arm('Left',-.9,-1.5,-.3);arm('Right',-.9,1.5,-.3)}
 else if(pose==='nod'){arm('Left',-.85,-.8,-1.2,-.6);arm('Right',-.85,.8,-1.2,1.4)}
 else if(pose==='pump'||pose==='jump'){arm('Left',-.15,-1.38,-.85,-.5);arm('Right',-1.95+osc,.22,-.12,2.0)}
 else if(pose==='impact'){arm('Left',-.2,-1.35,-.8,-.4);arm('Right',-1.55,.1,-.08,1.9)}
 else if(pose==='coffee'){arm('Left',-.85,-.7,-1.5,-.7);arm('Right',-.65,.95,-1.15,1.2)}
 else if(pose==='point'){arm('Left',-.15,-1.38,-.85,-.5);arm('Right',-1.45,.35,-.1,1.85)}
 else if(pose==='wave'){arm('Left',-.15,-1.38,-.85,-.5);arm('Right',-2.25+Math.sin(t*7)*.35,.3,-.15,2.0)}
 else if(pose==='shake'){arm('Left',-1.5,-.55,-1.9,-.6);arm('Right',-1.5,.55,-1.9,1.4)}
 else if(pose==='lie'){arm('Left',-.2,-1.05,-.3);arm('Right',-.2,1.05,-.3)}
 else{arm('Left',-hipR*.75,-1.18,-.5);arm('Right',-hipL*.75,1.18,-.5)}
 applyFists();
 const lie=pose==='lie'?ss(31.1,31.9,t)*(1-ss(33.9,34.7,t)):0;
 const zig=pose==='wobble'?Math.sin(t*2.4)*.35:0;
 const squash=pose==='faceplant'?1-.16*Math.sin(Math.min(bt*6,Math.PI)):pose==='smash'?1-.08*Math.sin(Math.min(bt*5,Math.PI)):1;
 heroGroup.scale.set(beat[13]/Math.sqrt(squash),beat[13]*squash,beat[13]);
 heroGroup.position.set(beat[3]+zig,bob+jump+lie*.78+beat[15],.35);
 heroGroup.quaternion.setFromEuler(new THREE.Euler(0,beat[4],0))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,-lie*Math.PI/2)));
 const push=1-.09*ss(beat[0],beat[0]+3,t);
 const shake=(bi===8&&bt<.6)||(bi===0&&bt<.35)?Math.sin(t*90)*.05:0;
 camera.position.set(beat[8]+Math.sin(t*.3)*.18+shake,beat[9],beat[10]*push);
 camera.lookAt(beat[3]*.35,beat[14],.1);
 camera.rotation.z+=pose==='wobble'?.06:bi===12?-.05:0;
}
const TOFF=parseFloat(new URLSearchParams(location.search).get('toff')||'0');
window.__recordFrame=t=>{update(t+TOFF);renderer.render(scene,camera)};
update(0);renderer.render(scene,camera);
(function loop(){requestAnimationFrame(loop);if(!window.__record){update(performance.now()/1000%TOTAL);renderer.render(scene,camera)}})();
