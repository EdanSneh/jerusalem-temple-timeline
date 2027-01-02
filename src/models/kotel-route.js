// Contemporary public paths from the same ODbL OpenStreetMap extract as
// the city. See research/kotel-pedestrian-route.md for documented access.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { footprints } from '../data/jerusalem-2026.js';
import { pointsFrom, inside, cityHeight } from './site-plan.js';
import { masonryTexture, pavingTexture, pavingMaterial } from '../textures/stone-textures.js';
import { marketPaving, marketRoutes, planMarketBays } from './jaffa-market.js';

export const gateApproachRoute={name:'Jaffa Gate approach',osm:[472110707,1550441533,265414845],halfWidth:2.4,
  points:[[-790.3,121],[-785.9,125.1],[-780.8,120.9],[-780.1,120.3],[-777.1,123],[-771.6,128.3],[-769.3,130.7],
    [-765,128.6],[-742.5,121.2],[-731.9,117.3],[-725.1,115.3],[-720.9,113.8],[-714.9,112.4],[-708.4,112.6],
    [-706,113],[-701.9,114.3],[-695.8,116.8],[-694.7,117.4],[-693.7,118.2]]};
export const jewishQuarterConnector={name:'Jewish Quarter Street',osm:4710079,halfWidth:1.6,points:[[-448.1,103.6],[-445.5,111.9]]};
export const chainRoute={name:'Chain Street',osm:277508275,halfWidth:2.1,points:[[-445.5,111.9],[-432.6,110.7],[-425.1,111],[-412.4,111.1],[-397.4,108.9],
  [-373,104.4],[-336.3,98.8],[-321.7,96.3],[-304.6,93.7],[-271.7,89.1]]};
export const kotelUpperStair={name:'HaKotel steps',osm:26493217,halfWidth:1.05,steps:true,points:[[-271.7,89.1],[-270.4,94.7],[-269.6,100.4],[-268.5,101.8]]};
export const kotelApproach={name:'HaKotel lane',osm:508242247,halfWidth:1.25,points:[[-268.5,101.8],[-263.3,104.3],[-259.5,115.5]]};
export const kotelLowerStair={name:'HaKotel lower steps',osm:659765488,halfWidth:1.08,steps:true,points:[[-259.5,115.5],[-258.6,118.3],[-257.4,118.1],[-252.4,117.1],[-251.4,117]]};
export const ravGetzStair={name:'Rav Getz steps',osm:26493216,halfWidth:1.55,steps:true,points:[[-251.4,117],[-237.6,114.3],[-232,113.2]]};
export const plazaApproach={name:'Western Wall Plaza',osm:[288016683,394161635],halfWidth:1.5,points:[[-232,113.2],[-227,112.3],[-210.8,109.2],[-203.2,107.7]]};
export const rooftopApproach={name:'Chabad Street to Galicia stairs',osm:26506011,halfWidth:1.45,points:[[-474.9,102.6],[-473.6,121],[-473.2,125.8],[-472.2,126.7]]};
export const galiciaStairs={osm:1104187000,points:[[-472.2,126.7],[-468.6,114.7]],width:1.32};
export const galiciaRoof={osm:655718796,outline:[[-451.9,98],[-463.9,98],[-468.8,98.3],[-468.8,102.7],[-468.9,114.8],[-468.6,114.7],[-457.9,113.9],
  [-457.9,111.3],[-458.1,102.8],[-448.1,102.3],[-440.8,101.9],[-434,101.7],[-432.9,101.7],[-436.7,84.2],[-448.3,85],[-452.2,85.1],[-451.9,98]]};
export const kotelNewRoutes=[gateApproachRoute,jewishQuarterConnector,chainRoute,kotelUpperStair,kotelApproach,kotelLowerStair,ravGetzStair,rooftopApproach];
export const kotelMainRoute=[gateApproachRoute,marketRoutes[0],jewishQuarterConnector,chainRoute,kotelUpperStair,kotelApproach,kotelLowerStair,ravGetzStair,plazaApproach];
// Southern Armenian Quarter alternative: pass the cathedral's street gate
// on the way toward Zion Gate, then head north through the Jewish Quarter.
export const armenianKotelRoutes=[
  {name:'Armenian Patriarchate Road',osm:[265414845,26506007,44376249,44376240,290669005,26492736],halfWidth:2.65,
   points:[[-693.7,118.2],[-693.4,118.4],[-690.2,122.2],[-686.3,127],[-683.6,131.2],[-681.7,135],[-679.1,142.2],[-677.6,152.6],[-677.1,156.7],[-677.4,162.2],[-678,167.2],[-678.9,172.1],[-679.7,178.1],[-682.2,199.4],[-677.2,204.4],[-674.6,209.7],[-673.7,211.3],[-673.1,213.2],[-671.1,228.1],[-670.3,240],[-671,253.9],[-673.5,278.5],[-677,303.9],[-682.2,332.2],[-683.4,343.8],[-684.5,377.2],[-684.6,380.1],[-683.9,386.2],[-683.4,414.1],[-682.1,459.7],[-682.1,466.6],[-682.2,480.5],[-681.6,493.5],[-681.3,506.3],[-680.8,513.5],[-679.3,519],[-677.1,522],[-676.1,522.9],[-673.1,525.5],[-668,527.1],[-618.2,529.1],[-612.1,528.6],[-604.5,527.6],[-594.3,524.5],[-588.2,524],[-580.8,526.5],[-569.8,530.8]]},
  {name:'Zion Gate Street',osm:[496167694,1545832723,290677058],halfWidth:2.1,
   points:[[-569.8,530.8],[-564.3,531.9],[-555.5,531.5],[-545.3,529.8],[-532.1,527.6],[-511.1,524.4],[-505.1,522.2],[-495.7,516],[-493.9,513.6],[-491.4,507.4],[-490.5,503.7],[-490.5,500.5],[-487.4,495.2],[-486.9,489.3],[-486.2,474.4],[-485.2,455.2],[-484.4,452],[-483.2,449.4],[-481.3,444.5]]},
  {name:'Habad Street approach',osm:[290677070,1546610951,1546610950,1546610952],halfWidth:1.45,
   points:[[-481.3,444.5],[-478.8,444.2],[-475.7,443.7],[-476.7,439.3],[-480,439.5],[-484.4,440],[-488.6,440.2]]},
  {name:'Habad Street',osm:44376195,halfWidth:1.8,
   points:[[-488.6,440.2],[-488.2,438.6],[-487.2,423],[-486.7,418.4],[-486.4,411.9],[-484.8,391.6],[-486.5,365.6],[-486.1,354.7],[-485.4,324.8],[-484.3,316.4],[-483.7,301.6],[-481.9,289.3]]},
  {name:'Jewish Quarter connector steps',osm:120425139,halfWidth:1.35,steps:true,points:[[-481.9,289.3],[-462.4,290.7]]},
  {name:'HaYehudim Street',osm:4710079,halfWidth:1.55,points:[[-462.4,290.7],[-462.4,296.3]]},
  {name:'Hurva Square approach',osm:[254576591,290730185],halfWidth:1.9,points:[[-462.4,296.3],[-454,297.2],[-437.3,298.6],[-433.3,299],[-427.7,297.9],[-427,294],[-423,290.1],[-420,282],[-412,277.8],[-408,272],[-411.2,263.2],[-401,263.6],[-400.6,252.6],[-400.1,238.9]]},
  {name:'Tiferet Israel Street',osm:[26612859,254576587],halfWidth:1.65,points:[[-400.1,238.9],[-390.6,243.3],[-377,245.6],[-373.7,246.2],[-365,247.5],[-349.5,247.9],[-329.9,246],[-323.5,249.7],[-316,255.1],[-313.7,256.7],[-311.9,259.7],[-293.8,258.4],[-287.1,255.6],[-286.5,256.6]]},
  {name:'Jewish Quarter public descent',osm:[29388393,29388399,368474893],halfWidth:1.6,steps:true,
   points:[[-286.5,256.6],[-276.4,256],[-275.4,263.1],[-252.4,261.3],[-230.5,258.8],[-233.7,227.4],[-228.7,226.4],[-231.2,208.6],[-227.1,207.7]]},
  {name:'Public plaza walkway and terrace',osm:[44171712,288016687],halfWidth:1.35,points:[[-227.1,207.7],[-223.9,207.1],[-220.7,206.5],[-217.4,205.6],[-222.1,197.6]]}
];
// Stay on the open upper prayer court before turning across its actual stair
// flight; the narrow southern boundary beside the retaining wall is not a walkable path.
// Follow the existing native public terrace's 16-step flight. The OSM
// southern walkway is a 2.74m level drop in this model, not a walkable
// continuous surface. Keep a path through the existing treads.
export const southernPlazaTerrace={name:'Western Wall Plaza terrace',osm:26492734,halfWidth:1.35,
  points:[[-222.1,197.6],[-223.5,191],[-223.5,185],[-219.3,173],[-217.6,163],[-219.5,153],[-219,148.1],[-211.1,146.56],[-203.2,145]]};
export const kotelArmenianRoute=[gateApproachRoute,...armenianKotelRoutes,southernPlazaTerrace];
export function nearArmenianRoute(x,z,radius=2.8) {
  return armenianKotelRoutes.some(r=>r.points.slice(1).some((b,i)=>{
    const a=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<radius;
  }));
}
export const routeLength=route=>route.points.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-route.points[i-1][0],p[1]-route.points[i-1][1]):sum,0);
const mapped=footprints.map(([id,height,style,flat])=>({id,height,style,points:pointsFrom(flat)})).filter(b=>b.points.some(([x,z])=>x>-815&&x<-220&&z>70&&z<147));
const chainShops=new Set([290733221,1393302728,1393310549,1393310559,1393310560,1393364241,1393371462,1393371463,1393371464,1393371471,1393371475,1393388461,
  1393391225,1393391228,1393391230,1393391231,1393391232,1393391238,1393966577]);
export const kotelStairHost=394161631;
export const armenianRoadHost=1392907903;
export const planKotelBays=(block,gradeAt)=>planMarketBays(block,gradeAt,{routes:[chainRoute],candidates:chainShops,mappedBlocks:mapped});
const armenianMapped=footprints.map(([id,height,style,flat])=>({id,height,style,points:pointsFrom(flat)})).filter(b=>b.points.some(([x,z])=>x>-730&&x<-200&&z>110&&z<550));
export const kotelPaving=()=>[...marketPaving(kotelNewRoutes,mapped,'kotel-setts'),...marketPaving(armenianKotelRoutes,armenianMapped,'kotel-setts')];
// Stone shoulders between the pedestrian core and neighboring mapped
// facades. The detailed narrow sett lane remains distinct on top.
export const kotelShoulders=()=>marketPaving([ {...chainRoute,halfWidth:3.45}, {...rooftopApproach,halfWidth:2.20}],mapped,'kotel-shoulder');
export function wornLimestoneTexture() {
  const size=256,bytes=new Uint8Array(size*size*4);
  let seed=2921;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const rows=7;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const ry=y/size*rows,row=Math.floor(ry);
    const wave=Math.sin(x*.061+row*2.7)*.025, fy=ry-row+wave;
    const offset=(row%2)*.42+Math.sin(row*3.1)*.13;
    const nx=x/size*5+offset,cell=Math.floor(nx);
    const left=cell+Math.sin(cell*2.3+row*1.8)*.11;
    const right=cell+1+Math.sin((cell+1)*2.3+row*1.8)*.11;
    const fx=(nx-left)/(right-left),ed=Math.min(fx,1-fx,fy,1-fy);
    const noise=(rnd()-.5)*25;
    const broad=Math.sin(x*.07+y*.047)*5+Math.sin(x*.13-y*.08)*3;
    const tone=220+10*Math.sin(cell*26.4+row*9.4)+broad+noise;
    const v=ed<.025?154+noise:ed<.055?tone-14:tone;
    const i=4*(y*size+x);bytes[i]=v;bytes[i+1]=v-4;bytes[i+2]=v-11;bytes[i+3]=255;
  }
  const map=new THREE.DataTexture(bytes,size,size);map.name='Weathered ashlar limestone';
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.anisotropy=8;map.needsUpdate=true;return map;
}

export function oldCitySettsTexture() {
  // Weathered small Jerusalem limestone setts: physically tiled, procedural
  // surface in measured street scale. No Google panorama pixels are used.
  const size=192, bytes=new Uint8Array(size*size*4);
  let seed=918;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=Math.floor(y/27.43), offset=(row%2)*18.7;
    const column=Math.floor((x+offset)/37.4);
    const u=((x+offset)%37.4)/37.4,v=(y%27.43)/27.43;
    const bevel=Math.min(u,1-u,v,1-v);
    const tone=202+(Math.sin(column*48.1+row*39.3)+1)*10+8*Math.sin(x*.09+y*.15);
    const colour=bevel<.032?133:Math.min(255,tone+(bevel<.066?14:0)+(rnd()-.5)*12);
    const i=4*(y*size+x);bytes[i]=colour;bytes[i+1]=colour-4;bytes[i+2]=colour-10;bytes[i+3]=255;
  }
  const map=new THREE.DataTexture(bytes,size,size);map.name='Weathered limestone setts';map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.anisotropy=8;map.needsUpdate=true;return map;
}

const lerp=(a,c,t)=>[THREE.MathUtils.lerp(a[0],c[0],t),THREE.MathUtils.lerp(a[1],c[1],t)];
function newGroup(parent,name){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
function stairSegment(b,a,c,half,gradeAt,stone,rail) {
  // Step surfaces follow the existing terrain continuously and never tunnel
  // through a raised native plaza. Tread count follows schematic elevation,
  // not a claim that the historical survey listed an exact number.
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const count=Math.max(1,Math.ceil(length/.28),Math.ceil(Math.abs(gradeAt(...c)-gradeAt(...a))/.17));
  const dx=(c[0]-a[0])/length,dz=(c[1]-a[1])/length,yaw=Math.atan2(dx,dz);
  let prev;
  for(let i=0;i<count;i++){
    const p=lerp(a,c,i/count),q=lerp(a,c,(i+1)/count),m=lerp(p,q,.5);
    const edge=.80; // shoulders stay within the mapped path
    const height=Math.max(...[p,m,q].flatMap(r=>[-1,0,1].map(side=>gradeAt(r[0]+dz*side*half*edge,r[1]-dx*side*half*edge))))+.13;
    b.box(stone,m[0],height-.20,m[1],half*2,.40,length/count+.012,yaw);
    if(i%6===0){for(const sign of [-1,1]){
      const x=m[0]+dz*sign*(half-.12),z=m[1]-dx*sign*(half-.12);b.box(rail,x,height+.42,z,.052,.86,.052);
    }}
    if(prev!==undefined&&i%6===0){
      for(const sign of [-1,1]){
        const u=lerp(a,c,(i-5.5)/count),v=m,
          ax=u[0]+dz*sign*(half-.12),az=u[1]-dx*sign*(half-.12),bx=v[0]+dz*sign*(half-.12),bz=v[1]-dx*sign*(half-.12);
        const start=new THREE.Vector3(ax,gradeAt(...u)+.97,az),end=new THREE.Vector3(bx,height+.84,bz);
        const bar=new THREE.CylinderGeometry(.025,.025,start.distanceTo(end),6);
        bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize()));
        const mid=start.clone().lerp(end,.5);b.solid(bar,rail,mid.x,mid.y,mid.z);
      }
    }
    prev=height;
  }
  return count;
}
function vault(b,a,c,gradeAt,stone) {
  // The 2011 panorama at the western Chain Street turn shows a vaulted
  // passage. Keep this short representative bay rather than inventing the
  // unknown extent of its roof. The opening remains full-width and human-sized.
  const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  const shape=new THREE.Shape(),r=1.62;
  shape.moveTo(-r,0);shape.absellipse(0,0,r,r*.85,Math.PI,0,true);shape.lineTo(r+.32,0);
  shape.absellipse(0,0,r+.32,r*.85+.32,0,Math.PI,false);shape.closePath();
  const geom=new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:12});
  const uv=geom.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.45,uv.getY(i)/2.1);
  const level=Math.max(gradeAt(...a),gradeAt(...c))+2.35;
  b.solid(geom,stone,a[0],level,a[1],angle);
  // Two short masonry jambs only, outside the lane centre; neighboring
  // mapped walls are the actual lateral supports.
  for(const sign of [-1,1]){
    const x=(a[0]+c[0])/2+Math.cos(angle)*sign*(r+.18),z=(a[1]+c[1])/2-Math.sin(angle)*sign*(r+.18);
    b.box(stone,x,level-1.12,z,.28,2.24,length,angle);
  }
}

// The mapped public approach intersects a small building polygon. Preserve
// its upper masonry and model the pedestrian entrance as a simple covered
// stone portal, not as a detailed screening facility. Its interior and any
// access-control equipment are intentionally not reconstructed.
function buildPublicPortal(parent,b,gradeAt,stone,tread) {
  const entry=newGroup(parent,'Western Wall public approach portal');b.use(entry);
  const outline=pointsFrom(footprints.find(p=>p[0]===kotelStairHost)[3]);
  const start=[-257.4,118.1],end=[-251.4,117];
  const floor=Math.max(...kotelLowerStair.points.map(p=>gradeAt(...p)));
  const top=floor+4.5;
  b.slab(outline,top,.65,stone);
  // A broad shallow stone hood frames the public-facing entrance: visual
  // interpretation from the documented archway, not a reconstruction of
  // screening equipment or interior layout.
  const dx=end[0]-start[0],dz=end[1]-start[1],len=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
  for(const sign of [-1,1]){
    const x=start[0]+Math.cos(a)*sign*1.36,z=start[1]-Math.sin(a)*sign*1.36;
    b.box(tread,x,floor+1.65,z,.43,3.3,.76,a);
  }
  const ring=new THREE.Shape(),r=1.12;
  ring.moveTo(-r,0);ring.absellipse(0,0,r,.76,Math.PI,0,true);ring.lineTo(r+.26,0);ring.absellipse(0,0,r+.26,1.02,0,Math.PI,false);ring.closePath();
  const arc=new THREE.ExtrudeGeometry(ring,{depth:.40,bevelEnabled:false,curveSegments:16});
  b.solid(arc,tread,start[0],floor+2.55,start[1],a);
  b.flushParts();return entry;
}
// Galicia is a rooftop over historic market fabric, not a freestanding
// elevated plaza. Represent the otherwise unmapped supporting masonry only
// between known public lanes. The unseen rooms/ownership are not inferred.
function roofSupportMasonry(b,roofY,gradeAt,stone) {
  const roads=[marketRoutes[0].points,jewishQuarterConnector.points,rooftopApproach.points,galiciaStairs.points,
    [[-468.1,12.6],[-467.5,24.5],[-463.9,98],[-463.7,102.8]],
    [[-463.5,-16.1],[-458.1,102.8],[-457.9,111.3],[-457.9,113.9],[-457.1,120]],
    [[-446,81.8],[-448.3,85],[-448.1,102.3],[-448.1,103.6],[-445.5,111.9]],
    [[-437.4,79.7],[-436.7,84.2],[-434,101.7],[-432.6,110.7]]];
  function distance(x,z,a,c){
    const dx=c[0]-a[0],dz=c[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-dx*k,z-a[1]-dz*k);
  }
  const clear=(x,z)=>roads.every(r=>r.slice(1).every((c,i)=>distance(x,z,r[i],c)>2.0));
  const size=1.15,parts=[];
  for(let z=84.5;z<114.9;z+=size){
    let start=null;
    for(let x=-469;x<=-432.2+size;x+=size){
      const corners=[[x,z],[x+size,z],[x,z+size],[x+size,z+size]];
      const valid=x<=-432.2&&corners.every(p=>inside(...p,galiciaRoof.outline)&&clear(...p)&&!mapped.some(block=>inside(...p,block.points)));
      if(valid&&start===null)start=x;
      if(!valid&&start!==null){
        const w=x-start,px=start+w/2,pz=z+size/2,y=gradeAt(px,pz)-.3,h=roofY-.34-y;
        if(h>.15){
          const geometry=new THREE.BoxGeometry(w,h,size+.006).toNonIndexed();geometry.translate(px,y+h/2,pz);
          const {position,normal,uv}=geometry.attributes;
          for(let i=0;i<position.count;i++){
            const x=position.getX(i),yy=position.getY(i),z=position.getZ(i);
            uv.setXY(i,(Math.abs(normal.getX(i))>.9?z:x)/3.1,(Math.abs(normal.getY(i))>.9?z:yy)/2.3);
          }
          parts.push(geometry);
        }
        start=null;
      }
    }
  }
  if(parts.length)b.solid(mergeGeometries(parts),stone,0,0,0);
}

// OSM way 44376249 explicitly records a public road tunnel with 2.2m
// width and 2.9m clearance. Keep mapped upper building and both flanking
// masonry masses instead of representing the overhead block as a solid wall.
function armenianCoveredRoad(parent,b,gradeAt,stone) {
  const host=newGroup(parent,'Armenian Patriarchate covered road');b.use(host);
  const outline=pointsFrom(footprints.find(p=>p[0]===armenianRoadHost)[3]);
  const [a,c]=[[-677,303.9],[-682.2,332.2]],length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const dx=(c[0]-a[0])/length,dz=(c[1]-a[1])/length,yaw=Math.atan2(dx,dz);
  const bottom=Math.min(...outline.map(p=>gradeAt(...p)))-.2;
  const ceiling=Math.max(gradeAt(...a),gradeAt(...c))+2.92;
  b.slab(outline,ceiling+5.7,5.7,stone);
  // End outlines remain exactly the mapped host. The narrow road tube
  // follows the mapped centreline; sides are clipped by the host envelope.
  for(const sign of [-1,1]){
    const boundary=outline.map(p=>({p,offset:(p[0]-a[0])*dz-(p[1]-a[1])*dx}));
    const outer=boundary.filter(v=>v.offset*sign>0).map(v=>v.p);
    const u=[a[0]+dz*sign*1.15,a[1]-dx*sign*1.15],v=[c[0]+dz*sign*1.15,c[1]-dx*sign*1.15];
    const proj=p=>(p[0]-a[0])*dx+(p[1]-a[1])*dz;
    outer.sort((p,q)=>proj(p)-proj(q));
    if(outer.length===2){
      const insideStart=[u[0]+dx*proj(outer[0]),u[1]+dz*proj(outer[0])];
      const insideEnd=[u[0]+dx*proj(outer[1]),u[1]+dz*proj(outer[1])];
      b.slab([outer[0],outer[1],insideEnd,insideStart],ceiling,ceiling-bottom,stone);
    }
  }
  b.flushParts();
}

// Modern archaeological enclosure: the surveyed exterior is extant in
// fragments; exact surviving elevations along it are not documented here.
function buildGermanChurchRemains(parent,b,gradeAt,stone) {
  const g=newGroup(parent,'St Mary of the Germans archaeological remains');b.use(g);
  const outline=pointsFrom(footprints.find(p=>p[0]===290733222)[3]);
  const lowWalls=[[0,1,1.5],[1,2,1.0],[2,3,.75],[3,4,1.2],[4,5,1.7],[5,6,1.3],[6,7,.9],[8,9,2.2],[9,10,1.1],[10,11,1.4],[11,12,1.6],[12,0,1.2]];
  for(const [i,j,h] of lowWalls){
    const a=outline[i],c=outline[j],x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;
    const y=gradeAt(x,z)-.2,len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    b.box(stone,x,y+h/2,z,.7,h,len,Math.atan2(c[0]-a[0],c[1]-a[1]));
  }
  b.flushParts();
}

export function buildKotelRoute(parent,b,gradeAt) {
  const stone=b.material(0xcdbda0);stone.map=masonryTexture();
  const tread=b.material(0xcbbfa8,.96),metal=b.material(0x626762,.74,.42);
  const roofPaving=pavingMaterial({color:0xc9bfaa,map:pavingTexture({ground:true}),roughness:.95});
  const stairs=newGroup(parent,'Kotel public stairs'),chain=newGroup(parent,'chain-street');
  chain.userData.landmark='chain-street';b.use(chain);
  // Short arch near the precisely recorded market turn. Lower visible floor
  // remains the shared street paving. No standing obstacle on the centerline.
  vault(b,[-444.3,111.8],[-438.5,111.25],gradeAt,stone);b.flushParts();b.use(stairs);
  let count=0;
  for(const route of [kotelUpperStair,kotelLowerStair,ravGetzStair,...armenianKotelRoutes.filter(r=>r.steps)]){
    for(let i=1;i<route.points.length;i++)count+=stairSegment(b,route.points[i-1],route.points[i],route.halfWidth,gradeAt,tread,metal);
  }
  b.flushParts();
  stairs.userData.stepCount=count;
  buildPublicPortal(parent,b,gradeAt,stone,tread);
  armenianCoveredRoad(parent,b,gradeAt,stone);
  buildGermanChurchRemains(parent,b,gradeAt,stone);
  const roof=newGroup(parent,'Galicia public rooftops');b.use(roof);
  const [a,c]=galiciaStairs.points;
  const bottom=gradeAt(...a)+.12, high=Math.max(...galiciaRoof.outline.map(p=>gradeAt(...p)));
  const roofY=Math.max(bottom+4.25,high+3.6);
  roof.userData.roofY=roofY;roof.userData.bottom=bottom;
  // The actual public polygon belongs on the roof level over the narrow
  // souks. It is a thin masonry deck, not an obstructive extruded building.
  b.slab(galiciaRoof.outline,roofY,.34,stone,{top:roofPaving,spacing:2.2});
  roofSupportMasonry(b,roofY,gradeAt,stone);
  // Keep low parapets around the public perimeter with an opening exactly
  // where the mapped stair meets the deck. No other private stair accesses.
  for(let i=0;i<galiciaRoof.outline.length;i++){
    let p=galiciaRoof.outline[i],q=galiciaRoof.outline[(i+1)%galiciaRoof.outline.length];
    const length=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if(length<.30)continue;
    const atStart=Math.hypot(p[0]-c[0],p[1]-c[1])<1.0,atEnd=Math.hypot(q[0]-c[0],q[1]-c[1])<1.0;
    if((atStart||atEnd)&&length<1.5)continue;
    if(atStart)p=lerp(p,q,Math.min(.8,1.07/length));
    if(atEnd)q=lerp(q,p,Math.min(.8,1.07/length));
    b.boxBetween(tread,p,q,roofY+.37,.74,.22);
    b.boxBetween(tread,p,q,roofY+.78,.12,.30);
  }
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/length,dz=(c[1]-a[1])/length;
  const yaw=Math.atan2(dx,dz),n=Math.ceil((roofY-bottom)/.17),run=length/n;
  for(let i=0;i<n;i++){
    const at=lerp(a,c,(i+.5)/n),y=bottom+(i+1)*(roofY-bottom)/n;
    b.box(metal,at[0],y-.07,at[1],galiciaStairs.width,.14,run+.025,yaw);
    if(i>=4&&(i%4===0||i===n-1))for(const sign of [-1,1]){
      b.box(metal,at[0]+dz*sign*(galiciaStairs.width/2-.045),y+.45,at[1]-dx*sign*(galiciaStairs.width/2-.045),.05,.9,.05);
    }
  }
  for(const sign of [-1,1]){
    const first=lerp(a,c,4/n);
    const s=new THREE.Vector3(first[0]+dz*sign*.61,bottom+(roofY-bottom)*4/n+.92,first[1]-dx*sign*.61);
    const e=new THREE.Vector3(c[0]+dz*sign*.61,roofY+.92,c[1]-dx*sign*.61);
    const rail=new THREE.CylinderGeometry(.035,.035,s.distanceTo(e),8);
    rail.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),e.clone().sub(s).normalize()));
    const m=s.clone().lerp(e,.5);b.solid(rail,metal,m.x,m.y,m.z);
    const stringer=new THREE.BoxGeometry(.12,s.distanceTo(e),.18);
    stringer.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),e.clone().sub(s).normalize()));
    b.solid(stringer,metal,m.x,m.y-1.03,m.z);
  }
  b.box(metal,a[0],bottom-.065,a[1],1.75,.13,1.30,yaw);
  b.box(metal,c[0],roofY-.06,c[1],galiciaStairs.width,.12,.82,yaw);
  // Stone support piers at the outer roof perimeter, avoiding mapped street
  // centres. They do not enclose invented private rooms or obstruct souks.
  for(const [x,z] of [[-468.1,99.2],[-466.8,112.1],[-451.5,86.3],[-437.4,86.1],[-435.6,100.9]]){
    if(!inside(x,z,galiciaRoof.outline))continue;
    const y=gradeAt(x,z),h=roofY-y;
    if(h>1)b.box(tread,x,y+h/2,z,.48,h,.48);
  }
  b.flushParts();
  return {roof,stairs,chain,roofY,bottom};
}
