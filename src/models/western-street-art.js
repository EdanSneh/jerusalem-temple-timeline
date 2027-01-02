// Small original geometric studies of photographed contemporary artifacts.
// Named route references and uncertainty are documented in research/ten-west-old-city-streets.md.
// Dimensions are estimates at walking scale, not a surveyed replica.
import * as T from 'three';
import { masonryTexture } from '../textures/stone-textures.js';

let stone,cut;
const iron=new T.MeshStandardMaterial({color:0x353c39,roughness:.66,metalness:.35});
const brass=new T.MeshStandardMaterial({color:0xa0834b,roughness:.7,metalness:.2});
const cream=new T.MeshStandardMaterial({color:0xe5d8ba,roughness:.92});
const shade=new T.MeshStandardMaterial({color:0x2f2a21,roughness:.98});
const wooden=new T.MeshStandardMaterial({color:0x624126,roughness:.86});
const ivory=new T.MeshStandardMaterial({color:0xe6e1d6,roughness:.88});
const white=new T.MeshStandardMaterial({color:0xece9de,roughness:.85});
const black=new T.MeshStandardMaterial({color:0x353b3e,roughness:.83});
const red=new T.MeshStandardMaterial({color:0xac4033,roughness:.95});
const blue=new T.MeshStandardMaterial({color:0x304b75,roughness:.85});
const green=new T.MeshStandardMaterial({color:0x4d6538,roughness:.95});
const leaf=new T.MeshStandardMaterial({color:0x42703d,roughness:.93});
const lamp=new T.MeshStandardMaterial({color:0xe7d4a3,emissive:0x876b34,emissiveIntensity:.09,roughness:.7});
const boxGeo=new T.BoxGeometry();
function init(){
 stone??=new T.MeshStandardMaterial({color:0xc8b699,map:masonryTexture(),roughness:.97});
 cut??=new T.MeshStandardMaterial({color:0xe4d2ad,map:masonryTexture(),roughness:.95});
}
function box(root,mat,x,y,z,w,h,d,rz=0){
 const o=new T.Mesh(boxGeo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rz;root.add(o);return o;
}
function cylinder(root,mat,x,y,z,r,h,n=14){
 const o=new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat);o.position.set(x,y,z);root.add(o);return o;
}
function beam(root,mat,a,b,width=.06){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);
 const o=new T.Mesh(new T.BoxGeometry(width,v.length(),width),mat);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());root.add(o);return o;
}
function sign(root,text,x,y,z,w=.8,h=.32){
 // Original letters typed on a simple procedural plaque instead of a raster
 // copy of the photographed sign; material shared in the local component.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=180;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#eee9dc';ctx.fillRect(0,0,512,180);
 ctx.fillStyle='#243b66';ctx.fillRect(4,4,504,4);ctx.fillRect(4,172,504,4);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const lines=Array.isArray(text)?text:[text];
 lines.forEach((line,i)=>{ctx.font='bold '+(lines.length===1?70:Math.min(58,155/lines.length))+'px Arial';ctx.fillText(line,256,(i+.5)*180/lines.length,490);});
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map});
 box(root,ivory,x,y,z-.025,w+.055,h+.045,.055);
 const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);o.position.set(x,y,z+.015);root.add(o);
}
function stoneArchTrim(root,w,h,y,z,material=cut){
 const r=w/2,spring=h-r;
 for(const side of [-1,1])box(root,material,side*(r+.07),y+spring/2,z,.14,spring,.13);
 for(let j=0;j<13;j++){
   const t=(j+.5)*Math.PI/13;
   box(root,material,(r+.07)*Math.cos(t),y+spring+(r+.07)*Math.sin(t),z,.19,.135,.13,t-Math.PI/2);
 }
}
const inward=(s,side)=>[-side*s.normal[0],-side*s.normal[1]];
function wallRoot(group,s,gradeAt,name,preferred=1,maxDistance=2.55,allowsBacking=true){
 if(!s)return null;
 let side=preferred,near=side>0?s.mappedLeft:s.mappedRight,other=side>0?s.mappedRight:s.mappedLeft;
 if(!(near<maxDistance)&&other<maxDistance){side=-side;near=other;}
 // Built detail only where mapped masonry exists or where the photo-backed
 // continuous frontage infill supplies a visible physical backing.
 if(!(near<maxDistance)&&!allowsBacking)return null;
 const w=side>0?s.left:s.right;
 const mapped=Number.isFinite(near)&&near<maxDistance?near:w;
 const d=Math.max(.80,Math.min(mapped,w+.08)-.045),v=inward(s,side);
 const x=s.p[0]+side*s.normal[0]*d,z=s.p[1]+side*s.normal[1]*d;
 const root=new T.Group();root.name=name;root.userData.noCollision=true;
 root.position.set(x,gradeAt(...s.p)+.13,z);root.rotation.y=Math.atan2(v[0],v[1]);group.add(root);return root;
}
function curvedAwning(root,w=1.9,reach=.70,y=2.75){
 // Curved corrugated metal canopy, wall-fixed brackets and ribbed frame.
 const positions=[];const slats=8;
 for(let i=0;i<slats;i++){
  const a=i/slats,b=(i+1)/slats,za=a*reach,zb=b*reach,ya=y-(a*a)*.20,yb=y-(b*b)*.20;
  positions.push(-w/2,ya,za,w/2,ya,za,w/2,yb,zb,-w/2,ya,za,w/2,yb,zb,-w/2,yb,zb);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x60706a,roughness:.83,metalness:.2,side:T.DoubleSide}));root.add(m);
 for(const x of [-w*.44,w*.44]){
  beam(root,iron,[x,y-.42,0],[x,y-.20,reach],.055);
  beam(root,iron,[x,y+.005,0],[x,y-.20,reach],.045);
 }
 beam(root,iron,[-w/2,y-.20,reach],[w/2,y-.20,reach],.045);
}
function ornateDoor(root,kind){
 let w=1.22,h=2.1;
 box(root,stone,0,h/2,-.025,w+.28,h+.1,.15);
 box(root,kind==='casa'?shade:wooden,0,h/2,.057,w,h,.075);
 stoneArchTrim(root,w,h,0,.105);
 if(kind==='maronite'){
   // From the dated 20 Maronite Convent Street view: reddish wooden leaf,
   // concentric incised arched ornament and narrow geometric carved panel.
   for(const k of [0,.10,.20]){
     const r=w*.40-k,spring=1.49;
     for(let i=0;i<18;i++){
       const t=(i+.5)*Math.PI/18;
       box(root,brass,r*Math.cos(t),spring+r*Math.sin(t),.11,.10,.025,.04,t-Math.PI/2);
     }
     for(const a of [-1,1])box(root,brass,a*r,.75,.11,.027,1.45,.04);
   }
   for(let i=0;i<4;i++)box(root,brass,0,.31+i*.32,.12,.18,.18,.027,Math.PI/4);
   box(root,brass,.40,1.05,.13,.065,.18,.075);
 }else {
   // Actual photo has CASA NOVA sign, semicircular dark fanlight and step.
   const head=new T.Shape();head.moveTo(-.43,0);head.absarc(0,0,.43,Math.PI,0,true);head.lineTo(-.43,0);
   const geo=new T.ShapeGeometry(head,16);const fan=new T.Mesh(geo,shade);fan.position.set(0,1.69,.13);root.add(fan);
   for(let i=1;i<8;i++){const t=i*Math.PI/8;beam(root,iron,[0,1.69,.145],[.42*Math.cos(t),1.69+.42*Math.sin(t),.145],.024);}
   sign(root,['CASA NOVA','FRANCISCAN HOUSE FOR PILGRIMS'],0,2.58,.09,1.06,.30);
   box(root,cut,0,.06,.17,w+.14,.12,.34);
 }
}
function rosette(group,s,gradeAt){
 if(!s)return;
 const root=new T.Group();root.name='Saint Thomas surviving carved rosette';
 root.userData.noCollision=true;root.position.set(s.p[0],gradeAt(...s.p)+3.40,s.p[1]);
 // A low-relief spiral boss on the soffit of the documented arch,
 // not a new freestanding monument and not a reconstructed church.
 const radius=.20; // soffit meets the mapped arch at floor + 2.62 + .68 + .13
 const plate=new T.Mesh(new T.CylinderGeometry(.27,.27,.055,32),stone);root.add(plate);
 const torus=new T.Mesh(new T.TorusGeometry(.223,.022,8,36),cut);torus.rotation.x=Math.PI/2;torus.position.y=-.039;root.add(torus);
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   const pts=[];
   for(let j=0;j<9;j++){
     const t=j/8,r=.035+t*radius,theta=a+.35*t;
     pts.push(new T.Vector3(r*Math.cos(theta),-.042-.023*Math.sin(Math.PI*t),r*Math.sin(theta)));
   }
   const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),9,.012,5,false),cut);root.add(tube);
 }
 group.add(root);
}
function wallLantern(root,y=2.6){
 beam(root,iron,[0,y,0],[0,y,.29],.055);
 beam(root,iron,[0,y-.20,0],[0,y,.29],.038);
 const lantern=new T.Mesh(new T.CylinderGeometry(.09,.12,.22,6),lamp);lantern.position.set(0,y-.15,.30);root.add(lantern);
 cylinder(root,iron,0,y-.015,.30,.15,.06,6);cylinder(root,iron,0,y-.28,.30,.12,.05,6);
}
function groundFrame(group,s,gradeAt,side,offset=.12){
 const d=(side>0?s.left:s.right)-offset;
 const p=[s.p[0]+s.normal[0]*side*d,s.p[1]+s.normal[1]*side*d];
 const root=new T.Group();root.position.set(p[0],gradeAt(...p)+.14,p[1]);root.rotation.y=Math.atan2(s.dir[0],s.dir[1]);root.userData.noCollision=true;group.add(root);return root;
}
function floorGrille(group,s,gradeAt,side){
 if(!s)return;
 const r=groundFrame(group,s,gradeAt,side,.22);r.name='Or HaHayim flush paving grille';
 box(r,stone,0,.009,0,.53,.022,.81);
 box(r,iron,0,.018,0,.46,.026,.74);
 for(let i=0;i<6;i++)box(r,shade,0,.035,-.31+i*.124,.40,.008,.055);
}
function planter(group,s,gradeAt,side){
 if(!s)return;
 const r=groundFrame(group,s,gradeAt,side,.12);r.name='Or HaHayim wall-side stone planter';
 box(r,stone,0,.17,0,.39,.34,.48);
 box(r,shade,0,.35,0,.32,.04,.40);
 cylinder(r,wooden,0,.61,0,.03,.46);
 for(let i=0;i<6;i++){
   const o=new T.Mesh(new T.IcosahedronGeometry(.15,0),i%2?green:leaf);
   o.position.set(Math.cos(i*1.6)*.13,.69+i*.04,Math.sin(i*1.6)*.13);r.add(o);
 }
}
function bollard(group,s,gradeAt,side){
 if(!s)return;
 // Asphalt road is retained. Posts are on its photographed sidewalk edge.
 const d=Math.max(2.55,(side>0?s.left:s.right)+.4);
 const p=[s.p[0]+s.normal[0]*side*d,s.p[1]+s.normal[1]*side*d];
 const root=new T.Group();root.name='Batei Mahase black-and-white bollard';root.userData.noCollision=true;
 root.position.set(p[0],gradeAt(...p),p[1]);
 cylinder(root,black,0,.35,0,.062,.70,10);
 cylinder(root,white,0,.20,0,.065,.16,10);cylinder(root,white,0,.57,0,.065,.16,10);
 group.add(root);
}
function railing(group,sectionFor,gradeAt,id){
 const P=[];let side;
 for(let offset=-4;offset<=12;offset+=2){
   const s=sectionFor(id,offset);if(!s)continue;
   side??=(s.mappedLeft>=s.mappedRight?1:-1);
   bollard(group,s,gradeAt,side);
   const d=Math.max(3.05,(side>0?s.left:s.right)+.9);
   const p=[s.p[0]+s.normal[0]*side*d,s.p[1]+s.normal[1]*side*d];
   const y=gradeAt(...p);P.push([p[0],y,p[1]]);
 }
 const root=new T.Group();root.name='Batei Mahase viewpoint iron guardrail';root.userData.noCollision=true;
 for(let i=0;i<P.length;i++){
   const p=P[i];beam(root,iron,p,[p[0],p[1]+.95,p[2]],.045);
   if(i){const a=P[i-1];for(const h of [.35,.89])beam(root,iron,[a[0],a[1]+h,a[2]],[p[0],p[1]+h,p[2]],.04);}
 }
 group.add(root);
}
export function buildWesternStreetArt(group,street,sectionFor,gradeAt){
 init();const id=street.id,sec=offset=>sectionFor(id,offset);
 if(id==='muristan-road'){
   // The referenced street is open to sky; only wall-fixed shop canopies
   // with opposing church/garden edge. Do not duplicate Muristan's fountain.
   for(const offset of [-8,-5,-2]){
     const root=wallRoot(group,sec(offset),gradeAt,'Muristan narrow shop canopy',-1,2.8,true);if(root)curvedAwning(root,2.0,.78,2.8);
   }
   // The opposite side is a photographed low masonry garden boundary
   // topped by iron fencing, not another high continuous shop facade.
   const edge=new T.Group();edge.name='Muristan garden-side stone and iron boundary';edge.userData.noCollision=true;
   for(let q=-7;q<9;q+=2){const s=sec(q);if(!s)continue;
     const d=s.left+.19,p=[s.p[0]+s.normal[0]*d,s.p[1]+s.normal[1]*d];
     const root=new T.Group();root.position.set(p[0],gradeAt(...p),p[1]);root.rotation.y=Math.atan2(s.dir[0],s.dir[1]);
     box(root,stone,0,.34,0,.26,.68,2.03);box(root,cut,0,.71,0,.34,.07,2.04);
     for(let k=0;k<8;k++)box(root,iron,0,1.02,-.88+k*.25,.041,.60,.045);
     box(root,iron,0,1.33,0,.055,.07,2.04);edge.add(root);
   }
   group.add(edge);
 }else if(id==='casa-nova'){
   const r=wallRoot(group,sec(3),gradeAt,'Casa Nova photographed portal surround',1);if(r){ornateDoor(r,'casa');wallLantern(r,2.4);}
 }else if(id==='st-dimitri'){
   const r=wallRoot(group,sec(4),gradeAt,'Saint Dimitri wall-mounted canopy and lamp',1,2.9,true);if(r){curvedAwning(r,1.9,.65,2.8);wallLantern(r,2.6);}
 }else if(id==='maronite'){
   // The door photograph is explicitly #20 and geo-located on this route.
   const r=wallRoot(group,sec(1),gradeAt,'Maronite carved reddish door',1);if(r)ornateDoor(r,'maronite');
   const c=wallRoot(group,sec(-8),gradeAt,'Maronite shop canopy',-1);if(c)curvedAwning(c,1.85,.62,2.7);
 }else if(id==='st-james-street'){
   rosette(group,sec(0),gradeAt);
 }else if(id==='or-hahayim'){
   floorGrille(group,sec(2),gradeAt,1);floorGrille(group,sec(5),gradeAt,1);floorGrille(group,sec(10),gradeAt,-1);
   planter(group,sec(3),gradeAt,1);
 }else if(id==='batei-mahase'){
   railing(group,sectionFor,gradeAt,id);
 }else if(id==='misgav-ladach'){
   // The actual dated arch photograph shows an iron rail and round lamp.
   const r=wallRoot(group,sec(6),gradeAt,'Misgav Ladach wall lantern',-1);if(r)wallLantern(r,2.52);
 }
}
