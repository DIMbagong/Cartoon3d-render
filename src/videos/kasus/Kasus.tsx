import React, {useEffect,useMemo,useState} from "react";
import * as THREE from "three";
import {AbsoluteFill,continueRender,delayRender,interpolate,useCurrentFrame,useVideoConfig,staticFile} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
export const KASUS_TOTAL=2700;
const clamp={extrapolateLeft:"clamp" as const,extrapolateRight:"clamp" as const};
const seg=(f:number,a:number,b:number)=>interpolate(f,[a,b],[0,1],clamp);
const mat=(c:string)=>new THREE.MeshLambertMaterial({color:c});
function box(p:THREE.Object3D,w:number,h:number,d:number,c:string,x:number,y:number,z:number,ry=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
function cyl(p:THREE.Object3D,r:number,h:number,c:string,x:number,y:number,z:number){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),mat(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;}
function roof(p:THREE.Object3D,w:number,d:number,c:string,x:number,y:number,z:number){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,w*0.32);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z-d/2);m.castShadow=true;p.add(m);return m;}
function house(p:THREE.Object3D,x:number,z:number,w:number,d:number,h:number,body:string,rc:string,ry=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;p.add(g);box(g,w,h,d,body,0,h/2,0);roof(g,w+0.6,d+0.6,rc,0,h,0);for(let i=-1;i<=1;i++)box(g,0.7,0.9,0.08,"#ffe9a8",i*w/3.2,h*0.55,d/2+0.05);box(g,0.8,1.6,0.08,"#6b4a2f",0,0.8,d/2+0.05);return g;}
function tree(p:THREE.Object3D,x:number,z:number,s=1){cyl(p,0.12*s,1.4*s,"#6b4a2f",x,0.7*s,z);const m=new THREE.Mesh(new THREE.SphereGeometry(0.9*s,14,10),mat("#3e9e4f"));m.position.set(x,1.9*s,z);m.castShadow=true;p.add(m);}
function person(p:THREE.Object3D,x:number,z:number,c:string){const g=new THREE.Group();g.position.set(x,0,z);p.add(g);cyl(g,0.16,0.75,c,0,0.55,0);const h=new THREE.Mesh(new THREE.SphereGeometry(0.18,12,10),mat("#f2c49b"));h.position.y=1.1;g.add(h);return g;}
function motor(p:THREE.Object3D,x:number,z:number,c:string,ry=0){const g=new THREE.Group();g.position.set(x,0.35,z);g.rotation.y=ry;p.add(g);box(g,1.5,0.35,0.4,c,0,0.25,0);box(g,0.5,0.5,0.38,"#222222",-0.2,0.55,0);for(const dx of[-0.55,0.55]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.32,0.12,16),mat("#1a1a1a"));w.rotation.x=Math.PI/2;w.position.set(dx,-0.05,0);g.add(w);}return g;}

function build(){
 const root=new THREE.Group();
 // environment open world
 const ground=box(root,70,0.2,70,"#7fbf5a",0,-0.1,-6);
 box(root,34,0.12,5,"#3c4148",0,0.02,13.5); // gang road front z+
 for(let x=-15;x<=15;x+=3)box(root,1.4,0.04,0.22,"#f5f5f5",x,0.1,13.5);
 box(root,34,0.1,1.2,"#b8b0a0",0,0.03,10.6);
 // neighbor houses
 const cols=["#f2d5a0","#cfe3f5","#f5c6c6","#d9ecc2","#e8d8f5"];
 for(let i=0;i<5;i++){house(root,-8.5,8-i*6,6,5,3.2,cols[i%5],"#b5542d",Math.PI/2);house(root,8.5,8-i*6,6,5,3.4,cols[(i+2)%5],"#8a4a3a",-Math.PI/2);}
 house(root,-6,-18,7,5,3.4,"#f2d5a0","#b5542d");house(root,6,-18,7,5,3.2,"#cfe3f5","#8a4a3a");
 for(const [x,z] of [[-5,11],[5.5,11],[-5.5,-4],[5.5,-8],[-5,-14],[5,-15]] as const)tree(root,x,z,1.1);
 // poles + lamps
 const lamps:THREE.Mesh[]=[];
 for(const x of[-10,0,10]){cyl(root,0.09,5.5,"#5a4632",x,2.75,10.8);const l=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),new THREE.MeshBasicMaterial({color:"#fff2b0"}));l.position.set(x,5.4,10.4);root.add(l);lamps.push(l);}
 motor(root,-4.5,12.2,"#d94f30",0.2);motor(root,4.8,12.4,"#3f6fb5",-0.15);
 const moving=motor(root,-14,14.6,"#2ea36b",0);
 const people=[person(root,-3,10.2,"#e74c3c"),person(root,3.4,10.3,"#3498db"),person(root,5.8,8,"#f39c12")];
 // hero plot 3 wide (x -1.5..1.5) x 20 deep (z 10..-10)
 box(root,3.4,0.18,20.4,"#d9c9a3",0,0.09,0);
 const zones:THREE.Group[]=[];
 const zone=(buildFn:(g:THREE.Group)=>void)=>{const g=new THREE.Group();root.add(g);buildFn(g);zones.push(g);return g;};
 // corridor strip
 const corridor=zone(g=>{box(g,0.9,0.14,14,"#ffd93b",1.05,0.22,-1);});
 // warung front z 10..7
 const warung=zone(g=>{box(g,3,2.8,3,"#fff3d6",0,1.4,8.5);roof(g,3.6,3.6,"#c0392b",0,2.8,8.5);box(g,2.6,1.1,0.1,"#7fd4e8",0,1.5,10.05);box(g,3.2,0.15,1,"#e67e22",0,2.35,10.4);for(let i=0;i<4;i++)box(g,0.4,0.5,0.4,cols[i],-1+i*0.65,0.85,10.25);});
 const kos=(z:number,y=0)=>zone(g=>{box(g,2.1,2.6,3,"#eaf2ff",-0.45,y+1.3,z);box(g,0.7,0.8,0.08,"#ffe9a8",-0.45,y+1.6,z+1.55);box(g,1.4,0.5,2,"#8ecae6",-0.45,y+0.45,z);box(g,0.9,1,0.9,"#bfe3ea",-1,y+0.5,z-0.9);});
 const kos1=kos(5.5),kos2=kos(2.5);
 const dapur=zone(g=>{box(g,2.1,2.6,2,"#ffe8cc",-0.45,1.3,-0.5);box(g,1.6,0.8,0.6,"#95a5a6",-0.45,0.5,0.1);const beam=box(g,1.2,5,1.2,"#fff7ae",-0.45,4,-0.5);(beam.material as THREE.Material).transparent=true;(beam.material as THREE.MeshLambertMaterial).opacity=0.35;});
 const kos3=kos(-3.5),kos4=kos(-6.5);
 const taman=zone(g=>{box(g,3,0.15,3,"#58b368",0,0.2,-8.5);tree(g,-0.8,-9,0.9);cyl(g,0.7,0.15,"#5dade2",0.7,0.3,-8.2);for(let i=0;i<6;i++)box(g,0.9,0.18,0.45,"#a67c52",1.05,0.3+i*0.45,-9.6+i*0.42);});
 const atas=zone(g=>{box(g,3,2.6,3,"#fdebd0",0,4.1,8.5);roof(g,3.6,3.6,"#935116",0,5.4,8.5);box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,5.5);box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,2.5);box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,-3.5);box(g,2.1,2.6,3,"#eaf2ff",-0.45,4.1,-6.5);box(g,3,0.15,3,"#d5c6a0",0,2.95,-8.5);for(let i=0;i<3;i++)box(g,0.7,0.9,0.05,cols[i],-0.8+i*0.8,3.7,-8.5);});
 // side cutaway wall (right) fades during denah beats
 const wall=new THREE.Group();root.add(wall);box(wall,0.15,5.6,20,"#f7e8c9",1.55,2.8,0);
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
