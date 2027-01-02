// Modern Jaffa Gate forecourt. OSM way 1544960780 and retained host
// footprints; photo-based schematic detail, no imported photographic pixels.
import * as THREE from 'three';

export const jaffaSquareOSM=1544960780;
export const jaffaSquareOutline=[-779.3,116.8,-774.7,115,-777.3,110,-771.8,107.4,-768.5,113.1,-758.7,108.5,-757.3,107.8,-756.6,107.5,-754.1,106.2,-751.4,106,-738.9,104.6,-730.2,103.8,-729.6,102.7,-724.9,102.5,-722.6,102.2,-721.6,106.8,-710.1,106,-705.7,108,-679.3,108.1,-679.4,117.2,-679.3,130.5,-672.2,130.3,-672.1,132.9,-673.5,133.1,-672.1,153.5,-676.5,153.7,-677.1,146.5,-677.8,142.6,-679,138.6,-683.8,128.3,-686.5,123.9,-689.5,120.3,-692.1,117.6,-694.9,115.7,-698,114.3,-701.8,113.1,-709.2,111.7,-713.4,111.4,-717.1,111.7,-721.4,113,-734.9,116.8,-743.9,119.9,-753.7,123,-768.6,127.9,-771.6,128.3,-773.4,128.7,-780.8,120.9,-782.2,119.6,-779,118.2];


// Only identified plaza-facing walls of existing buildings. The hotel's
// long face and clipped corner, adjacent arched tourist-information/shops,
// and shop/hostel block at David Street are identifiable in the 2019 photos.
export const jaffaEntryFrontages=new Map([
  [290812336,new Map([[2,'imperial'],[3,'imperial']])],
  [290812408,new Map([[3,'hotel']])],
  [1393420835,new Map([[2,'information']])],
  [1392903902,new Map([[3,'hotel']])],
  [1393928801,new Map([[6,'shops']])],
  [1393747403,new Map([[2,'shops']])],
]);
export function entryMaterials(b){
  const frame=b.material(0xc5b49a), iron=b.material(0x363d3b,.57,.42);
  frame.name='Jaffa entry facade stone trim';iron.name='Jaffa entry balcony ironwork';
  return {frame,glass:b.material(0x42453e,.7),
    deep:b.material(0x353932),iron,
    shutter:b.material(0x697c69),awning:b.material(0x868273),display:b.material(0xa06447),
    sill:b.material(0x9f9888)};
}
function archShape(w,h,rounded=true){
  const r=w/2, spring=h-(rounded?r:.38),s=new THREE.Shape();
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,spring);
  if(rounded)s.absellipse(0,spring,r,h-spring,0,Math.PI,false);
  else s.quadraticCurveTo(0,h,-r,spring);
  s.closePath();return s;
}
const roundOpening=new THREE.ShapeGeometry(archShape(1,1,true),8);
const segmentalOpening=new THREE.ShapeGeometry(archShape(1,1,false),8);
// Build against the host's actual face, never a new oversized building.
// Shallow painted/shadowed openings depict storefront facing, not invented
// interiors. Distinctive iron balconies, limestone jambs and cornices.
export function buildEntryFrontage(b,m,block,edge,cw,grade){
  const kind=jaffaEntryFrontages.get(block.id)?.get(edge);
  if(!kind)return false;
  const [x,z]=block.points[edge],[ex,ez]=block.points[(edge+1)%block.points.length],
    length=Math.hypot(ex-x,ez-z);
  if(length<2.2)return false;
  const dx=(ex-x)/length,dz=(ez-z)/length,nx=(cw?-1:1)*dz,nz=(cw?1:-1)*dx,
    yaw=Math.atan2(nx,nz),at=(t,h,v)=>[x+dx*t+nx*v,h,z+dz*t+nz*v],
    box=(mat,t,y,v,w,h,d)=>b.box(mat,...at(t,y,v),w,h,d,yaw),
    face=(mat,t,y,v,w,h,rounded)=>b.part(rounded?roundOpening:segmentalOpening,mat,...at(t,y,v),w,h,1,yaw);
  const imperial=kind==='imperial', info=kind==='information', hotel=imperial||kind==='hotel';
  const count=info?2:Math.max(1,Math.round(length/(imperial?4.15:3.2))),pitch=length/count;
  const bottom=grade(x+dx*length/2+nx*.12,z+dz*length/2+nz*.12)+.13;
  for(let i=0;i<count;i++){
    const t=(i+.5)*pitch,ground=grade(x+dx*t+nx*.12,z+dz*t+nz*.12)+.15,
      width=Math.min(info?3.9:2.75,pitch-.55),h=Math.min(info?2.75:2.6,block.top-ground-.28);
    if(width<1.2||h<1.65)continue;
    face(m.frame,t,ground,.035,width+.26,h+.16,true);
    face(m.deep,t,ground+.06,.065,width,h-.04,true);
    box(m.shutter,t,ground+.8,.095,width-.12,1.50,.07);
    // Dark shop doors/grilles, articulated limestone arches and raised sill.
    for(const off of [-1,1])box(m.frame,t+off*(width*.5+.055),ground+.92,.08,.16,1.84,.18);
    box(m.iron,t,ground+1.35,.15,width,.045,.045);
    if(info){
      // Distinctive fan-shaped grilles sit in the two semicircular arches.
      for(let j=0;j<7;j++){
        const u=(j-3)*width/8;
        box(m.iron,t+u,ground+1.76,.10,.026,.66-.24*Math.abs(u)/(width/2),.035);
      }
    }else{
      const awningWidth=Math.min(pitch-.16,width+.18);
      box(m.awning,t,ground+2.14,.28,awningWidth,.12,.49);
      box(m.iron,t,ground+2.04,.51,awningWidth,.055,.05);
      box(m.display,t-width*.30,ground+.67,.17,.23,1.02,.13);
    }
    for(let yy=bottom+3.65;hotel&&yy+1.78<block.top-.30;yy+=2.85){
      const ww=Math.min(1.48,pitch-.53),hh=1.79;
      if(imperial){box(m.frame,t,yy+hh/2,.055,ww+.29,hh+.31,.16);box(m.glass,t,yy+hh/2,.15,ww,hh,.035);}
      else {face(m.frame,t,yy-.05,.05,ww+.22,hh+.22,true);face(m.glass,t,yy,.09,ww,hh,true);}
      box(m.frame,t,yy+hh+.10,.15,ww+.45,.15,.30);
      box(m.sill,t,yy-.06,.33,ww+.46,.16,.59);
      for(const off of [-1,1])box(m.iron,t+off*(ww*.5+.18),yy+.32,.34,.035,.55,.47);
      for(let k=0;k<7;k++)box(m.iron,t+(k/6-.5)*(ww+.28),yy+.28,.60,.024,.57,.024);
      box(m.iron,t,yy+.57,.60,ww+.36,.055,.055);
    }
  }
  for(let y=bottom+3.25;hotel&&y<block.top-.3;y+=2.85)box(m.frame,length/2,y,.12,length,.14,.22);
  return true;
}

// Actual northern/eastern moat retaining edge, OSM 1084488110 and
// northern portion of 290669977. The exposed approach section is cut into
// the terrain; the schematic inner edge stops before the citadel model.
export const jaffaMoatOuter=[[-771,134.4],[-759.8,140.5],[-740.8,132.2],[-722.5,124.1],[-713.3,119],[-707.1,119.9],[-706.2,124.2],[-699.2,122.2],[-690.7,142.2],[-684.7,154.9],[-686.3,192.8]];
export const jaffaMoatInner=[[-700,188],[-700,157],[-714,150],[-728,148],[-743,149.8],[-755,151],[-766,145]];
export const jaffaMoatOutline=[...jaffaMoatOuter,...jaffaMoatInner];
const moatPoints=jaffaMoatOutline.map(p=>new THREE.Vector2(...p));
const eps=1e-7;
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.y)-(b.y-a.y)*(p.x-a.x);

// Subtract only the local polygon from existing indexed ground triangles.
// Keep all unaffected indices and vertex attributes, interpolate only the
// few clipped faces. The same hole is applied to both terrain and substrate.
export const cutJaffaMoat=geometry=>cutGroundPolygon(geometry,jaffaMoatOutline);
export function cutGroundPolygon(geometry,outline){
  const points=outline.map(p=>new THREE.Vector2(...p)),cuts=THREE.ShapeUtils.triangulateShape(points,[]).map(tri=>tri.map(i=>points[i]));
  const xMin=Math.min(...outline.map(p=>p[0]))-.1,xMax=Math.max(...outline.map(p=>p[0]))+.1,zMin=Math.min(...outline.map(p=>p[1]))-.1,zMax=Math.max(...outline.map(p=>p[1]))+.1;
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  if(bounds.max.x<xMin||bounds.min.x>xMax||bounds.max.z<zMin||bounds.min.z>zMax)return geometry;
  const index=geometry.index, pos=geometry.attributes.position;
  if(!index)return geometry;
  const attrs=Object.entries(geometry.attributes).map(([n,a])=>[n,a,Array.from(a.array)]);
  const output=[];
  function vert(i){return {x:pos.getX(i),z:pos.getZ(i),weights:[[i,1]],index:i};}
  function mix(a,b,t){return {x:THREE.MathUtils.lerp(a.x,b.x,t),z:THREE.MathUtils.lerp(a.z,b.z,t),weights:[...a.weights.map(([i,w])=>[i,w*(1-t)]),...b.weights.map(([i,w])=>[i,w*t])]};}
  function clip(poly,distance,keep){
    const out=[];let a=poly.at(-1),da=distance(a);
    for(const b of poly){const db=distance(b),ia=keep(da),ib=keep(db);if(ia!==ib)out.push(mix(a,b,da/(da-db)));if(ib)out.push(b);a=b;da=db;}return out;
  }
  function emit(v){
    if(v.index!==undefined)return v.index;
    const i=attrs[0][2].length/attrs[0][1].itemSize;
    for(const [,attr,array] of attrs)for(let j=0;j<attr.itemSize;j++)array.push(v.weights.reduce((sum,[id,w])=>sum+attr.array[id*attr.itemSize+j]*w,0));
    v.index=i;return i;
  }
  for(let i=0;i<index.count;i+=3){
    const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)], tri=ids.map(vert);
    if(tri.every(v=>v.x<xMin)||tri.every(v=>v.x>xMax)||tri.every(v=>v.z<zMin)||tri.every(v=>v.z>zMax)){output.push(...ids);continue;}
    let parts=[tri];
    for(const cut of cuts){
      const sign=(cut[1].x-cut[0].x)*(cut[2].y-cut[0].y)-(cut[1].y-cut[0].y)*(cut[2].x-cut[0].x)>=0?1:-1;
      const next=[];
      for(const polygon of parts){
        let remain=polygon;
        for(let edge=0;edge<3&&remain.length>=3;edge++){
          const a=cut[edge],b=cut[(edge+1)%3],dist=v=>sign*cross(a,b,v);
          if(remain.every(v=>dist(v)<=eps)){next.push(remain);remain=[];break;}
          if(remain.every(v=>dist(v)>=-eps))continue;
          const outside=clip(remain,dist,v=>v<=0);if(outside.length>=3)next.push(outside);
          remain=clip(remain,dist,v=>v>=0);
        }
      }
      parts=next;if(!parts.length)break;
    }
    for(const polygon of parts)for(let j=1;j<polygon.length-1;j++){
      const [a,b,c]=[polygon[0],polygon[j],polygon[j+1]];
      if(Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))>eps)output.push(emit(a),emit(b),emit(c));
    }
  }
  const result=new THREE.BufferGeometry();
  for(const [name,attr,data]of attrs)result.setAttribute(name,new THREE.BufferAttribute(new attr.array.constructor(data),attr.itemSize,attr.normalized));
  result.setIndex(output);result.computeBoundingBox();result.computeBoundingSphere();return result;
}

// The dry excavation has irregular compact gravel, dusty earth, exposed
// limestone and sparse low ground cover (2019 Tower of David moat photos).
// A single map is registered to the existing floor's metric bounding box;
// broad variation never repeats in obvious tiles. No photographs or new
// geometry are used, so the original terrain cut and collision stay intact.
export function jaffaMoatFloorTexture(){
  const n=768,pixels=new Uint8Array(n*n*4);
  const xs=jaffaMoatOutline.map(p=>p[0]),zs=jaffaMoatOutline.map(p=>p[1]);
  const minX=Math.min(...xs),minZ=Math.min(...zs),w=Math.max(...xs)-minX,d=Math.max(...zs)-minZ;
  const hash=(x,z,seed=0)=>{
    let h=Math.imul(x|0,1597334677)^Math.imul(z|0,3812015801)^Math.imul(seed+1,2798796415);
    h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);
    return ((h^(h>>>16))>>>0)/4294967295;
  };
  const smooth=t=>t*t*(3-2*t);
  function noise(x,z,s,seed){
    x/=s;z/=s;const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(i,j,seed),hash(i+1,j,seed),u),
      THREE.MathUtils.lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v);
  }
  function mix(a,c,t){return a.map((v,i)=>THREE.MathUtils.lerp(v,c[i],t));}
  const dust=[169,152,122],gravel=[197,186,162],limestone=[217,210,191],plants=[112,124,76];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const X=minX+(x+.5)/n*w,Z=minZ+(y+.5)/n*d;
    const large=noise(X,Z,9.5,12),medium=noise(X,Z,2.5,43),fine=noise(X,Z,.59,71);
    const exposed=THREE.MathUtils.smoothstep(.54*large+.34*medium+.12*fine,.50,.76);
    const grain=hash(x,y,123)+.35*(fine-.5);
    let colour=mix(dust,gravel,THREE.MathUtils.clamp(.23+.73*medium+.35*large,0,1));
    colour=mix(colour,limestone,exposed);
    const lowCover=THREE.MathUtils.smoothstep(.65*noise(X,Z,1.5,95)+.35*noise(X,Z,.38,96),.69,.90)*(1-exposed*.72);
    colour=mix(colour,plants,lowCover*.88);
    // Small pale gravel and exposed flakes scattered over compacted earth.
    const variation=(grain-.5)*(exposed>.7?24:43)+(fine-.5)*13;
    for(let c=0;c<3;c++)pixels[(y*n+x)*4+c]=Math.round(THREE.MathUtils.clamp(colour[c]+variation,0,255));
    pixels[(y*n+x)*4+3]=255;
  }
  const map=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
  map.name='Citadel moat compact gravel, exposed limestone and sparse ground cover';
  map.colorSpace=THREE.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.anisotropy=8;map.needsUpdate=true;
  return {map,minX,minZ,w,d};
}
export function buildJaffaMoat(parent,b,gradeAt){
  const group=new THREE.Group();group.name='Jaffa Gate citadel dry moat';parent.add(group);b.use(group);
  const stone=b.material(0xa89982),cap=b.material(0xcbbaa0),iron=b.material(0x3b403e,.63,.48),earth=b.material(0xffffff,.98);
  const finish=jaffaMoatFloorTexture();earth.map=finish.map;
  earth.name='Citadel dry moat floor';stone.name='Citadel moat retaining masonry';iron.name='Citadel moat iron guardrail';
  const depth=5.5, floor=new THREE.ShapeGeometry(new THREE.Shape(moatPoints),8);
  floor.rotateX(Math.PI/2);
  const pos=floor.attributes.position,uv=floor.attributes.uv;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,gradeAt(x,z)-depth);uv.setXY(i,(x-finish.minX)/finish.w,(z-finish.minZ)/finish.d);}
  // ShapeGeometry points downward after the rotation; reverse its winding.
  if(floor.index){for(let i=0;i<floor.index.count;i+=3){const a=floor.index.getX(i+1);floor.index.setX(i+1,floor.index.getX(i+2));floor.index.setX(i+2,a);}}
  floor.computeVertexNormals();b.solid(floor,earth,0,0,0);
  const edges=[...jaffaMoatOutline,jaffaMoatOutline[0]];
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],c=edges[i],outer=i<jaffaMoatOuter.length,span=Math.hypot(c[0]-a[0],c[1]-a[1]),steps=Math.ceil(span/1.55);
    for(let j=0;j<steps;j++){
      const p=[THREE.MathUtils.lerp(a[0],c[0],j/steps),THREE.MathUtils.lerp(a[1],c[1],j/steps)],q=[THREE.MathUtils.lerp(a[0],c[0],(j+1)/steps),THREE.MathUtils.lerp(a[1],c[1],(j+1)/steps)];
      const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,y=gradeAt(x,z);
      b.boxBetween(stone,p,q,y-depth/2+.24,depth+.6,.54);
      if(outer){
        b.boxBetween(cap,p,q,y+.44,.28,.74);
        b.boxBetween(iron,p,q,y+1.03,.055,.065);
        b.boxBetween(iron,p,q,y+.63,.04,.06);
        const dx=q[0]-p[0],dz=q[1]-p[1],yaw=-Math.atan2(dz,dx);
        for(let k=0;k<4;k++)b.box(iron,p[0]+dx*k/4,y+.80,p[1]+dz*k/4,.035,.45,.035,yaw);
      }
    }
  }
  b.flushParts();return group;
}
