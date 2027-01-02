import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { parvisWays, parvisFloor, mosqueMinaret } from '../data/holy-sepulchre-parvis.js';
import { deirChapelVoids, deirApproach } from './deir-sultan.js';
import { carvedBlock, churchCavities, upperCavities, domeCavities, buildInterior } from './holy-sepulchre-interior.js';
import { masonryTexture, pavingTexture, pavingMaterial } from '../textures/stone-textures.js';

// A measured present-day plan, with approximate heights where no survey is
// available. The enclosed parvis is not an invented plaza-sized clearing.
export function parvisApproach(id) {
  if (id==='deir-sultan')return deirApproach(id);
  if (id === 'holy-sepulchre') return { position: [-575.5, parvisFloor + 2.4, -41.5], focus: [-582.24, parvisFloor + 5.9, -62.56], fov: 70 };
  if (id === 'omar') return { position: [-575.1, parvisFloor + 2.4, -46], focus: [-584, parvisFloor + 10, -25.5], fov: 66 };
}

const yaw = 0.08;
const A = [-579.2, -62.8];
const local = ([x,z]) => [(x-A[0])*Math.cos(yaw)-(z-A[1])*Math.sin(yaw), (x-A[0])*Math.sin(yaw)+(z-A[1])*Math.cos(yaw)];

function physicalUV(geometry, horizontal = 3.1, vertical = 2.35) {
  const { position, normal, uv } = geometry.attributes;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    if (Math.abs(normal.getY(i)) > .9) uv.setXY(i,x/horizontal,z/horizontal);
    else uv.setXY(i,(x*normal.getZ(i)-z*normal.getX(i))/horizontal,y/vertical);
  }
  return geometry;
}
function shape(points) {
  const s = new THREE.Shape();
  points.forEach(([x,z],i)=>s[i?'lineTo':'moveTo'](x,-z));
  s.closePath(); return s;
}
function block(b, points, bottom, height, material) {
  const g = new THREE.ExtrudeGeometry(shape(points), {depth:height, bevelEnabled:false});
  g.rotateX(-Math.PI/2);
  b.solid(physicalUV(g), material, 0, bottom, 0);
}
function northOf(points, zLimit) {
  const result=[]; let a=points.at(-1);
  for(const c of points){
    if((a[1]<zLimit)!==(c[1]<zLimit)){
      const t=(zLimit-a[1])/(c[1]-a[1]);result.push([a[0]+(c[0]-a[0])*t,zLimit]);
    }
    if(c[1]<zLimit) result.push(c); a=c;
  }
  return result;
}
// OSM Christian Quarter Street (way 26492706) is layer -1 through
// portions of the mapped western church enclosure. Keep upper masonry while
// preserving the real pedestrian route below; do not turn it into a solid.
const christianStreet=[[-631,-140.5],[-630.1,-99.7],[-625.2,-60.5],[-623.6,-27.5],[-622.6,-11.9]];
function eastOfChristianStreet(points) {
  const center=z=>{
    for(let i=1;i<christianStreet.length;i++){
      const [ax,az]=christianStreet[i-1],[bx,bz]=christianStreet[i];
      if(z<=bz)return ax+(bx-ax)*(z-az)/(bz-az);
    }
    return christianStreet.at(-1)[0];
  };
  const d=([x,z])=>x-center(z)-1.45;
  const output=[];let a=points.at(-1);
  for(const c of points){
    const da=d(a), dc=d(c);
    if((da<0)!==(dc<0)){
      let l=0,h=1;
      for(let i=0;i<24;i++){
        const t=(l+h)/2,p=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
        if((d(p)<0)===(da<0))l=t;else h=t;
      }
      const t=(l+h)/2;output.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);
    }
    if(dc>=0)output.push(c);a=c;
  }
  return output;
}
function rectangle(x,z,w,d){return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];}
function wallPolygon(a,b,thickness){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),ux=-dz*thickness/(2*d),uz=dx*thickness/(2*d);
  return [[a[0]+ux,a[1]+uz],[b[0]+ux,b[1]+uz],[b[0]-ux,b[1]-uz],[a[0]-ux,a[1]-uz]];
}
function archShape(r,h,outer=0) {
  const s=new THREE.Shape();
  s.moveTo(-r,0); s.quadraticCurveTo(-r,h*.64,0,h); s.quadraticCurveTo(r,h*.64,r,0);
  if(outer){s.lineTo(r+outer,0);s.quadraticCurveTo(r+outer,(h+outer)*.64,0,h+outer);s.quadraticCurveTo(-r-outer,(h+outer)*.64,-r-outer,0);}
  else s.lineTo(-r,0);
  return s;
}
function arch(b,material,x,y,z,r,h,depth=.18,outer=.2,turn=0) {
  const g = new THREE.ExtrudeGeometry(archShape(r,h,outer),{depth,bevelEnabled:false,curveSegments:14});
  b.solid(physicalUV(g),material,x,y,z,turn);
}
function bay(b,materials,x,z,y,w,h,turn=0,{open=false,blocked=false,window=false}={}) {
  const { trim,dark,iron,stone,wood } = materials;
  const r=w/2,rise=r*1.16, jamb=h-rise;
  const move=(dx,dy,dz)=>[x+dx*Math.cos(turn)+dz*Math.sin(turn),y+dy,z-dx*Math.sin(turn)+dz*Math.cos(turn)];
  const B=(m,dx,dy,dz,wx,hy,dzsize)=>b.box(m,...move(dx,dy,dz),wx,hy,dzsize,turn);
  if (!open) {
    const fill=blocked?stone:(window?dark:wood);
    B(fill,0,jamb/2,.025,w,jamb,.07);
    arch(b,fill,...move(0,jamb,.04),r,rise,.025,0,turn);
  } // Real open portal; the interior contains its own structural masonry.
  for (const d of [-1,1]) {
    B(trim,d*(r+.17),jamb/2,.17,.32,jamb,.31);
    B(trim,d*(r+.18),jamb-.08,.24,.52,.27,.45);
  }
  for (let i=0;i<3;i++) arch(b,i===1?stone:trim,...move(0,jamb,.1+i*.06),r+i*.15,rise+i*.15,.17,.13,turn);
  if(window){
    for(let i=-2;i<=2;i++) B(iron,i*w/6,jamb/2,.115,.044,jamb,.06);
    for(let j=1;j<=3;j++) B(iron,0,j*jamb/4,.115,w,.043,.06);
  }
}

function group(parent,b,id) {
  const g=new THREE.Group();g.name=id;g.userData.landmark=id;parent.add(g);b.use(g);return g;
}

// The extant footprint and Mamluk minaret are also available in the gallery.
export function buildOmarMosque(parent,b,phase='representative',modern=true) {
  const stone=b.material(0xd6c8af);stone.map=masonryTexture();
  const trim=b.material(0xc7b18f), dark=b.material(0x292722),iron=b.material(0x3d4441,.7,.25);
  const wood=b.material(0x65513e),grey=b.material(0x69737e,.84,.12);
  const materials={trim,dark,iron,wood,stone};
  const mosque=group(parent,b,'omar');
  if(modern) mosque.position.y=parvisFloor;
  else mosque.position.set(590.75,0,17.2);
  // The documented minaret takes its recognizable square form by 1465.
  // The earlier Ayyubid plan is not known at this resolution; represent a
  // low prayer building at the site, rather than backdate the modern form.
  if(phase==='ayyubid') {
    block(b,rectangle(-590.75,-17.2,14,10),0,4.8,stone);
    b.flushParts();return mosque;
  }
  block(b,parvisWays[290821793],modern?-2.6:0,modern?9:6.4,stone);
  const [mx,mz]=mosqueMinaret;
  block(b,rectangle(mx,mz,2.9,2.9),0,13.0,stone);
  for(const y of [4.6,8.9,12.2]) {
    b.box(trim,mx,y,mz,3.07,.16,3.07);
    for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const sx=mx+1.47*Math.sin(angle),sz=mz+1.47*Math.cos(angle);
      bay(b,materials,sx,sz,y-2.5,.59,1.15,angle,{window:true});
    }
  }
  b.box(trim,mx,13.03,mz,3.46,.35,3.46);
  for(const i of [-1,1])for(const j of [-1,1]) {
    b.box(trim,mx+i*1.39,13.35,mz+j*1.39,.31,.4,.31);
    b.box(trim,mx+i*1.29,12.73,mz+j*1.29,.53,.54,.53);
  }
  block(b,rectangle(mx,mz,1.9,1.9),13.18,1.03,stone);
  b.solid(new THREE.ConeGeometry(1.02,.64,8),grey,mx,14.53,mz);
  b.cylinder(trim,mx,14.95,mz,.13,.23);
  b.flushParts();
  return mosque;

}

// Distant view preserves the actual registered outer footprint and dome
// silhouettes, but never draws the carved rooms, gallery, lamps or furniture.
// Keep the close state within 145m (well outside the 22m walker patch).
function coarseChurch(b,stone,grey,roof,trim) {
  const far=new THREE.Group();far.name='Holy Sepulchre distant silhouette';b.use(far);
  const main=parvisWays[1022663520];
  block(b,eastOfChristianStreet(main).map(local),-4,9.2,stone);
  block(b,main.map(local),5.2,9.5,stone);
  block(b,northOf(main,-67.5).map(local),14.7,5.3,stone);
  for(const [id,h] of [[1022663526,24],[1022663525,23],[1022663521,12],[1022663522,11],
    [1022663512,7],[1022663513,7],[1022663514,7],[1022672087,9],[1022663507,7.7],
    [1022663508,7.2],[1022663524,7],[1022663509,4.4],[1022663529,26]])
    block(b,parvisWays[id].map(local),-4,h+4,stone);
  block(b,eastOfChristianStreet(parvisWays[1022663516]).map(local),-4,9.2,stone);
  block(b,parvisWays[1022663516].map(local),5.2,2.8,stone);
  const [tx,tz]=local([-591.5,-57]);
  const towerRoof=new THREE.ConeGeometry(7.9,3.4,4);towerRoof.rotateY(Math.PI/4);
  b.solid(towerRoof,roof,tx,28.15,tz);
  const [fx,fz]=local([-569.3,-60.6]);
  block(b,rectangle(fx,fz,5.2,4.6),4.4,3.7,stone);
  b.solid(new THREE.SphereGeometry(2.42,12,7,0,Math.PI*2,0,Math.PI/2),grey,fx,8.53,fz);
  for(const [cx,cz,r,start,rise] of [[-602.9,-82.4,11.7,20,10],[-579.6,-87.3,6.63,24,5]]){
    const [x,z]=local([cx,cz]);
    b.cylinder(stone,x,start+2,z,r*2,4);
    const dome=new THREE.SphereGeometry(r,16,8,0,Math.PI*2,0,Math.PI/2);dome.scale(1,rise/r,1);
    b.solid(dome,grey,x,start+4,z);
    b.cylinder(trim,x,start+4+rise+.2,z,.85,.45);
  }
  b.flushParts();return far;
}
export function buildHolySepulchreParvis(parent,b,detail) {
  const stone=b.material(0xd6c8af);stone.map=masonryTexture();
  const trim=b.material(0xc7b18f); const dark=b.material(0x292722);
  const iron=b.material(0x3d4441,.7,.25);const wood=b.material(0x65513e);
  const green=b.material(0x315a4d);const grey=b.material(0x69737e,.84,.12);
  const paving=pavingMaterial({color:0xcec6b3,map:pavingTexture({ground:true}),roughness:.96});
  const roof=b.material(0xad9272);const materials={trim,dark,iron,wood,stone};
  const church=group(parent,b,'holy-sepulchre');
  church.position.set(A[0],parvisFloor,A[1]);church.rotation.y=yaw;
  const close=new THREE.Group();close.name='Holy Sepulchre walkable geometry';church.add(close);b.use(close);
  // In the actual OSM plan, the church's southeast face and both western
  // chapels touch the polygon edges but do not fill the parvis itself.
  const mass=(id,h,base=-4)=>block(b,parvisWays[id].map(local),base,h-base,stone);
  const lowerBody=parvisWays[1022663520];
  const body=eastOfChristianStreet(lowerBody).map(local);
  block(b,body,-4,4,stone);
  carvedBlock(b,body,churchCavities,0,5.2,stone);
  carvedBlock(b,lowerBody.map(local),upperCavities,5.2,9.5,stone);
  carvedBlock(b,northOf(lowerBody,-67.5).map(local),domeCavities,14.7,5.3,stone);
  for(const [id,h] of [[1022663526,24],[1022663525,23]]) {
    const outline=parvisWays[id].map(local);
    block(b,outline,-4,4,stone);
    carvedBlock(b,outline,churchCavities,0,5.2,stone);
    carvedBlock(b,outline,upperCavities,5.2,9.5,stone);
    carvedBlock(b,outline,domeCavities,14.7,h-14.7,stone);
  }
  buildInterior(b,materials);
  mass(1022663521,12);
  carvedBlock(b,parvisWays[1022663522].map(local),deirChapelVoids.map(p=>p.map(local)),-4,15,stone);
  block(b,eastOfChristianStreet(parvisWays[1022663516]).map(local),-4,9.2,stone);
  block(b,parvisWays[1022663516].map(local),5.2,2.8,stone);
  mass(1022663512,7);mass(1022663513,7);mass(1022663514,7);mass(1022672087,9);
  mass(1022663507,7.7);mass(1022663508,7.2);
  mass(1022663524,7);
  // Bell tower: mapped 30m total, upper two paired openings and lower blind
  // arches; its modern shortened roof isn't the medieval high tower.
  mass(1022663529,26);
  const [tx,tz]=local([-591.5,-57]);
  b.box(trim,tx,26.02,tz,11.3,.48,12.0,.0);
  b.box(roof,tx,26.43,tz,11.4,.34,12.1);
  const towerRoof=new THREE.ConeGeometry(7.9,3.4,4);towerRoof.rotateY(Math.PI/4);
  b.solid(towerRoof,roof,tx,28.15,tz);
  for(const dx of [-2.2,2.2]){
    bay(b,materials,tx+dx,tz+5.8,20.2,2.0,3.2,0,{window:true});
    bay(b,materials,tx+dx,tz+5.84,15.3,1.8,2.65,0,{blocked:true});
    bay(b,materials,tx+5.3,tz+dx,20.2,2,3.2,Math.PI/2,{window:true});
  }

  // Paired Romanesque entrance. Only the left door is open, while the
  // eastern aperture is infilled. Stone courses, shafts and ladder at scale.
  const front=.15;
  bay(b,materials,-3.05,front,0,3.65,5.75,0,{open:true});
  bay(b,materials,3.05,front,0,3.65,5.75,0,{blocked:true});
  for(const x of [-3.05,3.05]) {
    bay(b,materials,x,front,8.1,2.45,4.2,0,{window:true});
    for(const dx of [-2.3,-2.13,2.13,2.3]){
      b.cylinder(trim,x+dx,1.9,front+.2,.14,3.8);
      b.box(b.brightStone,x+dx,3.85,front+.23,.24,.24,.26);
    }
  }
  for(const y of [6.7,7.06,13.9,14.22]) b.box(trim,0,y,front+.15,13.8,.20,.46);
  for(const x of [-6.35,6.35]) b.box(trim,x,10.1,front+.12,.42,7.6,.3);
  for(let j=-10;j<=10;j++) b.box(trim,j*.58,14.0,front+.44,.32,.28,.32);
  for(let j=-10;j<=10;j++) b.box(trim,j*.58,7.14,front+.35,.22,.25,.22);
  for(const x of [2.7,3.29]) b.box(wood,x,8.95,.57,.045,1.85,.05);
  for(let i=0;i<6;i++) b.box(wood,3,8.17+i*.29,.57,.65,.047,.06);
  // The Chapel of the Franks: stair against the facade, large gridded paired
  // openings and the unmistakable little blue dome on its upper storey.
  const [fx,fz]=local([-569.3,-60.6]);
  mass(1022663509,4.4);
  block(b,rectangle(fx,fz,5.2,4.6),4.4,3.7,stone);
  bay(b,materials,fx,fz+2.35,4.45,2.8,3.75,0,{window:true});
  bay(b,materials,fx-2.65,fz,4.45,2.0,3.75,-Math.PI/2,{window:true});
  b.cylinder(trim,fx,8.25,fz,5.15,.52);
  b.solid(new THREE.SphereGeometry(2.42,32,14,0,Math.PI*2,0,Math.PI/2),grey,fx,8.53,fz);
  const stepWidth=1.75;
  for(let i=0;i<22;i++){
    const h=(i+1)*.195;b.box(trim,fx-2.7,h/2,fz+6.35-i*.27,stepWidth,h,.29);
  }
  // Domes centered on the mapped dome outlines, separate earlier variants.
  for(const [cx,cz,r,start,rise] of [[-602.9,-82.4,11.7,20,10],[-579.6,-87.3,6.63,24,5]]){
    const [x,z]=local([cx,cz]);
    // Hollow drum and shell; the visitor can look up from the chamber.
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,mid=a+Math.PI/16;
      const chord=2*r*Math.sin(Math.PI/16);
      b.box(stone,x+Math.sin(mid)*r*Math.cos(Math.PI/16),start+2,z+Math.cos(mid)*r*Math.cos(Math.PI/16),chord-.94,4,.45,mid);
      b.box(stone,x+Math.sin(a)*r,start+.58,z+Math.cos(a)*r,1.05,1.16,.48,a);
      b.box(stone,x+Math.sin(a)*r,start+3.47,z+Math.cos(a)*r,1.05,1.06,.48,a);
      b.box(dark,x+Math.sin(a)*r,start+2,z+Math.cos(a)*r,.86,1.55,.07,a);
    }
    const dome=new THREE.SphereGeometry(r,40,18,0,Math.PI*2,0,Math.PI/2);dome.scale(1,rise/r,1);
    b.solid(dome,grey,x,start+4,z);
    const soffit=b.material(0xb79b6f);soffit.side=THREE.BackSide;
    const inner=dome.clone();inner.scale(.988,.988,.988);
    b.solid(inner,soffit,x,start+3.96,z);
    // Gilded rays of the restored Anastasis dome.
    if(r>10){
      const rays=[];
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const points=Array.from({length:14},(_,j)=>{
          const t=.06+(Math.PI/2-.06)*j/13;return new THREE.Vector3(Math.sin(t)*r*.982*Math.sin(a),Math.cos(t)*rise*.982,Math.sin(t)*r*.982*Math.cos(a));
        });
        rays.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),18,.045,4,false));
      }
      b.solid(mergeGeometries(rays),trim,x,start+3.96,z);
    }
    b.cylinder(trim,x,start+4+rise+.2,z,.85,.45);
    b.box(iron,x,start+4+rise+.92,z,.09,1.5,.09);
    b.box(iron,x,start+4+rise+1.19,z,.82,.09,.09);
  }
  // Eastern court buildings: the monastery/chapel facade observed in 360
  // reference. Use the mapped wing, not a detached fictitious church.
  const [ex,ez]=local([-566.4,-50.6]);
  bay(b,materials,ex-.12,ez-5.0,0,1.6,2.65,-Math.PI/2,{open:true});
  for(const dz of [-5.75,-5,-4.25]) bay(b,materials,ex-.48,ez+dz,5.1,.56,1.2,-Math.PI/2-yaw,{window:true});
  bay(b,materials,ex-.2,ez+2,0,1.1,2.15,-Math.PI/2);
  bay(b,materials,ex+.25,ez+6,1.2,.95,1.35,-Math.PI/2,{window:true});
  b.box(trim,ex-1,10.9,ez,1.2,.22,15.5);
  for(let i=0;i<24;i++) b.box(iron,ex-1.42,11.36,ez-7.18+i*.62,.045,.74,.045);
  b.box(iron,ex-1.42,11.72,ez,.06,.06,15.2);
  // West Orthodox chapels with successive arched apertures, low stone
  // massing in front of the much taller Crusader bell tower.
  for(const [x,z,w,h] of [[-583.6,-58.5,1.35,2.4],[-582.5,-48.6,1.2,2.45],[-581.85,-41.3,1.3,2.5]]){
    const [u,v]=local([x,z]);bay(b,materials,u+.24,v,0,w,h,Math.PI/2-yaw,{window:false});
    bay(b,materials,u+.25,v,4.1,.8,1.2,Math.PI/2-yaw,{window:true});
  }
  b.flushParts();
  if(detail){
    church.remove(close);
    detail.add(church,[-595,parvisFloor+12,-82],[[145,close],[Infinity,coarseChurch(b,stone,grey,roof,trim)]]);
  }

  // Actual mosque plan: the square minaret and low roofline are separate.
  const mosque=buildOmarMosque(parent,b);
  // The opposite Greek Metochion has its own facade on the mapped retaining
  // wall. Its unmeasured private rooms are not extrapolated into a bulky
  // fictitious building; the visible elevations and terrace are represented.
  const south=group(parent,b,'gethsemane-metochion');south.position.y=parvisFloor;
  const wallA=[-591.8,-30.9],wallB=[-566,-33.9];
  block(b,wallPolygon(wallA,wallB,1.1),-.7,5.4,stone);
  b.boxBetween(trim,wallA,wallB,4.8,.19,1.4);
  // Stepped eastern upper mass seen in the panorama, approximate depth
  // behind the mapped facade and adjacent to (not in) the street.
  block(b,[[-577,-32.62],[-566,-33.9],[-566,-27.4],[-577,-26.2]],.6,8.5,stone);
  const mt=[-577.1,-33.6];
  bay(b,{...materials,wood:green},mt[0],mt[1],.62,1.4,2.4,Math.PI+.115);
  for(const x of [-574,-569.6]) bay(b,materials,x,-33.25+(x+574)*-.115,4.6,.98,1.61,Math.PI+.115,{window:true});
  for(let i=0;i<22;i++){
    const t=i/21,x=THREE.MathUtils.lerp(wallA[0],wallB[0],t),z=THREE.MathUtils.lerp(wallA[1],wallB[1],t);
    b.box(iron,x,5.15,z,.045,.7,.045);
  }
  b.boxBetween(iron,wallA,wallB,5.48,.055,.055);
  const leaves=b.material(0x3d5b36); const bark=b.material(0x725c43);
  b.cylinder(bark,-579.8,5.9,-28.3,.26,2.65);
  const tree=new THREE.SphereGeometry(1,12,9);tree.scale(1.05,4.1,1.05);
  b.solid(tree,leaves,-579.8,9.8,-28.3);
  b.flushParts();

  // Mapped exterior public parvis; restrained slab paving, column stumps
  // at the documented Crusader arcade and four traversable entrance steps.
  const court=new THREE.Group();court.name='Holy Sepulchre public parvis paving';parent.add(court);b.use(court);
  b.slab(parvisWays[612045223],parvisFloor,.36,stone,{top:paving,spacing:2.2});
  // Street approach at the southern threshold (OSM 616344391: 4 steps).
  for(let i=0;i<4;i++){
    const top=parvisFloor+(i+1)*.16;
    b.box(trim,-577,top-.23,-36.35+i*.47,12.5,.46,.49,.08);
  }
  // Link the landing to the existing street on either side, with gentle
  // one-metre transitions rather than leaving an invisible floating curb.
  b.slab([[-584,-34.56],[-565,-36.04],[-565,-34.6],[-584,-33.12]],parvisFloor+.64,.45,stone,{top:paving,spacing:2.2});
  for(const [x,z] of [[-582.1,-38.45],[-583.0,-41.25]]){
    b.cylinder(trim,x,parvisFloor+.16,z,.82,.32);
    b.cylinder(stone,x,parvisFloor+.46,z,.55,.29);
  }
  b.flushParts();
  return {church,mosque,south,court};
}
