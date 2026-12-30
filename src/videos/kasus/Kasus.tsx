import React, {useEffect,useMemo,useState} from "react";
import * as THREE from "three";
import {AbsoluteFill,continueRender,delayRender,interpolate,useCurrentFrame,useVideoConfig,staticFile} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
export const KASUS_TOTAL=2700;
const clamp={extrapolateLeft:"clamp" as const,extrapolateRight:"clamp" as const};
const seg=(f:number,a:number,b:number)=>interpolate(f,[a,b],[0,1],clamp);
// --- procedural canvas textures (no external assets) ---
type TexKind="asphalt"|"tile"|"wall"|"grass"|"wood"|"concrete";
const texCache:Record<string,THREE.CanvasTexture>={};
function makeTex(kind:TexKind):THREE.CanvasTexture{
 if(texCache[kind])return texCache[kind];
 const S=256,cv=document.createElement("canvas");cv.width=cv.height=S;const g=cv.getContext("2d")!;
 let seed=kind.length*7919+13;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
 if(kind==="asphalt"){g.fillStyle="#3a3f46";g.fillRect(0,0,S,S);for(let i=0;i<9000;i++){const v=40+rnd()*70;g.fillStyle=`rgb(${v},${v+3},${v+8})`;g.fillRect(rnd()*S,rnd()*S,1.6,1.6);}for(let i=0;i<14;i++){g.fillStyle="rgba(20,22,26,.35)";g.beginPath();g.ellipse(rnd()*S,rnd()*S,10+rnd()*26,5+rnd()*12,rnd()*3,0,7);g.fill();}}
 else if(kind==="grass"){g.fillStyle="#6fae4e";g.fillRect(0,0,S,S);for(let i=0;i<7000;i++){const x=rnd()*S,y=rnd()*S;g.strokeStyle=`rgb(${60+rnd()*50},${130+rnd()*70},${45+rnd()*40})`;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*3,y-3-rnd()*5);g.stroke();}for(let i=0;i<10;i++){g.fillStyle="rgba(120,95,55,.25)";g.beginPath();g.ellipse(rnd()*S,rnd()*S,8+rnd()*18,4+rnd()*8,0,0,7);g.fill();}}
 else if(kind==="tile"){g.fillStyle="#9c4a2e";g.fillRect(0,0,S,S);const rh=32,rw=32;for(let y=0;y<S/rh;y++)for(let x=-1;x<S/rw+1;x++){const ox=(y%2)*rw/2,px=x*rw+ox,py=y*rh;const gr=g.createLinearGradient(px,py,px+rw,py);gr.addColorStop(0,"#7e3a24");gr.addColorStop(.5,"#c05f36");gr.addColorStop(1,"#7e3a24");g.fillStyle=gr;g.beginPath();g.arc(px+rw/2,py+rh,rw/2,Math.PI,0);g.fill();g.strokeStyle="rgba(60,25,15,.55)";g.stroke();g.fillStyle="rgba(0,0,0,.28)";g.fillRect(px,py+rh-3,rw,3);}}
 else if(kind==="wall"){g.fillStyle="#e8e0d0";g.fillRect(0,0,S,S);for(let i=0;i<5000;i++){const v=205+rnd()*40;g.fillStyle=`rgba(${v},${v-8},${v-30},.5)`;g.fillRect(rnd()*S,rnd()*S,2,2);}g.strokeStyle="rgba(150,135,110,.35)";g.lineWidth=1;for(let y=0;y<=S;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(S,y);g.stroke();}for(let i=0;i<8;i++){g.fillStyle="rgba(160,145,120,.16)";g.beginPath();g.ellipse(rnd()*S,rnd()*S,14+rnd()*30,8+rnd()*16,0,0,7);g.fill();}}
 else if(kind==="wood"){g.fillStyle="#8a5a34";g.fillRect(0,0,S,S);for(let x=0;x<S;x+=42){g.fillStyle="rgba(60,35,18,.65)";g.fillRect(x,0,2,S);for(let i=0;i<26;i++){g.strokeStyle=`rgba(${90+rnd()*60},${55+rnd()*35},25,.55)`;g.beginPath();const gx=x+3+rnd()*37;g.moveTo(gx,0);g.bezierCurveTo(gx+(rnd()-.5)*6,S/3,gx+(rnd()-.5)*6,2*S/3,gx,S);g.stroke();}}}
 else{g.fillStyle="#b5ab98";g.fillRect(0,0,S,S);for(let i=0;i<6000;i++){const v=150+rnd()*60;g.fillStyle=`rgb(${v},${v-6},${v-22})`;g.fillRect(rnd()*S,rnd()*S,1.8,1.8);}g.strokeStyle="rgba(110,100,85,.6)";g.lineWidth=2;g.strokeRect(0,0,S,S);}
 const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;texCache[kind]=t;return t;
}
const mat=(c:string,tex?:TexKind,rx=1,ry=1)=>{if(!tex)return new THREE.MeshLambertMaterial({color:c});const t=makeTex(tex).clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshLambertMaterial({color:c,map:t});};
function box(p:THREE.Object3D,w:number,h:number,d:number,c:string,x:number,y:number,z:number,ry=0,tex?:TexKind){const rep=Math.max(1,Math.round(Math.max(w,d)/1.6));const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,tex,rep,Math.max(1,Math.round(h/1.6))));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
function cyl(p:THREE.Object3D,r:number,h:number,c:string,x:number,y:number,z:number,tex?:TexKind){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),mat(c,tex,2,2));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;}
function roof(p:THREE.Object3D,w:number,d:number,c:string,x:number,y:number,z:number){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,w*0.32);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.4,uv.getY(i)*1.4);const m=new THREE.Mesh(g,mat(c,"tile",3,3));m.position.set(x,y,z-d/2);m.castShadow=true;p.add(m);return m;}
function house(p:THREE.Object3D,x:number,z:number,w:number,d:number,h:number,body:string,rc:string,ry=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;p.add(g);box(g,w,h,d,body,0,h/2,0,0,"wall");roof(g,w+0.6,d+0.6,rc,0,h,0);for(let i=-1;i<=1;i++)box(g,0.7,0.9,0.08,"#ffe9a8",i*w/3.2,h*0.55,d/2+0.05);box(g,0.8,1.6,0.08,"#a9744a",0,0.8,d/2+0.05,0,"wood");return g;}
function tree(p:THREE.Object3D,x:number,z:number,s=1){cyl(p,0.12*s,1.4*s,"#a9744a",x,0.7*s,z,"wood");const m=new THREE.Mesh(new THREE.SphereGeometry(0.9*s,14,10),mat("#7cc465","grass",3,3));m.position.set(x,1.9*s,z);m.castShadow=true;p.add(m);}
function person(p:THREE.Object3D,x:number,z:number,c:string){const g=new THREE.Group();g.position.set(x,0,z);p.add(g);cyl(g,0.16,0.75,c,0,0.55,0);const h=new THREE.Mesh(new THREE.SphereGeometry(0.18,12,10),mat("#f2c49b"));h.position.y=1.1;g.add(h);return g;}
function motor(p:THREE.Object3D,x:number,z:number,c:string,ry=0){const g=new THREE.Group();g.position.set(x,0.35,z);g.rotation.y=ry;p.add(g);box(g,1.5,0.35,0.4,c,0,0.25,0);box(g,0.5,0.5,0.38,"#222222",-0.2,0.55,0);for(const dx of[-0.55,0.55]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.32,0.12,16),mat("#1a1a1a"));w.rotation.x=Math.PI/2;w.position.set(dx,-0.05,0);g.add(w);}return g;}

function build(){
 const root=new THREE.Group();
 // environment open world
 const ground=box(root,70,0.2,70,"#a8d88a",0,-0.1,-6,0,"grass");
 box(root,34,0.12,5,"#9aa0a8",0,0.02,13.5,0,"asphalt"); // gang road front z+
 for(let x=-15;x<=15;x+=3)box(root,1.4,0.04,0.22,"#f5f5f5",x,0.1,13.5);
 box(root,34,0.1,1.2,"#cfc6b4",0,0.03,10.6,0,"concrete");
 // neighbor houses
 const cols=["#f2d5a0","#cfe3f5","#f5c6c6","#d9ecc2","#e8d8f5"];
 for(let i=0;i<5;i++){house(root,-8.5,8-i*6,6,5,3.2,cols[i%5],"#b5542d",Math.PI/2);house(root,8.5,8-i*6,6,5,3.4,cols[(i+2)%5],"#8a4a3a",-Math.PI/2);}
 house(root,-6,-18,7,5,3.4,"#f2d5a0","#b5542d");house(root,6,-18,7,5,3.2,"#cfe3f5","#8a4a3a");
 for(const [x,z] of [[-5,11],[5.5,11],[-5.5,-4],[5.5,-8],[-5,-14],[5,-15]] as const)tree(root,x,z,1.1);
 // poles + lamps
 const lamps:THREE.Mesh[]=[];
 for(const x of[-10,0,10]){cyl(root,0.09,5.5,"#a9744a",x,2.75,10.8,"wood");const l=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),new THREE.MeshBasicMaterial({color:"#fff2b0"}));l.position.set(x,5.4,10.4);root.add(l);lamps.push(l);}
 motor(root,-4.5,12.2,"#d94f30",0.2);motor(root,4.8,12.4,"#3f6fb5",-0.15);
 const moving=motor(root,-14,14.6,"#2ea36b",0);
 const people=[person(root,-3,10.2,"#e74c3c"),person(root,3.4,10.3,"#3498db"),person(root,5.8,8,"#f39c12")];
 // hero plot 3 wide (x -1.5..1.5) x 20 deep (z 10..-10)
 box(root,3.4,0.18,20.4,"#e2d4b4",0,0.09,0,0,"concrete");
 const zones:THREE.Group[]=[];
 const zone=(buildFn:(g:THREE.Group)=>void)=>{const g=new THREE.Group();root.add(g);buildFn(g);zones.push(g);return g;};
 // corridor strip
 const corridor=zone(g=>{box(g,0.9,0.14,14,"#ffe27a",1.05,0.22,-1,0,"concrete");});
 // warung front z 10..7
 const warung=zone(g=>{box(g,3,2.8,3,"#fff3d6",0,1.4,8.5,0,"wall");roof(g,3.6,3.6,"#c0392b",0,2.8,8.5);box(g,2.6,1.1,0.1,"#7fd4e8",0,1.5,10.05);box(g,3.2,0.15,1,"#e67e22",0,2.35,10.4);for(let i=0;i<4;i++)box(g,0.4,0.5,0.4,cols[i],-1+i*0.65,0.85,10.25);});
 const kos=(z:number,y=0)=>zone(g=>{box(g,2.1,2.6,3,"#eaf2ff",-0.45,y+1.3,z,0,"wall");box(g,0.7,0.8,0.08,"#ffe9a8",-0.45,y+1.6,z+1.55);box(g,1.4,0.5,2,"#8ecae6",-0.45,y+0.45,z);box(g,0.9,1,0.9,"#bfe3ea",-1,y+0.5,z-0.9);});
 const kos1=kos(5.5),kos2=kos(2.5);
 const dapur=zone(g=>{box(g,2.1,2.6,2,"#ffe8cc",-0.45,1.3,-0.5,0,"wall");box(g,1.6,0.8,0.6,"#95a5a6",-0.45,0.5,0.1);const beam=box(g,1.2,5,1.2,"#fff7ae",-0.45,4,-0.5);(beam.material as THREE.Material).transparent=true;(beam.material as THREE.MeshLambertMaterial).opacity=0.35;});
 const kos3=kos(-3.5),kos4=kos(-6.5);
 const taman=zone(g=>{box(g,3,0.15,3,"#8fd07a",0,0.2,-8.5,0,"grass");tree(g,-0.8,-9,0.9);cyl(g,0.7,0.15,"#5dade2",0.7,0.3,-8.2);for(let i=0;i<6;i++)box(g,0.9,0.18,0.45,"#c08a58",1.05,0.3+i*0.45,-9.6+i*0.42,0,"wood");});
 const atas=zone(g=>{box(g,3,2.6,3,"#fdebd0",0,4.1,8.5,0,"wall");roof(g,3.6,3.6,"#935116",0,5.4,8.5);box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,5.5,0,"wall");box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,2.5,0,"wall");box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,-3.5,0,"wall");box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,-6.5,0,"wall");box(g,3,0.15,3,"#d5c6a0",0,2.95,-8.5);for(let i=0;i<3;i++)box(g,0.7,0.9,0.05,cols[i],-0.8+i*0.8,3.7,-8.5);});
 // side cutaway wall (right) fades during denah beats
 const wall=new THREE.Group();root.add(wall);box(wall,0.15,5.6,20,"#f7e8c9",1.55,2.8,0,0,"wall");
 return {root,zones,corridor,warung,kos1,kos2,dapur,kos3,kos4,taman,atas,wall,moving,people,lamps,ground};
}
const LABELS:[string,number,number][]=[["WARUNG + 6 KOS + RUMAH",0,300],["3×20 METER",300,600],["KORIDOR 0,9 M",600,900],["WARUNG 3×3",900,1200],["KOS PETAK 2,1×3",1200,1500],["SUMUR CAHAYA",1500,1800],["SISA JADI TAMAN",1800,2100],["RUMAH DI ATAS",2100,2400],["TANAHMU BERAPA × BERAPA?",2400,2700]];
const Inner:React.FC=()=>{const f=useCurrentFrame();const {scene}=useThree();const w=useMemo(build,[]);
 const hemi=useMemo(()=>new THREE.HemisphereLight(0xffffff,0x88aa66,1.15),[]);
 const sun=useMemo(()=>{const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(18,30,14);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.camera.left=-30;d.shadow.camera.right=30;d.shadow.camera.top=30;d.shadow.camera.bottom=-30;return d;},[]);
 useMemo(()=>{scene.add(hemi);scene.add(sun);scene.background=new THREE.Color("#a8cdf0");},[scene,hemi,sun]);
 // growth schedule; beat1 result held, beat2 empty, then build
 const show=(g:THREE.Group,a:number)=>{let s:number;if(f<300)s=1;else if(f<600)s=1-seg(f,330,430);else s=seg(f,a,a+180);g.visible=s>0.02;g.scale.y=Math.max(0.02,s);};
 show(w.corridor,600);show(w.warung,900);show(w.kos1,1200);show(w.kos2,1280);show(w.dapur,1500);show(w.kos3,1800);show(w.kos4,1880);show(w.taman,1960);show(w.atas,2100);
 // cutaway wall: visible exterior beats, hidden denah 600-2100
 const wallS=f<600?1:f<2100?1-seg(f,600,700):seg(f,2100,2250);w.wall.visible=wallS>0.02;w.wall.scale.y=Math.max(0.02,wallS);
 // moving motor loop on road, people bob
 w.moving.position.x=-16+((f*0.045)%32);w.people.forEach((p,i)=>{p.position.y=Math.abs(Math.sin(f/9+i))*0.06;});
 // night last beat
 const night=seg(f,2400,2580);scene.background=new THREE.Color().lerpColors(new THREE.Color("#a8cdf0"),new THREE.Color("#16264d"),night);hemi.intensity=1.15-night*0.65;sun.intensity=2.2-night*1.8;
 // camera 3 heights
 const cam=useThree(s=>s.camera) as THREE.PerspectiveCamera;
 let pos:THREE.Vector3,tgt=new THREE.Vector3(0,1.5,0);
 if(f<300){const a=f/300*Math.PI*0.5;pos=new THREE.Vector3(Math.sin(a)*26,20,Math.cos(a)*26+6);}
 else if(f<600){pos=new THREE.Vector3(20,24,24);}
 else if(f<900){pos=new THREE.Vector3(0,3.2,26);tgt.set(0,2,8);} // facade street level
 else if(f<2100){const a=0.7+ (f-900)/1200*0.5;pos=new THREE.Vector3(Math.sin(a)*27,25,Math.cos(a)*27);} // denah atas
 else{const a=1.2+(f-2100)/600*0.8;pos=new THREE.Vector3(Math.sin(a)*25,16,Math.cos(a)*25+4);}
 cam.position.lerp(pos,0.08);if(f===0)cam.position.copy(pos);cam.lookAt(tgt);
 return <primitive object={w.root} dispose={null}/>;};
export const KasusVideo:React.FC=()=>{const f=useCurrentFrame();const {width,height}=useVideoConfig();const [ready,setReady]=useState(false);const [h]=useState(()=>delayRender("kasus font"));
 useEffect(()=>{const face=new FontFace("Baloo2",`url(${staticFile("fonts/baloo2-700.woff2")})`,{weight:"700"});face.load().then(()=>{(document as any).fonts.add(face);setReady(true);continueRender(h);}).catch(()=>{setReady(true);continueRender(h);});},[h]);
 if(!ready)return null;const lab=LABELS.find(l=>f>=l[1]&&f<l[2]);
 return <AbsoluteFill style={{background:"#a8cdf0"}}><ThreeCanvas width={width} height={height} shadows="soft" gl={{antialias:true}} camera={{fov:42,near:0.2,far:300,position:[20,20,28]}}><Inner/></ThreeCanvas>
 {lab?<AbsoluteFill style={{justifyContent:"flex-start",alignItems:"center",padding:"46px 24px 0"}}><div style={{fontFamily:"Baloo2,sans-serif",fontSize:34,color:"#fff",background:"rgba(16,24,40,.92)",border:"3px solid #ffd93b",borderRadius:999,padding:"6px 26px"}}>{lab[0]}</div></AbsoluteFill>:null}</AbsoluteFill>;};
