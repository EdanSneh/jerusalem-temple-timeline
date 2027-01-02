import * as T from 'three';
import { hezekiahPoolOutline as outline, hezekiahPoolSite as anchor } from '../src/data/hezekiah-pool.js';
import { grade, footprint } from '../src/models/ground.js';
import { texture } from './model-textures.mjs';

const gravel=new T.MeshStandardMaterial({ name:'Dry gravel basin',color:0xbca47e,map:texture('sand'),roughness:1 });
const stone=new T.MeshStandardMaterial({ name:'Limestone basin edge',color:0xc2b299,map:texture('limestone'),roughness:.95 });
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// The imported polygon is the open courtyard between neighboring buildings.
// Offset its edges slightly inward so the new masonry does not occupy those
// buildings, even where the OSM boundary is shared. No global scale reduction.
function inset(amount) {
  return outline.map((p,i)=>{
    const prev=outline[(i+outline.length-1)%outline.length],next=outline[(i+1)%outline.length];
    const a=new T.Vector2(p[0]-prev[0],p[1]-prev[1]).normalize();
    const b=new T.Vector2(next[0]-p[0],next[1]-p[1]).normalize();
    const n=new T.Vector2(-a.y,a.x), m=new T.Vector2(-b.y,b.x);
    const v=n.clone().add(m).multiplyScalar(amount/(1+n.dot(m)));
    return [p[0]+v.x,p[1]+v.y];
  });
}

// Preserve the current mapped ground profile (the landscape is deliberately
// coarse, not a survey of the historic reservoir's excavated depth).
export function hezekiahPoolScene(phase) {
  const scene=new T.Scene();
  scene.name=phase;
  scene.userData={landmark:'hezekiah-pool',metricBuilding:true,interpretation:'Mapped extant dry basin; original depth not represented by the coarse city terrain.'};
  const outer=inset(.12), inner=inset(.54);
  const data=new Map();
  function y(p){ return grade(footprint(p[0],p[1],.25,.25),2026).high+.10; }
  function v(p,dy=0){ return [p[0]-anchor.x,y(p)+dy,p[1]-anchor.z]; }
  function tri(mat,a,b,c,uvMode='floor') {
    if(!data.has(mat))data.set(mat,{pos:[],uv:[]});
    const d=data.get(mat);
    const axis=uvMode==='floor'||Math.abs(a[0]-b[0])+Math.abs(a[0]-c[0]) >= Math.abs(a[2]-b[2])+Math.abs(a[2]-c[2])?0:2;
    for(const p of [a,b,c]) {
      d.pos.push(...p);
      d.uv.push(p[axis]/3.0,uvMode==='floor'?p[2]/3.0:p[1]/2.1);
    }
  }
  function floor(a,b,c){
    const lengths=[distance(a,b),distance(b,c),distance(c,a)];
    const longest=lengths.indexOf(Math.max(...lengths));
    if(lengths[longest]>3.0){
      if(longest===0){const m=mid(a,b);floor(a,m,c);floor(m,b,c);}
      if(longest===1){const m=mid(b,c);floor(a,b,m);floor(a,m,c);}
      if(longest===2){const m=mid(c,a);floor(a,b,m);floor(m,b,c);}
      return;
    }
    const [u,w,t]=[v(a),v(b),v(c)];
    const normalY=(w[2]-u[2])*(t[0]-u[0])-(w[0]-u[0])*(t[2]-u[2]);
    if(normalY<0)tri(gravel,u,t,w);else tri(gravel,u,w,t);
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(inner.map(p=>new T.Vector2(...p)),[]))floor(inner[a],inner[b],inner[c]);
  function quad(mat,a,b,c,d,mode){
    tri(mat,a,b,c,mode);tri(mat,c,d,a,mode);
  }
  // Low exposed edge follows the exact irregular footprint and rests on the
  // corresponding ground. Tall historic depth is not guessed in this view.
  const lerp=(a,b,t)=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)];
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length,n=Math.max(1,Math.ceil(distance(outer[i],outer[j])/2));
    for(let k=0;k<n;k++){
      const a=lerp(outer[i],outer[j],k/n), b=lerp(outer[i],outer[j],(k+1)/n);
      const c=lerp(inner[i],inner[j],k/n), d=lerp(inner[i],inner[j],(k+1)/n);
      const [al,bl,cl,dl]=[v(a,-.13),v(b,-.13),v(c,-.13),v(d,-.13)];
      const [at,bt,ct,dt]=[v(a,.65),v(b,.65),v(c,.65),v(d,.65)];
      quad(stone,al,at,bt,bl,'side');quad(stone,cl,dl,dt,ct,'side');quad(stone,at,ct,dt,bt,'floor');
    }
  }
  for(const [mat,{pos,uv}] of data){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true; scene.add(mesh);
  }
  const box=new T.Box3().setFromObject(scene);
  scene.userData.baseY=box.min.y;
  for(const mesh of scene.children)mesh.geometry.translate(0,-box.min.y,0);
  return scene;
}
