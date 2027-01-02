import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture } from './model-textures.mjs';
import { redeemer as site,redeemerOutline } from '../src/data/redeemer.js';

const mat=(name,color,finish='limestone',roughness=.94)=>new T.MeshStandardMaterial({name,color,map:texture(finish),roughness});
const stone=mat('Cream Jerusalem limestone',0xd9cbb3),dress=mat('Dressed limestone cornices and arches',0xeee0c7),
 plaster=mat('Light Romanesque interior stone',0xe4ddc9,'sand'),paving=mat('Church and tower stone floors',0xc1b59f),
 timber=mat('Warm church timber',0x755139,'cedar'),roof=mat('Weathered muted church roof',0xb4a58c,'terracotta'),
 copper=mat('Weathered bell tower roof',0xa9a095,'metal'),iron=mat('Dark iron',0x4d504e,'metal'),
 bronze=mat('Bell bronze',0x89744d,'metal'),glass=mat('Recessed subdued glazing',0x9caa9f,'sand');
const [ax,az]=site.anchor,gy=site.churchFloor-site.baseY;
const W=site.towerWidth,half=W/2;
export function redeemerScene(phase){
 const scene=new T.Scene();scene.name=phase;
 scene.userData={landmark:'redeemer',metricBuilding:true,baseY:site.baseY,
  interpretation:'Mapped OSM church and official church schematic; accessible interior and forty-metre viewing arcade, approximate internal dimensions.'};
 const parts=new Map();
 function solid(g,m,x=0,y=0,z=0,yaw=0){
  if(g.index)g=g.toNonIndexed();g.rotateY(yaw).translate(x-ax,y,z-az);
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  if(u)for(let i=0;i<p.count;i++){
   const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
   const s=2.5;
   if(ny>=nx&&ny>=nz)u.setXY(i,p.getX(i)/s,p.getZ(i)/s);
   else if(nx>nz)u.setXY(i,p.getZ(i)/s,p.getY(i)/1.7);
   else u.setXY(i,p.getX(i)/s,p.getY(i)/1.7);
  }
  if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g);
 }
 function box(x,y,z,w,h,d,m=stone,yaw=0){
  if(Math.min(w,h,d)<=0)return;solid(new T.BoxGeometry(w,h,d),m,x,y+h/2,z,yaw);
 }
 function slab(points,y,h,m=stone){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  solid(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2),m,0,y,0);
 }
 function archWall(x,z,yaw,width,base,top,opening,spring,rise,depth=.50,m=stone){
  const r=opening/2,sh=new T.Shape();
  sh.moveTo(-width/2,0);sh.lineTo(-r,0);sh.lineTo(-r,spring);
  for(let i=0;i<=20;i++){const angle=Math.PI-i*Math.PI/20;sh.lineTo(r*Math.cos(angle),spring+rise*Math.sin(angle));}
  sh.lineTo(r,0);sh.lineTo(width/2,0);sh.lineTo(width/2,top);sh.lineTo(-width/2,top);sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:16});g.translate(0,0,-depth/2);solid(g,m,x,base,z,yaw);
  // Substantial stone surround outside the actual doorway; never across it.
  const frame=.15;
  for(let i=0;i<12;i++){
   const a=Math.PI*i/12,b=Math.PI*(i+1)/12,shape=new T.Shape();
   shape.moveTo(r*Math.cos(a),spring+rise*Math.sin(a));shape.lineTo(r*Math.cos(b),spring+rise*Math.sin(b));
   shape.lineTo((r+frame)*Math.cos(b),spring+(rise+frame)*Math.sin(b));shape.lineTo((r+frame)*Math.cos(a),spring+(rise+frame)*Math.sin(a));shape.closePath();
   const ring=new T.ExtrudeGeometry(shape,{depth:depth+.08,bevelEnabled:false});ring.translate(0,0,-(depth+.08)/2);solid(ring,dress,x,base,z,yaw);
  }
 }
 function edge(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
  return {L,yaw,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2};
 }
 function window(x,z,yaw,width,height,base,widthWall=2.1,depth=.45){
  // Opening in stone, set-back glass rather than painted rectangles.
  const sh=new T.Shape();sh.moveTo(-widthWall/2,0);sh.lineTo(widthWall/2,0);sh.lineTo(widthWall/2,height+1.0);sh.lineTo(-widthWall/2,height+1);sh.closePath();
  const cut=new T.Path();const r=width/2,spring=height-.5-r;cut.moveTo(-r,.5);cut.lineTo(-r,spring+.5);cut.absarc(0,spring+.5,r,Math.PI,0,true);cut.lineTo(r,.5);cut.closePath();sh.holes.push(cut);
  const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);solid(g,stone,x,base,z,yaw);
  box(x,base+.45,z,width-.08,height-.5,.06,glass,yaw);
 }
 // OSM floor envelope and a restrained three-aisle Romanesque interior.
 slab(redeemerOutline,0,gy,paving);
 for(let i=0;i<redeemerOutline.length;i++){
  const a=redeemerOutline[i],b=redeemerOutline[(i+1)%redeemerOutline.length],e=edge(a,b);
  if(i===16)continue; // the tower's west face, which has its own structural walls.
  if(i===17){
   // West end, with a real open church portal north of the tower.
   archWall(e.x,e.z,e.yaw,e.L,gy,11.8,2.55,2.15,1.275,.62);
   const center=new T.Vector3(e.x,gy+7.6,e.z);const ring=new T.TorusGeometry(1.15,.16,8,36).rotateY(e.yaw);solid(ring,dress,center.x,center.y,center.z);
   continue;
  }
  // Turn nave walls around actual outline. Recessed windows at eye-visible
  // elevations along the two long runs; keep the apse's short segments solid.
  if(e.L>9){
   const n=Math.max(2,Math.floor(e.L/4)),pitch=e.L/n;
   for(let j=0;j<n;j++){
    const t=(j+.5)*pitch,dx=(t-e.L/2)*Math.cos(e.yaw),dz=-(t-e.L/2)*Math.sin(e.yaw);
    const x=e.x+dx,z=e.z+dz;
    box(x,gy,z,pitch+.01,3.3,.46,stone,e.yaw);
    window(x,z,e.yaw,Math.min(1.2,pitch*.48),3.6,gy+3.3,pitch+.01);
    box(x,gy+7.9,z,pitch+.01,3.9,.46,stone,e.yaw);
   }
  }else{box(e.x,gy,e.z,e.L+.02,11.8,.46,stone,e.yaw);}
 }
 // Nave's interior rows of real open Romanesque arches.
 for(const z of [-23.2,-15.1]){
  for(let x=-515;x<=-501;x+=4.6){
   box(x,gy,z,.82,5.6,.82,dress);
   box(x,gy+5.5,z,1.05,.30,1.05,dress);
  }
  for(let x=-512.7;x<=-503.3;x+=4.6)archWall(x,z,0,4.60,gy+5.65,3.9,3.55,.65,1.7,.36,plaster);
 }
 // Timber pews away from west entry and central aisle; simple pale altar.
 for(let j=0;j<4;j++)for(const z of [-24.1,-14.3]){
   const x=-511+j*2.65;
   box(x,gy+.03,z,1.35,.42,.85,timber);box(x-.56,gy+.45,z,.14,.64,.85,timber);
 }
 box(-489.6,gy,-18.2,1.6,.9,2.7,dress);
 box(-489.6,gy+.90,-18.2,1.85,.16,2.9,plaster);
 // Roofs sit on real walls. Three-dimensional pitched roof over nave,
 // crossing drum and simple dome with cross, in the current silhouette.
 function gable(x,z,w,d,base,rise,m=roof){
  const shape=new T.Shape();shape.moveTo(-d/2,0);shape.lineTo(d/2,0);shape.lineTo(0,rise);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2).rotateY(Math.PI/2);
  solid(g,m,x,base,z);
 }
 // Continuous ceiling support closes the nave, transept, and apsidal
 // junction, including the irregular mapped curves; no sky-facing holes.
 slab(redeemerOutline,gy+11.69,.13,plaster);
 gable(-512.35,-19.45,25.3,12.9,gy+11.8,3.35);
 gable(-495.5,-19.1,8.4,23.55,gy+11.8,3.35);
 const apse=[[-491.4,-23.5],[-487.3,-23.5],[-485.2,-22.1],[-484.2,-19.7],[-484.2,-17.2],[-485,-15.1],[-486.4,-14.2],[-491,-14.1]];
 slab(apse,gy+11.8,.25,roof);
 const domeX=-495.25,domeZ=-19.0;
 solid(new T.CylinderGeometry(3.55,3.55,3.0,8),stone,domeX,gy+16.2,domeZ);
 solid(new T.SphereGeometry(1,32,14,0,Math.PI*2,0,Math.PI/2).scale(3.7,3.8,3.7),copper,domeX,gy+17.7,domeZ);
 box(domeX,gy+21.4,domeZ,.13,.95,.13,bronze);box(domeX,gy+21.93,domeZ,.58,.11,.11,bronze);
 // The actual square bell tower. A connected entry opens from the church's
 // north-side nave into the ground-level tower room (no fictitious elevator).
 const face=(side,offset=half-.23)=>{
  const theta=side*Math.PI/2;return {x:ax+Math.sin(theta)*offset,z:az+Math.cos(theta)*offset,yaw:theta};
 };
 for(let side=0;side<4;side++){
  const f=face(side),width=W;
  if(side===2)archWall(f.x,f.z,f.yaw,width,gy,12.1,1.55,1.85,.775,.48);
  else box(f.x,gy,f.z,width,12.1,.48,stone,f.yaw);
  // Continuous structural walls and inset narrow Romanesque windows on each tier.
  box(f.x,gy+12.1,f.z,width,2.4,.48,stone,f.yaw);
  window(f.x,f.z,f.yaw,1.25,6.1,gy+14.5,width,.48);
  box(f.x,gy+21.6,f.z,width,5.1,.48,stone,f.yaw);
  // Paired tall belfry apertures, open through their full stone reveals.
  const bay=width/2;
  for(const s of [-1,1]){
   const u=s*bay/2,x=f.x+u*Math.cos(f.yaw),z=f.z-u*Math.sin(f.yaw);
   box(x,gy+26.7,z,bay,1.4,.48,stone,f.yaw);
   archWall(x,z,f.yaw,bay,gy+28.1,6.9,1.8,3.8,.9,.48);
  }
  box(f.x,gy+35,f.z,width,5,.48,stone,f.yaw);
 }
 // Structural floor slabs, bands and belfry floor. They do not pretend to
 // reproduce the undocumented spiral stair, which is explicitly skipped.
 for(const y of [12.1,26.7,35,40]){
  box(ax,gy+y-.28,az,W+.20,.28,W+.20,dress);
  box(ax,gy+y-.60,az,W+.38,.16,W+.38,dress);
 }
 // Three bells in the documented belfry; no visitor route into this room.
 for(const [x,z,r] of [[ax-1.0,az,.72],[ax+1,az-.96,.56],[ax+1,az+1,.60]]){
  const profile=[new T.Vector2(.1,0),new T.Vector2(r,0),new T.Vector2(r*.94,.15),new T.Vector2(r*.62,.5),new T.Vector2(r*.40,1.05),new T.Vector2(.16,1.20)];
  solid(new T.LatheGeometry(profile,24),bronze,x,gy+30,z);
 }
 // The top platform is 40 m above the church floor per the church's own
 // visitor guide. Its four sides are genuinely open arches above low parapets.
 const view=gy+40;
 for(let side=0;side<4;side++){
  const f=face(side,half-.18),width=W,bay=width/3;
  box(f.x,view,f.z,width,.94,.36,dress,f.yaw);
  box(f.x,view+.91,f.z,width+.1,.13,.48,dress,f.yaw);
  for(let j=-1;j<=1;j++){
   const u=j*bay,x=f.x+u*Math.cos(f.yaw),z=f.z-u*Math.sin(f.yaw);
   archWall(x,z,f.yaw,bay,view+1.04,2.4,1.58,1.35,.79,.36,dress);
  }
 }
 box(ax,view+3.38,az,W+.48,.28,W+.48,dress);
 // Four sloped roof faces, leaving the chamber itself open at eye level.
 solid(new T.ConeGeometry((W+.45)/Math.sqrt(2),5.5,4,1,false).rotateY(Math.PI/4),copper,ax,view+3.66+2.75,az);
 box(ax,view+9.15,az,.12,1.05,.12,bronze);box(ax,view+9.75,az,.62,.10,.10,bronze);
 for(const [m,geos] of parts){const g=mergeGeometries(geos);g.computeBoundingBox();scene.add(new T.Mesh(g,m));}
 return scene;
}
