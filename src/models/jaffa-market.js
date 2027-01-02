// David Street and Christian Quarter Street, projected from OSM ways
// 279685572 and 26492706 (© OpenStreetMap contributors, ODbL).
// The modern storefront details are interpretive, not a survey of individual shops.
import * as THREE from 'three';
import { footprints } from '../data/jerusalem-2026.js';
import { inside, pointsFrom } from './site-plan.js';

export const marketRoutes = [
  { name: 'David Street', osm: 279685572, halfWidth: 2.65, points: [
    [-693.7,118.2],[-684,111.9],[-675,111.7],[-654.5,112.4],[-631.4,112.9],[-614.8,111.6],
    [-612.5,109],[-597.5,108],[-593.5,108.7],[-584.6,108.3],[-582.1,108.2],[-578.6,108],
    [-555.5,107.7],[-546.7,107.2],[-521.9,105],[-491.5,103.8],[-474.9,102.6],[-468.8,102.7],
    [-463.7,102.8],[-458.1,102.8],[-448.1,103.6],
  ] },
  { name: 'Christian Quarter Street', osm: 26492706, halfWidth: 2.85, points: [
    [-631,-140.5],[-630.1,-99.7],[-625.2,-60.5],[-623.6,-27.5],[-622.6,-11.9],[-621.1,3.4],
    [-619.9,21.5],[-617.4,66.9],[-615.8,101.7],[-615.1,106.8],[-614.8,111.6],
  ] },
];

const mapped = footprints.map(([id, height, style, flat]) => ({id,height,style,points:pointsFrom(flat)}))
  .filter(b => b.points.some(([x,z]) => x > -710 && x < -433 && z > -155 && z < 135));
const cross = (ax,az,bx,bz) => ax*bz-az*bx;
function rayBoundary(x,z,dx,dz,blocks=mapped,ignore=undefined) {
  let hit=Infinity;
  for (const {id,points} of blocks) {
    if (id===ignore) continue;
    for (let i=0;i<points.length;i++) {
      const [a,b]=points[i], [c,d]=points[(i+1)%points.length], sx=c-a,sz=d-b;
      const den=cross(dx,dz,sx,sz); if(Math.abs(den)<1e-8)continue;
      const t=cross(a-x,b-z,sx,sz)/den, u=cross(a-x,b-z,dx,dz)/den;
      if(t>.005 && u>=0 && u<=1)hit=Math.min(hit,t);
    }
  }
  return hit;
}

export function routeSamples(route, spacing=1) {
  const samples=[];
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let j=0,n=Math.ceil(length/spacing);j<n;j++)samples.push([
      THREE.MathUtils.lerp(a[0],b[0],j/n),THREE.MathUtils.lerp(a[1],b[1],j/n)]);
  }
  return samples.concat([route.points.at(-1)]);
}

// Width is constrained by each mapped wall, not a guessed giant rectangular
// parcel. The connected ribbons retain the original intersections and curves.
export function marketPaving(routes=marketRoutes,mappedBlocks=mapped,kind='market') {
  return routes.map(route=>{
    const samples=routeSamples(route,.8), left=[],right=[];
    for(let i=0;i<samples.length;i++){
      const [x,z]=samples[i], a=samples[Math.max(0,i-1)], b=samples[Math.min(samples.length-1,i+1)];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len;
      for(const [side,sign] of [[left,1],[right,-1]]){
        const distance=Math.min(route.halfWidth,Math.max(.08,rayBoundary(x,z,nx*sign,nz*sign,mappedBlocks)-.045));
        side.push([x+nx*distance*sign,z+nz*distance*sign]);
      }
    }
    return [kind,[left.concat(right.reverse()).flat()]];
  });
}
function nearestRoute(x,z,routes=marketRoutes) {
  let best={distance:Infinity};
  for (const route of routes) for(let i=1;i<route.points.length;i++){
    const [ax,az]=route.points[i-1],[bx,bz]=route.points[i],len=Math.hypot(bx-ax,bz-az);
    const dx=(bx-ax)/len,dz=(bz-az)/len,t=Math.max(0,Math.min(len,(x-ax)*dx+(z-az)*dz));
    const px=ax+t*dx,pz=az+t*dz,distance=Math.hypot(px-x,pz-z);
    if(distance<best.distance)best={name:route.name,px,pz,dx,dz,distance};
  }
  return best;
}

// Only unlabelled mapped shops along these two lanes; exclude the Swedish
// Christian Study Centre and religious/institutional sites. Dated/metric
// replacements are filtered by the same cityscape clearings as ordinary blocks.
const frontageCandidates = new Set([
  290692952,290692953,290692957,1392856694,1393364219,1393364221,1393364222,1393364224,
  1393364225,1393364228,1393364229,1393364231,1393364232,1393371451,1393928810,1393928811,
  1393938082,1393938083,1394034711,1394458564,1394458566,1549766140,290821775,290821801,
  620113752,620317528,620317529,1392902295,1392902299,1392903885,1392903886,1392903887,
  1392903888,1392903889,1392903890,1392903904,1392903905,1392903906,1392903908,1392903909,
  1393364237,1393928804,1393928805,1393928806,1393928807,1393928808,1393928809,1553088733,
]);

export function planMarketBays(block, gradeAt, {routes=marketRoutes,candidates=frontageCandidates,mappedBlocks=mapped}={}) {
  if(!candidates.has(block.id))return new Map();
  const points=block.points, cw=THREE.ShapeUtils.isClockWise(points.map(p=>new THREE.Vector2(...p))), result=new Map();
  for(let edge=0;edge<points.length;edge++){
    const [x,z]=points[edge],[ex,ez]=points[(edge+1)%points.length],length=Math.hypot(ex-x,ez-z);
    if(length<2)continue;
    const dx=(ex-x)/length,dz=(ez-z)/length,nx=(cw?-1:1)*dz,nz=(cw?1:-1)*dx;
    const count=Math.max(1,Math.round(length/3.05)),pitch=length/count,bays=[];
    for(let j=0;j<count;j++){
      const t=(j+.5)*pitch,px=x+dx*t,pz=z+dz*t,route=nearestRoute(px,pz,routes);
      // Avoid rear/interior edges, walls across the route and broad open courts.
      const distance=route.distance;
      if(distance<.28||distance>5.8||Math.abs(dx*route.dx+dz*route.dz)<.75)continue;
      if(((route.px-px)*nx+(route.pz-pz)*nz)/distance<.75)continue;
      const towardX=(route.px-px)/distance,towardZ=(route.pz-pz)/distance;
      if(rayBoundary(px+.025*towardX,pz+.025*towardZ,towardX,towardZ,mappedBlocks,block.id)<distance-.12)continue;
      if(mappedBlocks.some(other=>other.id!==block.id&&inside(px+nx*.06,pz+nz*.06,other.points)))continue;
      const width=Math.min(2.95,pitch-.32), openingHeight=Math.min(2.75,block.height-1.3);
      if(width<1.55||openingHeight<2.14)continue;
      const y=gradeAt(px+nx*.08,pz+nz*.08)+.13;
      const sill=Math.max(block.base+.03,y);
      if(sill+openingHeight+.32>block.top)continue;
      // A real shallow recess inside the mapped footprint. Never cut all the
      // way through a thin building or leave a missing back wall.
      let depth=Infinity;
      for(const u of [-width/2+.08,0,width/2-.08]){
        depth=Math.min(depth,rayBoundary(px+dx*u-nx*.025,pz+dz*u-nz*.025,-nx,-nz,[block]));
      }
      depth=Math.min(1.5,depth-.10);
      if(depth<.48)continue;
      const seed=(block.id*7+edge*29+j*11)%97;
      bays.push({id:block.id,edge,t,left:t-width/2,right:t+width/2,x:px,z:pz,nx,nz,
        width,height:openingHeight,y:sill,depth,distance,open:seed%9<5,seed,route:route.name});
    }
    if(bays.length)result.set(edge,bays);
  }
  return result;
}

export const marketPaints = [0x719483,0x537c6c,0x8ba99a,0x426753,0x668d84,0x7d8872,0x90795b];
function wornPaint() {
  // Original procedural paint texture: subtle mottling, vertical brush marks
  // and weathering near the panel edges. No photographic pixels are copied.
  const size=128, bytes=new Uint8Array(size*size*4);
  let seed=41372;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(1664525*seed+1013904223)>>>0;
    const streak=Math.sin(x*.31+Math.sin(y*.07)*.7)*4;
    const edge=Math.min(x,y,size-x-1,size-y-1);
    const worn= edge<3?8:0;
    const value=Math.round(239+streak-(seed%17)-worn);
    const i=4*(y*size+x);
    bytes.set([value,Math.max(0,value-(edge<3?2:0)),Math.max(0,value-(edge<3?5:0)),255],i);
  }
  const map=new THREE.DataTexture(bytes,size,size);
  map.name='Weathered door paint';map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
}
export function marketMaterials(builder){
  const {material}=builder, paint=wornPaint();
  return {doors:marketPaints.map(c=>{const m=material(c,.72,.17);m.map=paint;return m;}),
    trim:material(0xb7aa90), black:material(0x363a35,.64,.48), brass:material(0x9b835a,.5,.46),
    shadow:material(0x39302a), floor:material(0xbfb19b), shelf:material(0x78543c),
    awnings:[0x998c72,0xb4a88d,0x6e796f,0x626662].map(c=>material(c,.96)),
    wares:[0xab5c45,0xc09849,0x355b78,0xddcdb4,0x6e3b35,0x597b55,0x86552e].map(c=>material(c,.85)),
    glass:material(0xd3b077,.51), fascia:material(0x4d544e)};
}
const awning = (() => {
  // Unit sloping canopy: height decreases towards the lane. Fixed geometry
  // shared by instances; supports and front valance are solid geometry.
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,.5,0,.5,.5,0,.5,-.5,1, -.5,.5,0,.5,-.5,1,-.5,-.5,1,
    -.5,.5,0,.5,-.5,1,.5,.5,0, -.5,.5,0,-.5,-.5,1,.5,-.5,1,
  ],3));
  g.computeVertexNormals();return g;
})();

const awningBrace=new THREE.BoxGeometry(1,.12,1.28).rotateX(-Math.PI/4);

export function buildMarketBay(b, bay, mats) {
  const {x,z,nx,nz,y,width:w,height:h,depth:d,open,seed}=bay;
  // Positive local z points into the lane and local x along its frontage.
  const dx=nz,dz=-nx,a=-Math.atan2(dz,dx);
  const frame=(mat,u,v,k,ww,hh,dd,rot=0,tint=1)=>{
    b.box(mat,x+dx*u+nx*k,y+v,z+dz*u+nz*k,ww,hh,dd,a+rot,tint);
  };
  const shape=(geo,mat,u,v,k,ww,hh,dd,rot=0,tint=1)=>{
    b.part(geo,mat,x+dx*u+nx*k,y+v,z+dz*u+nz*k,ww,hh,dd,a+rot,tint);
  };
  const paint=mats.doors[seed%mats.doors.length], rail=mats.black, stone=mats.trim;
  // Limestone jambs and threshold, recess walls/ceiling and lit back surface.
  frame(stone,0,-.075,-d/2,w+.24,.15,d+.13);
  frame(mats.shadow,0,h/2,-d,w,h,.12);
  for(const s of [-1,1]) {
    frame(stone,s*(w/2+.055),h/2,-d/2,.11,h,d+.15);
    frame(stone,s*(w/2+.04),h/2,.018,.19,h,.16);
  }
  frame(stone,0,h+.08,-d/2,w+.28,.16,d+.15);
  frame(stone,0,h+.12,.07,w+.34,.24,.23);
  const leafW=(w-.10)/2, leafH=h-.075;
  for(const s of [-1,1]){
    const u=s*(w/2-.035), direction=-s;
    // Hinged leaves open into the shop rather than block the narrow public lane.
    const angle=open?direction*(1.25+(seed%3)*.11):0;
    const offset=direction*leafW/2;
    const centerU=u+offset*Math.cos(angle), centerZ=.02-offset*Math.sin(angle);
    frame(paint,centerU,leafH/2,centerZ,leafW,leafH,.055,angle);
    // Raised rectangular metal panels, perimeter and cross rails, visible hinge
    // straps and a handle. All move with the door leaf.
    const onLeaf=(mat,lu,v,k,ww,hh,dd,tint=1)=>{
      frame(mat,centerU+lu*Math.cos(angle)+k*Math.sin(angle),v,
        centerZ-lu*Math.sin(angle)+k*Math.cos(angle),ww,hh,dd,angle,tint);
    };
    for(const side of [-1,1])onLeaf(paint,side*(leafW/2-.035),leafH/2,.035,.044,leafH-.04,.038,.89);
    for(const v of [.07,leafH*.36,leafH*.70,leafH-.065])onLeaf(paint,0,v,.036,leafW-.05,.055,.042,.91);
    for(const v of [leafH*.19,leafH*.53,leafH*.85])
      onLeaf(paint,0,v,.045,leafW-.17,leafH*.25,.025,.95);
    for(const v of [.3,leafH*.5,leafH-.27]){
      frame(rail,u,v,.045,.085,.10,.09);
      onLeaf(rail,-direction*(leafW/2-.10),v,.048,.16,.055,.028);
    }
    onLeaf(mats.brass,direction*(leafW/2-.14),1.05,.070,.045,.20,.06);
  }
  if(open){
    // Small remountable display: textiles, ceramics and pilgrim souvenirs.
    // Kept inside the shallow chamber, with the entrance itself clear.
    frame(mats.shelf,w*.19,.48,-d+.26,w*.50,.82,.4);
    frame(mats.glass,w*.18,1.3,-d+.18,w*.48,.11,.24);
    for(let i=0;i<5;i++){
      const u=-w*.35+i*w*.17, item=mats.wares[(seed+i)%mats.wares.length];
      frame(item,u,1.48+(i%2)*.10,-d+.11,.21,.30+(i%3)*.09,.12);
      frame(item,w*.03+i*w*.085,.99+(i%3)*.07,-d+.25,.15,.12,.26);
    }
    for(let i=0;i<3;i++)frame(mats.wares[(seed+i*2)%mats.wares.length],-w*.38,1.34,-d+.44+i*.15,.31,.64,.08);
  }
  if(seed%5!==2){
    // Projecting canvas/corrugated awning, leaving sky between opposing rows.
    // Above 2.5 m and bounded by measured distance to the lane centre.
    const reach=Math.min(1.12,Math.max(.28,bay.distance*.53)), canopyY=h+.56;
    const canvas=mats.awnings[seed%mats.awnings.length];
    shape(awning,canvas,0,canopyY,.12,w+.22,.31,reach);
    frame(canvas,0,canopyY-.22,.12+reach,w+.22,.18,.045);
    frame(rail,0,canopyY-.11,.12+reach,w+.20,.045,.05);
    for(const s of [-1,1]){
      frame(rail,s*(w/2-.1),canopyY-.10,.12+reach/2,.055,.045,reach);
      frame(rail,s*(w/2-.1),canopyY-.26,.10,.075,.38,.09);
      shape(awningBrace,rail,s*(w/2-.1),canopyY-.31,.12+reach/2,.055,.36,reach);
    }
    frame(mats.fascia,0,h+.34,.045,w*.68,.18,.075);
  }
}
