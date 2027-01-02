// Eight contemporary lanes: source names and geometry in data file.
// Architectural treatment is derived from identified street-level reference
// photographs; no claim that generic shop inventories are surveyed.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eightOldCityStreets } from '../data/eight-old-city-streets.js';
import { footprints } from '../data/jerusalem-2026.js';
import { pointsFrom, inside } from './site-plan.js';
import { marketPaving, routeSamples, planMarketBays } from './jaffa-market.js';
import { masonryTexture, pavingTexture } from '../textures/stone-textures.js';
import { grade, footprint } from './ground.js';

const mapped=footprints.map(([id,height,style,flat])=>({id,height,style,points:pointsFrom(flat)}));
const streetByName=new Map(eightOldCityStreets.map(s=>[s.name,s]));
// The last tiny eastern Takiyyeh segments go through Inspector's Gate into a
// controlled compound. Preserve the gate/host; represent its public approach.
const publicSegment=(s,seg)=>s.id!=='takiyyeh'||![26493214,291836766].includes(seg.osm);
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export const streetRoutes=eightOldCityStreets.flatMap(street=>street.segments.filter(seg=>publicSegment(street,seg)).map(seg=>({...seg,name:street.name,streetId:street.id,halfWidth:street.halfWidth,kind:street.kind})));
function length(points){return points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0);}
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const times=(a,s)=>[a[0]*s,a[1]*s];
const normalized=a=>times(a,1/Math.hypot(...a));
function segmentIntersection(a,b,c,d){
  const v=minus(b,a),w=minus(d,c),p=minus(c,a),den=cross(v,w);
  if(Math.abs(den)<1e-8)return null;
  const t=cross(p,w)/den,u=cross(p,v)/den;
  return t>=-.0001&&t<=1.0001&&u>=-.0001&&u<=1.0001?{t,u,p:plus(a,times(v,t))}:null;
}
function nearby(route,margin=8){
  const xs=route.points.map(p=>p[0]),zs=route.points.map(p=>p[1]);
  const bounds=[Math.min(...xs)-margin,Math.max(...xs)+margin,Math.min(...zs)-margin,Math.max(...zs)+margin];
  return mapped.filter(b=>b.points.some(([x,z])=>x>bounds[0]&&x<bounds[1]&&z>bounds[2]&&z<bounds[3]));
}
const regional=Object.fromEntries(eightOldCityStreets.map(s=>[s.id,{
  street:s, routes:streetRoutes.filter(r=>r.streetId===s.id),candidates:new Set(s.candidates),
  mappedBlocks:[...new Map(streetRoutes.filter(r=>r.streetId===s.id).flatMap(r=>nearby(r)).map(b=>[b.id,b])).values()],
}]));
function closest(route,p){
  let best={distance:Infinity};
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],d=minus(b,a),l=distance(a,b),v=times(d,1/l);
    const t=Math.max(0,Math.min(l,minus(p,a)[0]*v[0]+minus(p,a)[1]*v[1]));
    const q=plus(a,times(v,t)),dist=distance(p,q);
    if(dist<best.distance)best={distance:dist,p:q,dir:v,normal:[v[1],-v[0]]};
  }
  return best;
}
function nearestStreetRoute(street,p){
  return regional[street].routes.map(r=>({...closest(r,p),route:r})).sort((a,b)=>a.distance-b.distance)[0];
}
function rayBoundary(p,dir,blocks){
  let hit=Infinity;
  const end=plus(p,times(dir,25));
  for(const b of blocks)for(let i=0;i<b.points.length;i++){
    const t=segmentIntersection(p,end,b.points[i],b.points[(i+1)%b.points.length]);
    if(t&&t.t>.0005)hit=Math.min(hit,t.t*25);
  }
  return hit;
}
function section(route,p,dir){
  const normal=[dir[1],-dir[0]],blocks=regional[route.streetId].mappedBlocks;
  const half=route.halfWidth;
  const left=rayBoundary(p,normal,blocks),right=rayBoundary(p,times(normal,-1),blocks);
  // Width deliberately measured to the mapped wall, bounded in plazas; keep
  // a human-sized clear corridor where a route is mapped below a building.
  const limit=Math.max(half,1.8);
  return {p,dir,normal,mappedLeft:left,mappedRight:right,left:Math.max(.70,Math.min(limit,Number.isFinite(left)?left-.02:half)),
    right:Math.max(.70,Math.min(limit,Number.isFinite(right)?right-.02:half))};
}
function sections(route,spacing=1.0){
  const samples=routeSamples(route,spacing),result=[];
  for(let i=0;i<samples.length;i++){
    const p=samples[i],d=minus(samples[Math.min(samples.length-1,i+1)],samples[Math.max(0,i-1)]);
    if(Math.hypot(...d)<.001)continue;
    result.push(section(route,p,normalized(d)));
  }
  return result;
}
// Retain the existing continuous, ground-conforming mesh generation.
export const eightStreetPaving=()=>streetRoutes.flatMap(r=>marketPaving([r],regional[r.streetId].mappedBlocks,'eight-street-setts'));

// Existing building part 1393445770 is OSM layer=1, i.e. overhead. Preserve
// its actual volume and make only the passage openings at traced intersections.
export const eightStreetPortalHosts=new Set([1393445770]);
export function eightStreetPortal(id,a,b,gradeAt){
  if(!eightStreetPortalHosts.has(id))return;
  const span=distance(a,b);
  for(const r of regional['latin-patriarchate'].routes)for(let i=1;i<r.points.length;i++){
    const hit=segmentIntersection(a,b,r.points[i-1],r.points[i]);if(!hit)continue;
    const center=hit.t*span,w=Math.min(2.4,span-.24);
    if(w<1.4||center<.18||center>span-.18)continue;
    const left=Math.max(0,center-w/2),right=Math.min(span,center+w/2);
    return {left,right,y:gradeAt(...hit.p)-.03,spring:2.18,rise:.58};
  }
}

export function planEightStreetBays(block,gradeAt){
  const bays=new Map();
  for(const {street,routes,candidates,mappedBlocks} of Object.values(regional)){
    if(!candidates.has(block.id)||eightStreetPortalHosts.has(block.id))continue;
    for(const [edge,raw] of planMarketBays(block,gradeAt,{routes,candidates,mappedBlocks})){
      const rows=[];
      for(const original of raw){
        let bay={...original,eightStreet:street.id};
        // Noncommercial lanes receive dwelling/convent doors, not rows of fake shops.
        const commercial=street.kind==='market'||(street.id==='latin-patriarchate'&&bay.z>85);
        if(!commercial){
          if((bay.seed+edge)%3!==0)continue;
          const w=Math.min(1.23,bay.width);bay={...bay,width:w,left:bay.t-w/2,right:bay.t+w/2,height:Math.min(2.25,bay.height),open:false,commercial:false};
        }else bay.commercial=true;
        rows.push(bay);
      }
      if(rows.length&&!bays.has(edge))bays.set(edge,rows);
    }
  }
  return bays;
}
export function eightStreetMaterials(b){
  const m=(color,roughness=.9)=>b.material(color,roughness);
  return {stone:m(0xd3c1a1),shadow:m(0x443b34),iron:m(0x303231,.65),
    paints:[0x6c8780,0x3e5c59,0x557495,0x5e615b,0x8b7559,0x866445].map(c=>m(c)),
    bronze:m(0xb3a16d,.6),shelf:m(0x66513d),tiles:m(0xc4b5a0),glass:m(0x6c8285,.45),
    wares:[0xa66d48,0x789451,0xe1c38b,0x9b392d].map(c=>m(c))};
}
export function buildEightStreetBay(b,bay,m){
  const {x,z,nx,nz,y,width:w,height:h,depth:d,seed}=bay;
  const dx=nz,dz=-nx,a=-Math.atan2(dz,dx);
  const frame=(mat,u,v,k,ww,hh,dd,rot=0)=>b.box(mat,x+dx*u+nx*k,y+v,z+dz*u+nz*k,ww,hh,dd,a+rot);
  frame(m.stone,0,-.04,-d/2,w+.16,.10,d+.08);
  frame(m.shadow,0,h/2,-d,w,h,.12);
  frame(m.stone,0,h+.06,-d/2,w+.15,.12,d+.08);
  for(const side of [-1,1]){
    frame(m.stone,side*(w/2+.05),h/2,-d/2,.12,h,d+.09);
    frame(m.stone,side*(w/2+.055),h/2,.032,.19,h,.17);
  }
  frame(m.stone,0,h+.13,.045,w+.27,.24,.19);
  const paint=m.paints[seed%m.paints.length];
  if(bay.commercial&&bay.eightStreet==='lahhamin'&&seed%3!==0){
    // The photographed market includes ribbed roller shutters beside hinged doors.
    frame(paint,0,h/2,-.035,w-.1,h-.04,.07);
    for(let v=.06;v<h-.03;v+=.09)frame(m.iron,0,v,.011,w-.11,.019,.032);
    frame(paint,0,h+.04,.03,w+.03,.13,.12);
  }else{
    const open=bay.commercial&&bay.open,leaf=(w-.08)/2;
    for(const side of [-1,1]){
      const theta=open?-side*1.18:0,q=side*(w/2-.04)-side*leaf/2*Math.cos(theta),k=open?-Math.abs(leaf/2*Math.sin(theta)):.007;
      frame(paint,q,h/2,k,leaf,h-.045,.075,theta);
      if(!open){
        for(const v of [.12,h*.48,h-.13])frame(m.iron,q,v,k+.045,leaf-.08,.055,.032);
        frame(m.bronze,q-side*(leaf/2-.11),1.07,k+.06,.065,.15,.05);
      }
    }
    if(open){
      frame(m.shelf,0,.53,-d+.36,w*.75,1.06,.45);
      for(let i=0;i<5;i++)frame(m.wares[(seed+i)%m.wares.length],-w*.30+i*w*.15,1.16,-d+.38,.17,.18+(i%3)*.08,.19);
    }
  }
  if(bay.commercial&&bay.eightStreet!=='lahhamin'&&seed%4===0){
    // Small metal canopy seen in Latin Patriarchate Road; no obstruction below head height.
    const reach=Math.min(.8,bay.distance*.4);
    frame(m.iron,0,h+.38,reach/2,w+.14,.13,reach,.02);
    for(const side of [-1,1])frame(m.iron,side*(w/2-.06),h+.21,.19,.045,.32,.46);
  }
}

let stoneMat,whiteVaultMat,stairMat;
function materials(){
  stoneMat??=new T.MeshStandardMaterial({color:0xc9b695,map:masonryTexture(),roughness:.96,side:T.DoubleSide});
  whiteVaultMat??=new T.MeshStandardMaterial({color:0xe1dbcf,map:masonryTexture(),roughness:.98,side:T.DoubleSide});
  stairMat??=new T.MeshStandardMaterial({color:0xc8bca6,map:pavingTexture({ground:true}),roughness:.98,side:T.DoubleSide});
}
function mesh(group,name,vertices,material,uv){
  if(!vertices.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  else {
    // World-metre planar coordinates chosen per triangle by its actual face
    // normal. Project vertical mortar horizontally and vertically rather
    // than mixing ground and elevation (which warps masonry on sidewalls).
    const u=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
    for(let i=0;i<vertices.length;i+=9){
      a.fromArray(vertices,i);b.fromArray(vertices,i+3);c.fromArray(vertices,i+6);
      n.copy(b).sub(a).cross(c.sub(a)).normalize();
      for(let j=i;j<i+9;j+=3){
        const [x,y,z]=vertices.slice(j,j+3);
        if(Math.abs(n.y)>.68)u.push(x/1.45,z/1.45);
        else u.push((Math.abs(n.x)>Math.abs(n.z)?z:x)/1.45,y/1.45);
      }
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
  }
  g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);
}
function quad(out,a,b,c,d){out.push(...a,...b,...c,...a,...c,...d);}
const world=(s,u,y,along=0)=>[s.p[0]+s.normal[0]*u+s.dir[0]*along,y,s.p[1]+s.normal[1]*u+s.dir[1]*along];
function archProfile(s,t,g,spring=2.42,rise=.92){
  const u=-s.right+(s.left+s.right)*t;
  // Slightly pointed cross-vault profile, not giant semicircular cylinders.
  const h=spring+rise*Math.pow(Math.sin(Math.PI*t),.82);
  return world(s,u,g+h);
}
function sideShell(group,route,ss,gradeAt,allSides=false){
  const walls=[],floors=[],drain=[];
  const covered=route.covered||route.streetId==='lahhamin';
  for(let i=1;i<ss.length;i++){
    const a=ss[i-1],b=ss[i],g1=gradeAt(...a.p)+.13,g2=gradeAt(...b.p)+.13;
    for(const side of [-1,1]){
      const da=side>0?a.mappedLeft:a.mappedRight,db=side>0?b.mappedLeft:b.mappedRight;
      // Existing surveyed wall stays visible; only bridge gaps where the
      // documented covered passage needs an actual continuous supporting side.
      if(!allSides&&Math.max(da,db)<2.05)continue;
      const u=side>0?a.left:-a.right,v=side>0?b.left:-b.right;
      const height=covered?2.42:3.7,thick=covered?.30:.72;
      const A=world(a,u-side*.018,g1-.10),B=world(b,v-side*.018,g2-.10),
        C=world(b,v-side*.018,g2+height),D=world(a,u-side*.018,g1+height);
      quad(walls,A,B,C,D);
      const E=world(a,u+side*thick,g1+height),F=world(b,v+side*thick,g2+height);
      quad(walls,D,C,F,E);
      quad(walls,A,D,E,world(a,u+side*thick,g1-.10));
      quad(walls,B,world(b,v+side*thick,g2-.10),F,C);
      quad(walls,world(a,u+side*thick,g1-.10),E,F,world(b,v+side*thick,g2-.10));
      // Shoulder paving extends to the actual enclosed masonry edge.
      const inner=side*route.halfWidth*.85;
      quad(floors,world(a,inner,g1+.006),world(b,inner,g2+.006),world(b,v+side*.03,g2+.006),world(a,u+side*.03,g1+.006));
    }
    if(route.streetId==='lahhamin'){
      // Photographed narrow linear stone drainage strip in the market floor.
      quad(drain,world(a,-.045,g1+.009),world(b,-.045,g2+.009),world(b,.045,g2+.009),world(a,.045,g1+.009));
    }
  }
  mesh(group,'Continuous masonry passage walls and attached shopfront backing',walls,stoneMat);
  mesh(group,'Enclosed stone shoulder paving',floors,stairMat);
  mesh(group,'Longitudinal drainage joint',drain,dark);
}
function vaultMesh(group,route,ss,gradeAt,white){
  const verts=[],uv=[],N=12,mat=white?whiteVaultMat:stoneMat;
  let traveled=0;
  for(let i=1;i<ss.length;i++){
    const a=ss[i-1],b=ss[i],span=distance(a.p,b.p),g1=gradeAt(...a.p)+.13,g2=gradeAt(...b.p)+.13;
    for(let j=0;j<N;j++){
      const t=j/N,u=(j+1)/N;
      // Small central skylight apertures occur in documented vaulted souks;
      // periodic placement is illustrative, not a survey of individual vents.
      if(white&&j===5&&Math.floor(traveled/5.8)!==Math.floor((traveled+span)/5.8))continue;
      const A=archProfile(a,t,g1),B=archProfile(b,t,g2),C=archProfile(b,u,g2),D=archProfile(a,u,g1);
      // Downward-facing underside is intentional: the real walking
      // capsule must not mistake the roof above it for an exit from a solid.
      quad(verts,A,D,C,B);
      const v=t*2.6,w=u*2.6,x=traveled/2,y=(traveled+span)/2;
      uv.push(x,v,x,w,y,w,x,v,y,w,y,v);
      const upper=p=>[p[0],p[1]+.23,p[2]];
      quad(verts,upper(A),upper(B),upper(C),upper(D));
      uv.push(x,v,y,v,y,w,x,v,y,w,x,w);
    }
    traveled+=span;
  }
  mesh(group,route.name+' • continuous vaulted limestone roof',verts,mat,uv);
}
// Cross-lane rib with two physically supported stone jambs, no suspended pieces.
function stoneArch(group,s,y,depth=.42,spring=2.45,rise=.85,white=false){
  const verts=[],N=12,mat=white?whiteVaultMat:stoneMat;
  const inner=[],outer=[];
  for(let i=0;i<=N;i++){
    const t=i/N,p=archProfile(s,t,y,spring,rise);inner.push(p);
    outer.push([p[0]+s.normal[0]*(t-.5)*.26,p[1]+.23,p[2]+s.normal[1]*(t-.5)*.26]);
  }
  const moved=(v,d)=>[v[0]+s.dir[0]*d,v[1],v[2]+s.dir[1]*d];
  for(let i=1;i<=N;i++){
    const a=inner[i-1],b=inner[i],A=outer[i-1],B=outer[i];
    quad(verts,moved(a,-depth/2),moved(b,-depth/2),moved(B,-depth/2),moved(A,-depth/2));
    quad(verts,moved(a,depth/2),moved(A,depth/2),moved(B,depth/2),moved(b,depth/2));
    quad(verts,moved(a,-depth/2),moved(b,-depth/2),moved(b,depth/2),moved(a,depth/2));
    quad(verts,moved(A,-depth/2),moved(A,depth/2),moved(B,depth/2),moved(B,-depth/2));
  }
  // Outside-of-clear-span abutments descend to paving; align with adjacent stone.
  for(const side of [-1,1]){
    const u=side>0?s.left:-s.right,k=u+side*.16;
    const box=new T.BoxGeometry(.32,spring+.17,depth+.08);
    const p=world(s,k,y+spring/2);box.rotateY(Math.atan2(s.dir[0],s.dir[1])).translate(...p);
    const g=box.toNonIndexed();verts.push(...g.attributes.position.array);
  }
  mesh(group,'Attached masonry arch and springing piers',verts,mat);
}
function steps(group,route,gradeAt){
  if(!route.steps&&route.streetId!=='greek-patriarchate')return;
  const verts=[];
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],len=distance(a,b),dir=normalized(minus(b,a));
    const rise=Math.abs(gradeAt(...a)-gradeAt(...b));
    if(route.streetId==='greek-patriarchate'&&rise/len<.085)continue;
    const tagged=Number(route.tags?.step_count);
    const baseCount=tagged?Math.max(1,Math.round(tagged*len/length(route.points))):Math.ceil(len/.86);
    let n=Math.max(baseCount,Math.ceil(rise/.18));
    for(let j=0;j<n;j++){
      const p=plus(a,times(dir,len*j/n)),q=plus(a,times(dir,len*(j+1)/n)),m=plus(p,times(dir,len/(2*n)));
      const aS=section(route,p,dir),bS=section(route,q,dir);
      const wL=Math.min(aS.left,bS.left,route.halfWidth)-.08,wR=Math.min(aS.right,bS.right,route.halfWidth)-.08;
      const y=Math.max(gradeAt(...p),gradeAt(...q),gradeAt(...m))+.13;
      const bottom=Math.min(gradeAt(...p),gradeAt(...q))-.16;
      const A=world(aS,-wR,y),B=world(aS,wL,y),C=world(bS,wL,y),D=world(bS,-wR,y);
      quad(verts,A,D,C,B);quad(verts,A,world(aS,-wR,bottom),world(aS,wL,bottom),B);
      quad(verts,C,world(bS,wL,bottom),world(bS,-wR,bottom),D);
    }
  }
  mesh(group,route.name+' • walkable dressed-stone stair treads',verts,stairMat);
}
function simpleBox(group,mat,s,u,y,w,h,d,name){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(...world(s,u,y));m.rotation.y=Math.atan2(s.dir[0],s.dir[1]);m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);return m;
}
const painted=[0x536b61,0x687474,0x526b90,0x7c786f].map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
const dark=new T.MeshStandardMaterial({color:0x3e403a,roughness:.7});
const yellow=new T.MeshStandardMaterial({color:0xc8a843,roughness:.75});
const red=new T.MeshStandardMaterial({color:0xa43632,roughness:.62});
const lamp=new T.MeshStandardMaterial({color:0xe6d4a4,emissive:0x8d713b,emissiveIntensity:.13,roughness:.75});
function shutterRow(group,s,g,index){
  // A flush metal shop leaf attached to the vaulted side wall, used only
  // on source-confirmed Butchers' Market where some building parcels lack
  // individual shop polygons. No invented full building.
  for(const sign of [-1,1]){
    const u=sign>0?s.left:-s.right;
    const frame=world(s,u-sign*.015,g+1.03);
    const root=new T.Group();root.position.set(...frame);root.rotation.y=Math.atan2(s.dir[0],s.dir[1])+Math.PI/2;
    root.name='Photo-informed attached market shutter';
    const box=(mat,x,y,z,w,h,d)=>{
      const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);root.add(m);};
    box(stoneMat,0,0,sign*.08,2.0,2.06,.16);
    box(painted[(index+sign+4)%painted.length],0,.02,-sign*.03,1.85,1.98,.09);
    for(let y=-.88;y<.98;y+=.10)box(dark,0,y,-sign*.08,1.82,.018,.028);
    box(dark,0,1.0,-sign*.075,1.96,.13,.08);
    group.add(root);
  }
}
function ornaments(group,s,g,type){
  const side=s.left>=s.right?1:-1,u=side>0?s.left-.09:-s.right+.09;
  if(type==='hydrant'){
    // Yellow Y-shaped standpipe photographed on Ararat Road.
    const root=new T.Group();root.position.set(...world(s,u,g));root.name='Yellow Ararat fire hydrant';
    const body=new T.Mesh(new T.CylinderGeometry(.085,.085,.49,10),yellow);body.position.y=.245;root.add(body);
    for(const sign of [-1,1]){
      const nozzle=new T.Mesh(new T.CylinderGeometry(.10,.075,.28,10),yellow);
      nozzle.position.set(sign*.092,.54,0);nozzle.rotation.z=-sign*.48;root.add(nozzle);
      const cap=new T.Mesh(new T.CylinderGeometry(.093,.093,.045,10),dark);cap.rotation.x=Math.PI/2;cap.position.set(sign*.12,.53,.085);root.add(cap);
    }
    group.add(root);
  }else if(type==='postbox'){
    const root=new T.Group();root.position.set(...world(s,u+side*.065,g+1.1));root.rotation.y=Math.atan2(s.dir[0],s.dir[1])+Math.PI/2;root.name='Red historic wall post box';
    const body=new T.Mesh(new T.BoxGeometry(.34,.47,.15),red);root.add(body);
    const slot=new T.Mesh(new T.BoxGeometry(.21,.035,.018),dark);slot.position.set(0,.13,-side*.084);root.add(slot);
    group.add(root);
  }
}
const photos={
  hadid:[-262.5,-74.4],
  francis:[-688.2,-134.2],
  // Wikimedia object position near the eastern Greek Patriarchate intersection (2014 photo).
  postbox:[-681.9,-102.4],
  // Hydrant is a photographed street artifact; exact mounting position unavailable.
  hydrant:[-548,232],
};
function batchDecor(group){
  group.updateMatrixWorld(true);const parts=new Map();
  group.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    if(!parts.has(o.material))parts.set(o.material,[]);parts.get(o.material).push(g.applyMatrix4(o.matrixWorld));});
  const result=new T.Group();result.name=group.name;result.userData.noCollision=true;
  for(const [m,gs] of parts)result.add(new T.Mesh(mergeGeometries(gs),m));
  return result;
}
export function buildEightOldCityStreets(parent,b,detail,gradeAt){
  materials();
  const all=new T.Group();all.name='Eight documented Old City streets';parent.add(all);
  for(const street of eightOldCityStreets){
    const group=new T.Group();group.name=street.name;group.userData.street=street.id;all.add(group);
    const routes=regional[street.id].routes;
    for(const route of routes){
      let ss=sections(route,1.0);
      const roof=street.roof==='vault'||route.covered;
      // The Butchers' Market meets David Street and the northern souk at
      // real open junctions. Stop the SIDE masonry and shop leaves short
      // of cross-street pedestrian space; pavement itself stays connected.
      if(street.id==='lahhamin')ss=ss.filter(f=>distance(f.p,route.points[0])>3.7&&distance(f.p,route.points.at(-1))>4.0);
      steps(group,route,gradeAt);
      if(roof){
        // Tile stable structural meshes into short chunks; near detail is deferred.
        for(let i=0;i<ss.length-1;i+=26){
          const slice=ss.slice(i,Math.min(i+27,ss.length));if(slice.length<2)continue;
          const segment=new T.Group();segment.name=street.name+' • vault segment';group.add(segment);
          vaultMesh(segment,route,slice,gradeAt,street.id==='lahhamin');
          sideShell(segment,route,slice,gradeAt,street.id==='lahhamin');
          let last=0;
          for(let j=2;j<slice.length-1;j++){
            if(distance(slice[j].p,slice[last].p)<3.35)continue;
            const s=slice[j],y=gradeAt(...s.p)+.13;stoneArch(segment,s,y,.32,2.42,.92,street.id==='lahhamin');last=j;
          }
          if(street.id==='lahhamin'){
            const middle=slice[Math.floor(slice.length/2)],y=gradeAt(...middle.p);
            const far=new T.Group();
            detail.add(segment,[...middle.p.slice(0,1),y,middle.p[1]],[[55,()=>{
              const close=new T.Group();close.userData.noCollision=true;
              for(let j=2;j<slice.length-1;j+=3){
                const s=slice[j],h=gradeAt(...s.p)+.13;shutterRow(close,s,h,i+j);
                simpleBox(close,dark,s,0,h+2.82,.04,.05,.56,'Overhead steel brace');
                simpleBox(close,lamp,s,0,h+2.74,.20,.11,.28,'Small suspended market luminaire');
              }
              return batchDecor(close);
            }],[Infinity,far]]);
          }
        }
      }
    }
    // Street-level photos show walled alleys in these particular vantages.
    // Fill only missing street-facing stretches here (not an invented whole building).
    const knownFace={
      'st-francis':{p:photos.francis,r:29},
      'greek-patriarchate':{p:photos.postbox,r:21},
      'bab-hutta':{p:[-28,-310.4],r:17},
    }[street.id];
    if(knownFace)for(const r of routes){
      if(r.covered)continue;
      const ss=sections(r,1.05);let run=[];
      for(const v of ss){
        if(distance(v.p,knownFace.p)<knownFace.r)run.push(v);
        else if(run.length){if(run.length>1)sideShell(group,r,run,gradeAt);run=[];}
      }
      if(run.length>1)sideShell(group,r,run,gradeAt);
    }
    if(street.id==='bab-hadid'||street.id==='st-francis'){
      // Source photos show stone cross-lane bridges, not a solid roof.
      const near=nearestStreetRoute(street.id,street.id==='bab-hadid'?photos.hadid:photos.francis);
      for(const offset of [-3,8,17]){
        const q=plus(near.p,times(near.dir,offset)),s=nearestStreetRoute(street.id,q);
        if(s.distance>1.8)continue;
        const sec=section(s.route,s.p,s.dir),floor=gradeAt(...s.p)+.13;
        stoneArch(group,sec,floor,.6,2.8,.50);
      }
    }
    if(street.id==='latin-patriarchate'){
      const s=nearestStreetRoute(street.id,[-761.4,97.55]),sec=section(s.route,s.p,s.dir);
      stoneArch(group,sec,gradeAt(...s.p)+.1,.5,2.18,.58);
      const length=5.8,points=[plus(s.p,times(s.dir,-length/2)),plus(s.p,times(s.dir,length/2))];
      const bridge={...s.route,points};
      const span=sections(bridge,1);
      // Maintain exact mapped opening and give the overhead volume an underside.
      const ceiling=[];
      for(let i=1;i<span.length;i++){
        const a=span[i-1],b=span[i],ay=gradeAt(...a.p)+2.74,by=gradeAt(...b.p)+2.74;
        quad(ceiling,world(a,-1.15,ay),world(a,1.15,ay),world(b,1.15,by),world(b,-1.15,by));
      }
      mesh(group,'Mapped overhead building underside',ceiling,stoneMat);
    }
    if(street.id==='ararat'||street.id==='greek-patriarchate'){
      const type=street.id==='ararat'?'hydrant':'postbox',s=nearestStreetRoute(street.id,photos[type]),sec=section(s.route,s.p,s.dir);
      const m=new T.Group();m.userData.noCollision=true;group.add(m);ornaments(m,sec,gradeAt(...s.p)+.13,type);
    }
  }
  return all;
}
const enclosedRoutes=streetRoutes.filter(r=>r.covered||['vault','arches'].includes(regional[r.streetId].street.roof)).map(r=>{
  const xs=r.points.map(p=>p[0]),zs=r.points.map(p=>p[1]),m=r.halfWidth+.75;
  return {r,minX:Math.min(...xs)-m,maxX:Math.max(...xs)+m,minZ:Math.min(...zs)-m,maxZ:Math.max(...zs)+m};
});
export function eightStreetTreeOverlap(x,z){
  const p=[x,z];
  for(const {r,minX,maxX,minZ,maxZ} of enclosedRoutes){
    if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
    if(closest(r,p).distance<r.halfWidth+.75)return true;
  }
  return false;
}
export function eightStreetView(id){
  const street=regional[id];if(!street)return null;
  let route=street.routes.reduce((a,b)=>length(a.points)>length(b.points)?a:b);
  let want=route.points[Math.min(1,route.points.length-1)];
  if(id==='lahhamin')want=[-468.8,-3];
  if(id==='bab-hutta')want=[-28,-310.4];
  if(id==='bab-hadid')want=photos.hadid;
  if(id==='st-francis')want=photos.francis;
  if(id==='greek-patriarchate')want=photos.postbox;
  if(id==='ararat')want=[-548,232];
  if(id==='takiyyeh')want=[-436,-119];
  if(id==='latin-patriarchate')want=[-760,97.5];
  const s=nearestStreetRoute(id,want),target=plus(s.p,times(s.dir,['st-francis','bab-hutta','greek-patriarchate'].includes(id)?-6:6));
  const ground=p=>grade(footprint(...p,.1,.1),2026).high;
  return {title:street.street.name,position:[s.p[0],ground(s.p)+1.88,s.p[1]],focus:[target[0],ground(target)+1.77,target[1]],minDistance:1,fov:64};
}
