// Deir es-Sultan's documented public parvis approach and the separate
// Coptic St Helena Church cistern. See research/deir-sultan-cistern.md.
import * as THREE from 'three';
import {parvisFloor} from '../data/holy-sepulchre-parvis.js';
import {footprints} from '../data/jerusalem-2026.js';
import {pointsFrom,cityHeight} from './site-plan.js';
import {carvedBlock,planBands} from './holy-sepulchre-interior.js';
import {masonryTexture,pavingTexture,pavingMaterial,ashlarTexture} from '../textures/stone-textures.js';

const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const shape=pts=>new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z)));
export const deirChapelVoids=[rect(-561.7,-56,10.7,7.6),rect(-553.4,-56,8.0,2.8),rect(-545,-56,10.5,7.6),rect(-543,-66.5,3.0,17.4)];
export const deirRoofY=40.55;
export const deirRoofOutline=rect(-534.5,-85,21,21);
export const deirModernHosts=new Set([744696589,1392518631,620113739]);
export const deirEntry=[-570.3,-55.6];
export const deirWalk=[deirEntry,[-566.2,-55.6],[-561,-56],[-557.4,-56],[-550,-56],[-545,-56],[-543,-56],[-543,-60.0],[-543,-72.0],[-543,-75.0],[-541,-83.8],[-541,-92.5]];
export const copticAnchor=[-520.1,-110.0];
export const cisternFloor=16.08;
export const cisternEntry=[-520.05,-101.8];
export const cisternOutline=rect(-520.1,-113.05,9.1,18.3);
export const cisternGroundCut=rect(-520.1,-112.2,12.3,22.8);
const hatch=[[-518.35,-105.70],[-523.78,-105.70],[-523.78,-112.2],[-521.60,-112.2],[-521.60,-107.72],[-518.35,-107.72]];
const cisternChurchY=27.3;
export const cisternFlights=[
 {a:[-518.4,-106.7],c:[-521.9,-106.7],count:15,y:cisternChurchY},
 {a:[-522.7,-107.5],c:[-522.7,-111.0],count:15,y:cisternChurchY-15*.22},
 {a:[-522.7,-111.25],c:[-522.7,-118.0],count:21,y:cisternChurchY-30*.22},
];
export const cisternWalk=[[-525.8,-98.4],[-520.05,-99.1],cisternEntry,[-520.05,-104.2],[-517.75,-104.5],[-517.75,-106.7],cisternFlights[0].a,cisternFlights[0].c,[-522.7,-106.7],cisternFlights[1].a,cisternFlights[1].c,cisternFlights[2].a,cisternFlights[2].c,[-519.7,-118.0],[-519.1,-111.8]];
export const deirViews={
 deirRoof:{title:'Deir es-Sultan rooftop',position:[-541,deirRoofY+1.7,-92.5],focus:[-536.4,deirRoofY+1.5,-87.2],fov:72,minDistance:1.2},
 copticCisternEntrance:{title:'Coptic St Helena entrance',position:[-520.05,29.6,-99.1],focus:[-520.05,cisternChurchY+1.7,-104.05],fov:69,minDistance:1.2},
 copticCisternRoom:{title:'Coptic cistern chamber · view',position:[-519.7,cisternFloor+1.7,-118],focus:[-520.0,cisternFloor+2.7,-109.0],fov:76,minDistance:1.2},
};
export function deirApproach(id){
 if(id==='deir-sultan')return {position:[deirEntry[0],parvisFloor+1.7,deirEntry[1]],focus:[-565.9,parvisFloor+1.7,-55.6],fov:71,minDistance:1.5};
}
const l=(a,c,t)=>[THREE.MathUtils.lerp(a[0],c[0],t),THREE.MathUtils.lerp(a[1],c[1],t)];
// Original irregular weathered rock/plaster texture. Low-frequency stains
// and chisel-like strata break up the regular masonry on the rock-hewn
// cistern and centuries-old rooftop. No photographic pixels are copied.
function weatheredRock({plaster=false,pebbles=false}={}){
 const n=192,bytes=new Uint8Array(n*n*4);let seed=73921;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
  const macro=Math.sin(u*2+Math.sin(v*3)*.9)*Math.cos(v*2-Math.sin(u*3))
    +.60*Math.sin(u*5+v*4)+.45*Math.cos(v*7-u*3);
  const stratum=Math.sin(v*16+u*.9+Math.sin(u*5)*.8+Math.cos(u*8+v*2)*.8);
  const mottling=Math.sin(u*8+v*11+Math.sin(u*3)*1.7);
  const seam=Math.abs(Math.sin(v*7+u*.55+Math.sin(u*4)*.65))<.035;
  const grain=(rnd()-.5)*(pebbles?76:plaster?24:39);
  let tone=plaster?213:pebbles?158:193;
  tone+=macro*(plaster?39:pebbles?19:24)+stratum*(plaster?5:8)+mottling*7+grain;
  if(seam&&!pebbles)tone-=plaster?10:15;
  const i=4*(y*n+x),v0=Math.round(Math.max(62,Math.min(249,tone)));
  bytes.set([v0,Math.max(0,v0-3),Math.max(0,v0-8),255],i);
 }
 const map=new THREE.DataTexture(bytes,n,n,THREE.RGBAFormat);
 map.name=pebbles?'Weathered rooftop pebbled dome':plaster?'Weathered monastic plaster':'Rock-cut cistern strata';
 map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.anisotropy=6;map.needsUpdate=true;return map;
}
function configureUV(g,scale=2.3){
 const {position:p,normal:n,uv}=g.attributes;if(!uv)return g;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
  uv.setXY(i,(ax>az&&ax>ay?z:x)/scale,(ay>ax&&ay>az?z:y)/scale);
 }return g;
}
function wall(b,m,a,c,y,h,d=.35){b.boxBetween(m,a,c,y+h/2,h,d);}
function slab(b,m,x,z,w,d,y,t=.22){b.box(m,x,y-t/2,z,w,t,d);}
function sideOfRoom(b,m,a,c,y,h,door){
 if(!door){wall(b,m,a,c,y,h);return;}
 const len=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
 const start=door.at-door.width/2,end=door.at+door.width/2;
 const p=t=>[a[0]+dx*t,a[1]+dz*t];
 if(start>0)wall(b,m,a,p(start),y,h);
 if(end<len)wall(b,m,p(end),c,y,h);
 wall(b,m,p(start),p(end),y+door.h,h-door.h);
}
function room(b,m,stoneFloor,x1,x2,z1,z2,y,h,doors,roof=true){
 slab(b,stoneFloor,(x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,y);
 const a=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]];
 for(let i=0;i<4;i++)sideOfRoom(b,m,a[i],a[(i+1)%4],y,h,doors[i]);
 if(roof)slab(b,m,(x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,y+h+.18);
}
function stair(b,mat,a,c,y0,y1,n,w=1.55,bottom=y0<y1?y0-.2:y1-.3){
 const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
 for(let i=0;i<n;i++){
  const p=l(a,c,(i+.5)/n),top=THREE.MathUtils.lerp(y0,y1,(i+1)/n);
  b.box(mat,p[0],(bottom+top)/2,p[1],w,Math.max(.10,top-bottom),length/n+.018,yaw);
 }
}
function corridor(b,m,a,c,y0,y1,w=2.1){
 const len=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
 for(let i=0,n=Math.ceil(len/.7);i<n;i++){
  const p=l(a,c,i/n),q=l(a,c,(i+1)/n),ya=THREE.MathUtils.lerp(y0,y1,(i+.5)/n);
  for(const sign of [-1,1])wall(b,m,[p[0]+dz*sign*w/2,p[1]-dx*sign*w/2],[q[0]+dz*sign*w/2,q[1]-dx*sign*w/2],ya-.25,3.1,.27);
  b.boxBetween(m,p,q,ya+2.89,.25,w+.25);
 }
}
// A neutral, non-photographic icon panel, modeled as interior furnishings;
// the religious image itself is not copied from icons or painted replicas.
function furnishing(b,m,x,z,y,turn=0){
 const {stone,wood,gold,dark,red}=m;
 b.box(stone,x,y+.48,z,1.3,.96,.66,turn);
 b.box(red,x,y+1.02,z,1.4,.12,.76,turn);
 const ax=Math.sin(turn),az=Math.cos(turn);
 b.box(wood,x-ax*.2,y+1.63,z-az*.2,1.2,.85,.09,turn);
 b.box(gold,x-ax*.13,y+1.63,z-az*.13,.82,.58,.045,turn);
 b.box(dark,x-ax*.10,y+1.63,z-az*.10,.055,.42,.025,turn);
 b.box(dark,x-ax*.10,y+1.67,z-az*.10,.26,.055,.025,turn);
 for(const sign of [-1,1]){
  b.cylinder(gold,x+sign*.56*Math.cos(turn),y+1.2,z-sign*.56*Math.sin(turn),.12,.32);
 }
}
function decorateWall(b,m,x,z,y,count=3,heading=0){
 for(let i=0;i<count;i++){
  const u=(i-(count-1)/2)*1.26,px=x+Math.cos(heading)*u,pz=z-Math.sin(heading)*u;
  b.box(m.wood,px,y,pz,1.02,1.18,.085,heading);
  b.box(m.gold,px+Math.sin(heading)*.055,y,pz+Math.cos(heading)*.055,.87,1.03,.045,heading);
  b.box(m.red,px+Math.sin(heading)*.09,y,pz+Math.cos(heading)*.09,.64,.80,.025,heading);
  b.box(m.gold,px+Math.sin(heading)*.11,y,pz+Math.cos(heading)*.11,.07,.50,.024,heading);
  b.box(m.gold,px+Math.sin(heading)*.11,y+.05,pz+Math.cos(heading)*.11,.34,.065,.024,heading);
 }
}
function makeVault(b,m,center,width,length,y){
 const r=width/2, rise=4.7,spring=y+2.15, [cx,cz]=center, z1=cz-length/2,z2=cz+length/2;
 const verts=[],uv=[];
 // Half-barrel overhead surface, open space below and joined stone walls.
 for(let i=0;i<28;i++){
  const a=i*Math.PI/28,c=(i+1)*Math.PI/28;
  const get=(t,z)=>{
    const x=cx+r*Math.cos(t);
    // The irregular excavated vault has extra headroom above the rock-cut
    // stair; its upper opening is not a solid ceiling across the descent.
    const bump=1.05*Math.exp(-(((x+522.7)/1.55)**2));
    return [x,spring+rise*Math.sin(t)+bump,z];
  };
  for(let j=0;j<30;j++){
    const za=THREE.MathUtils.lerp(z1,z2,j/30),zc=THREE.MathUtils.lerp(z1,z2,(j+1)/30);
    const xx=cx+r*Math.cos((a+c)/2),zz=(za+zc)/2;
    if((zz>-108.15&&xx>-524.1&&xx<-517.2)||(zz>-112.05&&xx>-524.0&&xx<-521.45))continue;
    const p=get(a,za),q=get(c,za),u=get(c,zc),v=get(a,zc);
    for(const pt of [p,q,u,p,u,v]){verts.push(...pt);uv.push(pt[0]/2.4,pt[2]/2.4);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 b.solid(g,m,0,0,0);
 for(const end of [z1,z2]){
  const s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,2.15);
  for(let i=0;i<=28;i++){const t=i*Math.PI/28;s.lineTo(r*Math.cos(t),2.15+rise*Math.sin(t));}s.closePath();
  b.solid(configureUV(new THREE.ShapeGeometry(s,12)),m,cx,y,end);
 }
 for(const sign of [-1,1])wall(b,m,[cx+sign*r,z1],[cx+sign*r,z2],y,2.24,.31);
}

export function buildDeirComplex(parent,b,gradeAt,detail){
 const root=new THREE.Group();root.name='deir-sultan';root.userData.landmark='deir-sultan';parent.add(root);b.use(root);
 const stone=b.material(0xd1c3ab);stone.map=masonryTexture();
 const floor=pavingMaterial({color:0xc4baaa,map:pavingTexture({ground:true}),roughness:.96});
 const trim=b.material(0xc3b197);trim.map=ashlarTexture();
 const gold=b.material(0xbca35e),wood=b.material(0x48372a),red=b.material(0x7a4138),dark=b.material(0x3c3931);
 const m={stone,trim,wood,gold,red,dark};
 // St Michael's low chapel opens directly from the Church parvis.
 const lower=parvisFloor,upper=37.45;
 room(b,stone,floor,-566.6,-557.4,-59.4,-52.8,lower,3.45,{1:{at:3.4,width:1.85,h:2.55},3:{at:2.8,width:1.65,h:2.55}});
 furnishing(b,m,-560.4,-58.4,lower,0);decorateWall(b,m,-562.1,-59.1,lower+1.95,3,0);
 const f1a=[-557.4,-56],f1c=[-550.0,-56];
 stair(b,trim,f1a,f1c,lower,upper,18,1.78);corridor(b,stone,f1a,f1c,lower,upper);
 room(b,stone,floor,-550,-540.2,-59.35,-52.8,upper,3.25,{0:{at:7,width:1.9,h:2.5},3:{at:3.35,width:1.87,h:2.5}});
 furnishing(b,m,-541.3,-55.4,upper,-Math.PI/2);decorateWall(b,m,-545.7,-53.1,upper+1.95,3,Math.PI);
 const f2a=[-543,-59.35],f2c=[-543,-73.0];
 stair(b,trim,f2a,f2c,upper,deirRoofY,16,1.8);corridor(b,stone,f2a,[-543,-72.1],upper,deirRoofY);
 // Courtyard is the open roof above the Armenian chapel, not another full
 // ground-level church. The stone dome is the lower chapel's lantern.
 b.slab(deirRoofOutline,deirRoofY,.5,stone,{top:floor,spacing:1.8});
 const roofEntry=[-543,-73];slab(b,floor,-543,-73.6,2.1,1.8,deirRoofY,.42);
 // Enclose edges without blocking the south stair exit.
 for(const [a,c] of [[[-545,-74.5],[-544.1,-74.5]],[[-541.9,-74.5],[-524,-74.5]],[[-545,-74.5],[-545,-95.5]],[[-545,-95.5],[-524,-95.5]]]){
  wall(b,trim,a,c,deirRoofY,1.1,.47);
  b.boxBetween(trim,a,c,deirRoofY+1.12,.16,.62);
 }
 // East monastic cell row is a mapped host, not a duplicate free-standing
 // church. Residential rooms are not modeled as public access.
 const cells=pointsFrom(footprints.find(p=>p[0]===1392518631)[3]);
 carvedBlock(b,cells,[],gradeAt(-520,-88)-.4,deirRoofY+3.25-gradeAt(-520,-88)+.4,stone);
 const plaster=b.material(0xd4cbb5,.98);plaster.map=weatheredRock({plaster:true});
 const green=b.material(0x365747,.94);
 for(let i=0;i<4;i++){
  const z=-92.2+i*3.5;
  b.box(plaster,-524.25,deirRoofY+1.65,z,1.95,3.3,3.35);
  b.box(green,-525.28,deirRoofY+1.12,z,.08,2.15,1.24);
  b.box(dark,-525.47,deirRoofY+2.48,z,.72,.10,1.49);
  b.box(trim,-525.35,deirRoofY+2.28,z,.22,.20,1.5);
 }
 const lantern=[-536.4,-87.2], baseY=deirRoofY;
 b.part(new THREE.CylinderGeometry(2.36,2.62,.55,8),trim,lantern[0],baseY+.275,lantern[1],1,1,1);
 const drumStone=b.material(0x9c9482,.99);drumStone.map=weatheredRock();
 b.cylinder(drumStone,lantern[0],baseY+1.18,lantern[1],4.25,1.5);
 const arch=new THREE.Shape();arch.moveTo(-.36,0);arch.lineTo(.36,0);arch.lineTo(.36,.51);arch.absellipse(0,.51,.36,.40,0,Math.PI,false);arch.closePath();
 const archGeo=new THREE.ShapeGeometry(arch,12);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=lantern[0]+2.13*Math.sin(a),z=lantern[1]+2.13*Math.cos(a);
  b.part(archGeo,dark,x,baseY+.72,z,1,1,1,a);
  for(let k=-2;k<=2;k++)b.box(dark,x+.043*Math.sin(a)+k*.12*Math.cos(a),baseY+1.12,z+.043*Math.cos(a)-k*.12*Math.sin(a),.018,.73,.025,a);
 }
 const dome=new THREE.SphereGeometry(2.28,28,12,0,Math.PI*2,0,Math.PI/2);
 const domeRock=b.material(0x7a756a,.99);domeRock.map=weatheredRock({pebbles:true});domeRock.map.repeat.set(4,2);
 const lanternWall=b.material(0x8c8575);lanternWall.map=weatheredRock();
 // Continuous masonry coping bridges the dome and lantern drum; no slit.
 b.part(new THREE.CylinderGeometry(2.34,2.23,.21,28),lanternWall,lantern[0],baseY+1.90,lantern[1],1,1,1);
 b.solid(dome,domeRock,lantern[0],baseY+1.94,lantern[1]);
 b.box(stone,lantern[0],baseY+4.44,lantern[1],.075,.63,.075);b.box(stone,lantern[0],baseY+4.55,lantern[1],.43,.075,.075);
 b.flushParts();

 // Separate Coptic chapel at Station IX access. Existing OSM church polygon
 // is retained as the exterior, with actual room and doorway rather than
 // the previous solid footprint. A new generic chapel is not added.
 const coptic=new THREE.Group();coptic.name='St Helena Coptic church and cistern';coptic.userData.landmark='deir-sultan';parent.add(coptic);b.use(coptic);
 const host=pointsFrom(footprints.find(p=>p[0]===744696589)[3]);
 const northHost=pointsFrom(footprints.find(p=>p[0]===620113739)[3]);
 // Retain the actual building above the cistern. Its previous solid generic
 // below-grade foundation cut the descending stairs; lift the supporting
 // masonry above the vaulted public access, with no private interior.
 carvedBlock(b,northHost,[],cisternChurchY-.95,8.2,stone);
 const inside=rect(-519.2,-106.8,10.0,4.85),door=rect(-520.05,-103.4,1.65,2.4);
 carvedBlock(b,host,[inside,door],cisternChurchY-.35,3.4,stone);
 carvedBlock(b,host,[],cisternChurchY+3.05,4.8,stone);
 // Restore the above-ground grade on the cut terrain, leaving the actual
 // stair opening. The top cover never produces a second solid cave floor.
 for(const poly of planBands([cisternGroundCut],[hatch])){
  const g=new THREE.ShapeGeometry(shape(poly));g.rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,gradeAt(p.getX(i),p.getZ(i))-.035);
  g.computeVertexNormals();b.solid(configureUV(g),stone,0,0,0);
 }
 for(const poly of planBands([host],[hatch]))b.slab(poly,cisternChurchY,.20,stone,{top:floor,spacing:1.7});
 const approach=[-520.05,-101.8];
 stair(b,trim,approach,[-520.05,-103.4],gradeAt(...approach)+.10,cisternChurchY,4,1.72);
 // The existing Via IX native lane is higher than the schematic surrounding
 // terrain; connect its actual paved edge with low public entrance steps.
 stair(b,trim,approach,[-520.05,-99.80],gradeAt(...approach)+.10,27.86,4,1.72);
 // The small church's devotional furnishings sit outside the hatch.
 furnishing(b,m,-515.9,-106.3,cisternChurchY,-Math.PI/2);
 decorateWall(b,m,-517.6,-104.2,cisternChurchY+1.78,2,Math.PI);
 // Rock-hewn stairs: 51 steps, including two turns and the final long flight
 // with a stone guard beside the main reservoir. The survey dimensions
 // and photos guide proportions; exact modern switchback plan is approximate.
 const rock=b.material(0xa49782,.99);rock.map=weatheredRock();rock.side=THREE.DoubleSide;
 const caveFloor=b.material(0x77756a,.99);caveFloor.map=pavingTexture({ground:true});
 const stairMat=b.material(0xa99d88);stairMat.map=weatheredRock();stairMat.map.repeat.set(1,4);
 for(const f of cisternFlights)stair(b,stairMat,f.a,f.c,f.y,f.y-f.count*.22,f.count,1.55,cisternFloor-.14);
 for(let i=0;i<2;i++){
  const f=cisternFlights[i], len=Math.hypot(f.c[0]-f.a[0],f.c[1]-f.a[1]), dx=(f.c[0]-f.a[0])/len,dz=(f.c[1]-f.a[1])/len;
  for(let j=0;j<f.count;j++){
   if((i===0&&j>=f.count-2)||(i===1&&j<2))continue;
   const a=l(f.a,f.c,j/f.count),c=l(f.a,f.c,(j+1)/f.count),y=f.y-(j+1)*.22;
   for(const sign of [-1,1])wall(b,rock,[a[0]+dz*sign*.91,a[1]-dx*sign*.91],[c[0]+dz*sign*.91,c[1]-dx*sign*.91],y-.30,2.65,.24);
  }
 }
 // Intermediate landings join both flights exactly; no teleportation.
 slab(b,stairMat,-522.7,-106.7,1.65,1.65,cisternChurchY-15*.22,.27);
 slab(b,stairMat,-522.7,-111.125,1.65,.30,cisternChurchY-30*.22,.27);
 const final=cisternFlights[2];
 for(let i=0;i<final.count-1;i++){
  const a=l(final.a,final.c,i/final.count),c=l(final.a,final.c,(i+1)/final.count),y=final.y-(i+1)*.22;
  wall(b,stairMat,[a[0]+.83,a[1]],[c[0]+.83,c[1]],y,.43,.24);
 }
 b.slab(cisternOutline,cisternFloor,.30,rock,{top:caveFloor,spacing:2.1});
 makeVault(b,rock,[-520.1,-113.05],9.1,18.3,cisternFloor);
 // The artificially open upper side of the modeled vault must not show
 // blue sky. Build rock soffits around (never across) the real stair hatch.

 b.flushParts();
 const soffits=new THREE.Group();soffits.name='Overlapping upper rock soffits';
 // These visual backing slabs overlap the existing opaque building
 // envelope far above the stair's usable clearance, not a second floor
 // surface or navigable volume. Keep the original exact wall collider.
 soffits.userData.noCollision=true;coptic.add(soffits);b.use(soffits);
 b.slab(rect(-522.69,-110.0,2.17,3.8),27.08,.32,rock);
 b.slab(rect(-517.3,-106.4,2.6,5.1),22.5,.24,rock);
 // The two access flights ascend toward the chapel, with bounded overhead
 // masonry at their actual heights, rather than a hole through the city.
 b.slab(rect(-520.9,-106.65,6.0,2.19),30.30,.23,stone);
 b.use(coptic);
 // Restrained low warm fixtures provide light without revealing private
 // rooms or inventing open channels. A dark sealed former inlet remains.
 const fixtures=new THREE.Group();fixtures.name='Cistern close light fixtures';
 const lampMat=b.material(0xedc999);lampMat.emissive.set(0x6c4822);lampMat.emissiveIntensity=.8;
 for(const [x,z] of [[-516,-116.5],[-516,-109.4],[-523.9,-119.5]]){
  const lamp=new THREE.PointLight(0xffd3a1,15,10,1.7);lamp.position.set(x,cisternFloor+2.55,z);fixtures.add(lamp);
  b.box(lampMat,x,cisternFloor+2.55,z,.16,.22,.15);
 }
 b.box(dark,-519.2,cisternFloor+1.35,-122.11,1.05,.48,.10);
 b.flushParts();
 if(detail)detail.add(coptic,[-520.1,cisternFloor+2,-113],[[32,fixtures],[Infinity,new THREE.Group()]]);else coptic.add(fixtures);
 return {root,coptic};
}
