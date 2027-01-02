import * as T from 'three';
import { texture,surface } from './model-textures.mjs';
import { cityHeight } from '../src/models/site-plan.js';
import { modernTerrainHeight } from '../src/core/background.js';
import { viaSegments,viaWalk,viaStations,viaAnchor } from '../src/data/via-dolorosa-route.js';
import { viaMappedBlocks } from '../src/models/via-dolorosa-street.js';
import { routeLength } from '../src/data/roman-streets.js';
const ground=(x,z)=>Math.max(cityHeight(x,z),modernTerrainHeight(x,z))+.19;
const stone=new T.MeshStandardMaterial({name:'Limestone paving',color:0xd7c7af,map:texture('limestone'),roughness:.92,side:T.DoubleSide});
const riser=new T.MeshStandardMaterial({name:'Cut limestone stair faces',color:0xbeab8a,map:texture('limestone'),roughness:.94,side:T.DoubleSide});
const marker=new T.MeshStandardMaterial({name:'Station paving marker',color:0x8f7e63,map:texture('limestone'),roughness:.92});
const number=new T.MeshStandardMaterial({name:'Station numeral inlay',color:0xeee3c5,map:texture('limestone'),roughness:.9});
const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
function clearance(x,z,nx,nz,limit) {
 let hit=limit;
 for(const {points} of viaMappedBlocks)for(let i=0;i<points.length;i++){
  const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
  const den=cross(nx,nz,c-a,d-b);if(Math.abs(den)<1e-7)continue;
  const t=cross(a-x,b-z,c-a,d-b)/den,u=cross(a-x,b-z,nx,nz)/den;
  if(t>.005&&u>=0&&u<=1)hit=Math.min(hit,t-.055);
 }
 return Math.max(.12,hit);
}
function rows(route) {
 const points=route.points,length=routeLength(points),result=[];
 // Preserve corner vertices even if the tread allocation needs rounding.
 let traversed=0,used=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const n=route.steps?Math.max(1,Math.round((traversed+l)/length*route.steps)-used):Math.ceil(l/.85);
  for(let j=0;j<n;j++)result.push({x:T.MathUtils.lerp(a[0],b[0],j/n),z:T.MathUtils.lerp(a[1],b[1],j/n),s:traversed+l*j/n});
  used+=n;traversed+=l;
 }
 const [x,z]=points.at(-1);result.push({x,z,s:length});
 return result.map((p,i)=>{
  const a=result[Math.max(0,i-1)],b=result[Math.min(i+1,result.length-1)],l=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l;
  const width=d=>clearance(p.x,p.z,nx*d,nz*d,route.halfWidth);
  const edge=d=>[p.x+nx*width(d)*d,p.z+nz*width(d)*d];
  return {...p,left:edge(1),right:edge(-1)};
 });
}
// The 28-step ascent uses the documented staircase instead of trying to put
// 28 miniature risers on the schematic low-resolution terrain alone.
const ixStart=ground(-470.4,-92.9);
const ixRise=3.36;
const ixEnd=ixStart+ixRise;
function elevation(route,p){
 const base=Math.max(ground(p.x,p.z),ground(...p.left),ground(...p.right));
 if(route.name==='IX staircase')return Math.max(base,ixStart+ixRise*p.s/routeLength(route.points));
 if(route.name==='IX winding lane')return Math.max(base,ixEnd+(ground(-525.8,-98.4)-ixEnd)*p.s/routeLength(route.points));
 if(route.name==='Suq al-Dabbagha and Saint Helena'&&p.x<-555)return Math.max(base,T.MathUtils.lerp(base,34.79,T.MathUtils.smoothstep(-p.x,555,565)));
 return base;
}
export function viaScene(phase){
 const scene=new T.Scene();scene.name=phase;
 scene.userData={landmark:'via-dolorosa',metricRoute:true,routeLength:routeLength(viaWalk),interpretation:'Traditional mapped devotional route; grades and widths approximate; steps based on mapped and reported counts.'};
 const parts=new Map(),[ax,az]=viaAnchor;
 function triangle(mat,v){
  const u=new T.Vector3().fromArray(v[1]).sub(new T.Vector3().fromArray(v[0])),w=new T.Vector3().fromArray(v[2]).sub(new T.Vector3().fromArray(v[0]));
  const normal=u.cross(w);if(normal.lengthSq()<1e-10)return;
  if(mat===stone&&normal.y<0)v=[v[0],v[2],v[1]];
  if(!parts.has(mat))parts.set(mat,{pos:[],uv:[]});const {pos,uv}=parts.get(mat);
  const isTop=Math.abs((v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][0]-v[0][0]))>.0001;
  for(const p of v){pos.push(p[0]-ax,p[1],p[2]-az);uv.push((isTop?p[0]:p[0]+p[2])/.65,(isTop?p[2]:p[1])/.65);}
 }
 function quad(mat,v){triangle(mat,[v[0],v[1],v[2]]);triangle(mat,[v[0],v[2],v[3]]);}
 const p3=(p,y)=>[p[0],y,p[1]];
 for(const route of viaSegments){
  const r=rows(route);
  for(let i=1;i<r.length;i++){
   const a=r[i-1],b=r[i],ay=elevation(route,a),by=elevation(route,b);
   const ya=route.steps?Math.max(ay,by):ay,yb=route.steps?ya:by;
   quad(stone,[p3(a.left,ya),p3(a.right,ya),p3(b.right,yb),p3(b.left,yb)]);
   if(route.name!=='IX winding lane'||a.s>2)for(const side of ['left','right'])quad(riser,[p3(a[side],ground(...a[side])-.16),p3(b[side],ground(...b[side])-.16),p3(b[side],yb),p3(a[side],ya)]);
   if(route.steps&&i<r.length-1){
    const next=Math.max(by,elevation(route,r[i+1]));
    quad(riser,[p3(b.left,yb),p3(b.right,yb),p3(b.right,next),p3(b.left,next)]);
   }
  }
 }
 for(const [mat,{pos,uv}] of parts){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();scene.add(new T.Mesh(g,mat));
 }
 if(phase==='modern'){
  // Small actual inlaid discs (not wall-sized decals); use nearby route edges.
  for(const [roman,,target] of viaStations.slice(0,8)){
   let best;
   for(const route of viaSegments)for(const p of rows(route)){
    const d=Math.hypot(p.x-target[0],p.z-target[1]);if(!best||d<best.d)best={p,d,route};
   }
   const {p,route}=best,edge=Math.hypot(p.left[0]-target[0],p.left[1]-target[1])<Math.hypot(p.right[0]-target[0],p.right[1]-target[1])?p.left:p.right;
   const x=T.MathUtils.lerp(p.x,edge[0],.64),z=T.MathUtils.lerp(p.z,edge[1],.64);
   const y=elevation(route,p)+.035;
   const disc=new T.Mesh(new T.CylinderGeometry(.36,.36,.025,24,1,false,0,Math.PI),marker);
   disc.name='Station '+roman;disc.position.set(x-ax,y,z-az);scene.add(disc);
   // Simple raised Roman forms, independently authored rather than copied art.
   const spacing=.10;
   [...roman].forEach((letter,i)=>{
    const cx=x-ax+(i-(roman.length-1)/2)*spacing;
    const add=(dx,rot=0)=>{const bar=new T.Mesh(new T.BoxGeometry(.025,.012,.15),number);bar.position.set(cx+dx,y+.022,z-az+.04);bar.rotation.y=rot;scene.add(bar);};
    if(letter==='I')add(0);else if(letter==='V'){add(-.035,-.43);add(.035,.43);}else{add(0,-.55);add(0,.55);}
   });
  }
 }
 const bounds=new T.Box3().setFromObject(scene);scene.userData.baseY=bounds.min.y;
 for(const m of scene.children)m.position.y-=bounds.min.y;
 return scene;
}
// The surviving span crosses the east-west street and is open underneath.
// Width, height and upper masonry are photo-informed approximations.
export function ecceScene(phase){
 const scene=new T.Scene();scene.name=phase;
 const x=-241,z=-281.3,y=ground(x,z);
 scene.userData={landmark:'ecce-homo',baseY:y,interpretation:'Approximate surviving arch within modern mapped lane.'};
 const parent=new T.Group();parent.rotation.y=-Math.atan2(4.2,-20.5)+Math.PI/2;scene.add(parent);
 const mat=new T.MeshStandardMaterial({name:'Ecce Homo ashlar',map:texture('limestone'),color:0xd3b995,roughness:.93});
 const box=(x,y,z,w,h,d)=>{const m=new T.Mesh(surface(new T.BoxGeometry(),w,h,d),mat);m.scale.set(w,h,d);m.position.set(x,y+h/2,z);parent.add(m);};
 // Main arch is carried by two piers well outside the street's center.
 box(-3,0,0,1.5,3.2,2.4);box(3,0,0,1.5,3.2,2.4);
 const shape=new T.Shape();shape.moveTo(-3.75,3.2);shape.lineTo(-3.75,5.75);shape.lineTo(3.75,5.75);shape.lineTo(3.75,3.2);shape.lineTo(2.25,3.2);
 shape.absellipse(0,3.2,2.25,1.45,0,Math.PI,false);shape.lineTo(-3.75,3.2);
 const arch=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:2.4,bevelEnabled:false,curveSegments:24}),mat);arch.position.z=-1.2;parent.add(arch);
 if(phase==='street-arch'){
  for(const [cx,w] of [[-3.2,1.1],[0,1.2],[3.2,1.1]])box(cx,5.75,0,w,1.45,2.1);
  box(0,7.2,0,7.55,.24,2.45);
 }
 parent.traverse(m=>{if(m.isMesh&&m.geometry.index)m.geometry=m.geometry.toNonIndexed();});
 return scene;
}
