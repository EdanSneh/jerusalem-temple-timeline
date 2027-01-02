import * as T from 'three';
import { saintJamesApproach as plan } from '../data/saint-james.js';
import { footprint, grade } from './ground.js';
import { masonryTexture, pavingTexture } from '../textures/stone-textures.js';

const V=p=>new T.Vector2(...p);
export const approachY=(x,z)=>grade(footprint(x,z,.10,.10),2026).high+.065;

// Only the two tagged endpoints of the particular mapped host passage cut an
// opening in an original mapped wall. No wholesale footprint removal.
// The courtyard exit is tagged on a nearly collinear polygon vertex. Merge
// that pair of wall sections (sub-30cm survey wiggle) so the opening straddles
// the original node instead of leaving a paper-thin blocking jamb.
export function saintJamesHostPoints(id,points) {
  return id===plan.host?points.filter(p=>V(p).distanceTo(V(plan.portals[1]))>.15):points;
}
export function saintJamesPortal(id,a,b) {
  if (id!==plan.host) return;
  const A=V(a), d=V(b).sub(A), length=d.length();
  for(const p of plan.portals) {
    const P=V(p), at=P.clone().sub(A).dot(d)/length;
    if(at<1.1||at>length-1.1)continue;
    if(P.distanceTo(A.clone().addScaledVector(d,at/length))>.40)continue;
    return {left:at-plan.width/2,right:at+plan.width/2,y:approachY(...p)-.035,spring:plan.spring,rise:plan.rise};
  }
}

function surface(name,points,triangles,material,period=1.3,mappedUV){
  const positions=[],uv=[];
  for (const face of triangles) for(const i of face){
    const p=points[i];positions.push(...p);
    uv.push(...(mappedUV?.[i]??[p[0]/period,(p[2]+p[1]*.7)/period]));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
function sections(points){
  // Exact route nodes preserved. Intermediate samples follow the local grade;
  // mitered cross sections keep the dogleg connected without corner gaps.
  const samples=[];
  for(let i=1;i<points.length;i++){
    const a=V(points[i-1]),b=V(points[i]),n=Math.ceil(a.distanceTo(b)/.35);
    for(let j=0;j<n;j++)samples.push(a.clone().lerp(b,j/n));
  }
  samples.push(V(points.at(-1)));
  return samples.map((p,i)=>{
    const d1=p.clone().sub(samples[i-1]??p).normalize();
    const d2=(samples[i+1]??p).clone().sub(p).normalize();
    if(i===0)d1.copy(d2);if(i===samples.length-1)d2.copy(d1);
    const a=new T.Vector2(-d1.y,d1.x),b=new T.Vector2(-d2.y,d2.x),m=a.clone().add(b).normalize();
    return {p,m:m.multiplyScalar(1/Math.max(.7,m.dot(a)))};
  });
}
function ribbon(group,name,path,width,mat,offset=0){
  const pts=[],tris=[];
  for(const {p,m} of sections(path))for(const side of [-1,1]){
    const q=p.clone().addScaledVector(m,side*width/2);
    pts.push([q.x,approachY(q.x,q.y)+offset,q.y]);
  }
  for(let i=2;i<pts.length;i+=2)tris.push([i-2,i-1,i],[i,i-1,i+1]);
  const mesh=surface(name,pts,tris,mat,1.7);
  group.add(mesh);return mesh;
}
function vault(group,path,material){
  const pts=[],tris=[],mappedUV=[];
  const count=18;
  let distance=0,previous;
  for(const {p,m} of sections(path)){
    const g=approachY(p.x,p.y), r=plan.width/2;
    if(previous) distance+=p.distanceTo(previous);previous=p;
    const surfacePoint=(v,arc)=>{pts.push(v);mappedUV.push([distance/2,arc/1.35]);};
    surfacePoint([p.x-m.x*r,g-.12,p.y-m.y*r],0);
    for(let i=0;i<=count;i++){
      const t=Math.PI*(1-i/count),u=Math.cos(t)*r;
      surfacePoint([p.x+m.x*u,g+plan.spring+plan.rise*Math.sin(t),p.y+m.y*u],plan.spring+(Math.PI-t)*r);
    }
    surfacePoint([p.x+m.x*r,g-.12,p.y+m.y*r],2*plan.spring+Math.PI*r);
  }
  const stride=count+3;
  for(let i=stride;i<pts.length;i+=stride)for(let j=1;j<stride;j++){
    const a=i-stride+j-1,b=a+1,c=i+j,d=c-1;
    tris.push([a,b,c],[a,c,d]);
  }
  group.add(surface('Saint James vaulted dogleg',pts,tris,material,2,mappedUV));
}
function box(group,mat,p,w,h,d,a=0,name=''){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  mesh.position.set(...p);mesh.rotation.y=a;mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
}
export function buildSaintJamesApproach(){
  const group=new T.Group();group.name='Saint James street approach and courtyard';
  const floor=new T.MeshStandardMaterial({color:0xe3d8c4,map:pavingTexture({ground:true}),roughness:1,side:T.DoubleSide});
  const masonry=new T.MeshStandardMaterial({color:0xd4c3a4,map:masonryTexture(),roughness:1,side:T.DoubleSide});
  const cut=new T.MeshStandardMaterial({color:0xe9d9bd,map:masonryTexture(),roughness:.95});
  const iron=new T.MeshStandardMaterial({color:0x393835,roughness:.75});
  ribbon(group,'Saint James continuous paved approach',plan.route,2.26,floor);
  // A surveyed path, but the casing width/rise and door detail are inferred
  // from photographs rather than claimed as measured dimensions.
  vault(group,plan.route.slice(1,5),masonry);
  const court=plan.courtyard.map(([x,z])=>[x,approachY(x,z)-.01,z]);
  const tris=T.ShapeUtils.triangulateShape(court.map(([x,,z])=>new T.Vector2(x,z)),[]);
  group.add(surface('Saint James open paved courtyard',court,tris,floor,1.8));
  // Recessed dressed stone arch and open dark iron leaves at the street.
  for(let i=0;i<plan.portals.length;i++){
    const [x,z]=plan.portals[i], y=approachY(x,z), radius=plan.width/2, a=Math.PI/2;
    for(const s of [-1,1]){
      box(group,cut,[x-.055,y+plan.spring/2,z+s*(radius+.11)],.22,plan.spring,.30,a);
      if(i===0){
        box(group,iron,[x+.48,y+.93,z+s*(radius-.10)],.09,1.86,1.02,a,'Open iron gate leaf');
      }
    }
    const pts=[],faces=[];
    for(let j=0;j<=20;j++){
      const t=j*Math.PI/20;
      for(const n of [0,.19]){
        pts.push([x-.10,y+plan.spring+(plan.rise+n)*Math.sin(t),z+(radius+n)*Math.cos(t)]);
      }
    }
    for(let j=2;j<pts.length;j+=2)faces.push([j-2,j-1,j],[j,j-1,j+1]);
    group.add(surface('Dressed stone portal voussoirs',pts,faces,new T.MeshStandardMaterial({color:0xe8d8ba,map:masonryTexture(),roughness:.96,side:T.DoubleSide}),1.5));
  }
  // The west courtyard wall is real, and photographed carved stone crosses
  // decorate it. Stylized plaques are attached to the wall, not freestanding.
  for(const z of [342.5,346.0,348.2,354.1,356.2]){
    const x=-669+(z-338.9)*(.5/18.6),y=approachY(x,z);
    box(group,cut,[x+.1,y+1.1,z],.18,.8,.63);
    box(group,masonry,[x+.205,y+1.1,z],.055,.55,.08);
    box(group,masonry,[x+.205,y+1.20,z],.055,.085,.39);
  }
  return group;
}
