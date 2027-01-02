import * as THREE from 'three';

// Ground plan, registered to the existing south entrance and mapped domes.
// William Harvey 1955; Tucci/Bonora 2007–09 point-cloud survey, figs 42–45.
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
export const rotunda = [-22.06,-21.43];
export const katholikon = [1.55,-24.45];
export const circle=(x,z,r,n=48)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*Math.PI*2/n),z+r*Math.sin(i*Math.PI*2/n)]);
const entry=rect(-3.05,-.8,3.65,3.8);
const hall = rect(-1.0,-8.3,10.2,11.7);
const south = rect(-11.8,-11.3,21.0,7.7);
const rotundaRoom=circle(...rotunda,15.45);
const nave=rect(1.0,-23.2,23.3,13.6);
const crossing=rect(-10.5,-22.0,7.5,7.0);
const north=rect(0,-33.5,27.5,5.8);
const east=rect(13.2,-23.2,15.6,18.2);
const apse=circle(17.1,-24.3,8.2);
export const churchCavities=[entry,hall,south,rotundaRoom,nave,crossing,north,east,apse,
  rect(5.8,-14.4,8.1,7.4),rect(-7.6,-16.0,6.4,7.8)];
export const upperCavities=[rotundaRoom,nave,crossing,north,east,apse,south,
  rect(-1.0,-9.5,10.2,10),rect(5.8,-14.4,8.1,7.4),rect(-7.6,-16.0,6.4,7.8)];
export const domeCavities=[circle(...rotunda,11.35),circle(...katholikon,6.30)];

// Exact planar scanline decomposition into non-overlapping trapezoids.
// Each band starts/ends at a polygon vertex or edge crossing, so the order
// of all boundaries remains consistent across the band. This keeps original
// exterior OSM outlines intact while carving the union of actual rooms.
export function planBands(outer, cut=[], union=false) {
  const edges=[], events=[];
  const add=(polygon,set,index)=>{
    polygon.forEach((a,i)=>{
      const b=polygon[(i+1)%polygon.length];events.push(a[1]);
      if(Math.abs(b[1]-a[1])<1e-7)return;
      const m=(b[0]-a[0])/(b[1]-a[1]);
      edges.push({lo:Math.min(a[1],b[1]),hi:Math.max(a[1],b[1]),m,k:a[0]-m*a[1],set,index});
    });
  };
  outer.forEach((p,i)=>add(p,0,i));cut.forEach((p,i)=>add(p,1,i));
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
    const a=edges[i],b=edges[j];if(Math.abs(a.m-b.m)<1e-9)continue;
    const z=(b.k-a.k)/(a.m-b.m);
    if(z>Math.max(a.lo,b.lo)+1e-7&&z<Math.min(a.hi,b.hi)-1e-7)events.push(z);
  }
  const levels=[...new Set(events.map(x=>Math.round(x*1e6)/1e6))].sort((a,b)=>a-b);
  const parts=[];
  for(let i=1;i<levels.length;i++){
    const lo=levels[i-1],hi=levels[i],mid=(lo+hi)/2;
    if(hi-lo<1e-6)continue;
    const row=edges.filter(e=>e.lo<mid&&e.hi>mid).sort((a,b)=>(a.m*mid+a.k)-(b.m*mid+b.k));
    const active=[new Set(),new Set()];let start=null;
    for(const e of row){
      const before=active[0].size>0&&(union||!active[1].size);
      if(active[e.set].has(e.index))active[e.set].delete(e.index);else active[e.set].add(e.index);
      const after=active[0].size>0&&(union||!active[1].size);
      if(!before&&after)start=e;
      if(before&&!after&&start){
        const x=(e,z)=>e.m*z+e.k;
        if(x(e,mid)-x(start,mid)>1e-6)parts.push([[x(start,lo),lo],[x(e,lo),lo],[x(e,hi),hi],[x(start,hi),hi]]);
        start=null;
      }
    }
  }
  return parts;
}
function shape(p){const s=new THREE.Shape();p.forEach(([x,z],i)=>s[i?'lineTo':'moveTo'](x,-z));s.closePath();return s;}
export function carvedBlock(b, outline, cuts, bottom, height, material){
  const parts=planBands([outline],cuts);
  if(!parts.length)return;
  // No extra draw per band: one combined extruded buffer per exterior mass.
  const geo=new THREE.ExtrudeGeometry(parts.map(shape),{depth:height,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  const {position,normal,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(Math.abs(normal.getY(i))>.9)uv.setXY(i,x/3.1,z/3.1);
    else uv.setXY(i,(x*normal.getZ(i)-z*normal.getX(i))/3.1,(y+bottom)/2.35);
  }
  b.solid(geo,material,0,bottom,0);
}
const archGeometries=new Map();
function portal(b,stone,x,z,span,jamb,rise,depth,heading){
  const key=[span,rise,depth].join(":");
  if(!archGeometries.has(key)){
  const r=span/2,s=new THREE.Shape();
  s.moveTo(-r,0);s.quadraticCurveTo(-r,rise*.9,0,rise);s.quadraticCurveTo(r,rise*.9,r,0);
  const t=.36;s.lineTo(r+t,0);s.quadraticCurveTo(r+t,(rise+t)*.9,0,rise+t);
  s.quadraticCurveTo(-r-t,(rise+t)*.9,-r-t,0);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:14});
  archGeometries.set(key,g);
  }
  b.part(archGeometries.get(key),stone,x,jamb,z,1,1,1,heading);
}
function column(b,stone,trim,x,z,h,d=1.05){
  b.cylinder(stone,x,h/2,z,d,h);
  b.box(trim,x,.16,z,d*1.24,.32,d*1.24);
  b.box(trim,x,h-.18,z,d*1.32,.36,d*1.32);
}
export function buildInterior(b,materials) {
  const {stone,trim,dark,wood,iron}=materials;
  const marble=b.material(0xb4a9a0), rose=b.material(0xbd7e6b,.56), porcelain=b.material(0xe2d4c3,.55);
  const paleRose=b.material(0xc4aa98,.62);paleRose.map=stone.map;
  const shaft=b.material(0xa19a95), gilded=b.material(0xc8a149,.52,.35), blue=b.material(0x2c3447,.85);
  const black=b.material(0x453c36), glow=b.material(0xffdb8d,.35);glow.emissive.setHex(0xffb45d);glow.emissiveIntensity=.65;
  const cloth=b.material(0x7b2925,.92);
  // Polished floor bands: unioned to prevent z-fighting at adjoining rooms.
  const floor=planBands(churchCavities,[],true);
  const g=new THREE.ExtrudeGeometry(floor.map(shape),{depth:.045,bevelEnabled:false});g.rotateX(-Math.PI/2);
  b.solid(g,marble,0,-.045,0);
  // Entrance vestibule, Stone of Anointing, low divan by the door and
  // the memorial mosaic as a restrained colored original, no copied imagery.
  b.box(rose,-3.0,.13,-11.50,2.2,.26,1.0);
  b.box(porcelain,-3,.045,-11.5,2.55,.09,1.34);
  // The rear mosaic wall is a genuine partition, its original artwork is
  // represented abstractly by the three colored framed panels.
  b.box(stone,-2.7,3.55,-13.35,7.2,7.1,.62);
  for(let i=0;i<3;i++){
    const x=-5+i*2.30;
    b.box(trim,x,2.65,-12.995,2.23,3.3,.10);
    b.box(blue,x,2.65,-12.925,2.04,3.1,.045);
    b.box(gilded,x,2.65,-12.89,1.75,2.8,.02);
    b.box(b.material(i===1?0x9e8070:0xa7956d),x,2.65,-12.87,1.64,2.69,.02);
  }
  // Blue railing and red cloth on wall, with pendant lamps held by a
  // masonry-mounted projecting beam; no floating chains.
  b.box(blue,-2.7,5.62,-12.84,7.2,.25,.33);
  for(const x of [-5.6,-2.7,.2]){
    b.box(iron,x,5.40,-12.20,.11,.13,1.5);
    b.box(cloth,x,4.95,-12.84,.62,1.03,.05);
    b.box(gilded,x,4.98,-12.80,.06,.62,.03);
    b.box(gilded,x,5.12,-12.80,.37,.06,.03);
  }
  b.box(iron,-2.7,5.4,-11.5,6.0,.075,.075);
  const lampGoldGeometry=new THREE.SphereGeometry(.105,12,8),lampGlowGeometry=new THREE.SphereGeometry(.065,10,8);
  for(let i=0;i<8;i++){
    const x=-5.25+i*.69;
    b.cylinder(iron,x,3.75,-11.5,.025,3.30);
    b.part(lampGoldGeometry,gilded,x,2.1,-11.5,1,1,1);
    b.part(lampGlowGeometry,glow,x,2.2,-11.5,1,1,1);
  }
  b.box(wood,-5.2,.27,-2.1,.6,.54,2.2);b.box(cloth,-5.2,.59,-2.1,.6,.10,2.2);
  b.box(wood,4.9,3.1,-5.55,.22,4.8,7.7);
  // Anastasis: alternating massive piers and columns, upper gallery arcs.
  const [cx,cz]=rotunda,r=10.65;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
    if(i%4===0)b.box(trim,x,4.55,z,1.55,9.1,1.65,-a);
    else column(b,shaft,trim,x,z,8.35,1.18);
    const mid=a+Math.PI/16,chord=2*r*Math.sin(Math.PI/16);
    const mx=cx+r*Math.cos(mid)*Math.cos(Math.PI/16),mz=cz+r*Math.sin(mid)*Math.cos(Math.PI/16);
    portal(b,trim,mx,mz,chord-1.15,8.1,1.8,.48,-mid-Math.PI/2);
    b.box(trim,mx,10.5,mz,chord,.54,1.3,-mid-Math.PI/2);
  }
  // The circular gallery and dome drum remain open above the central chamber.
  const ringGeo=new THREE.RingGeometry(10.45,15.05,64);
  ringGeo.rotateX(-Math.PI/2);b.solid(ringGeo,trim,cx,10.72,cz);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=cx+r*Math.cos(a),z=cz+r*Math.sin(a);
    b.cylinder(shaft,x,13.0,z,.66,4.3);
    b.box(trim,x,15.08,z,.86,.34,.86);
    const mid=a+Math.PI/16,chord=2*r*Math.sin(Math.PI/16);
    portal(b,trim,cx+r*Math.cos(mid)*Math.cos(Math.PI/16),cz+r*Math.sin(mid)*Math.cos(Math.PI/16),
      chord-.7,15.15,1.35,.28,-mid-Math.PI/2);
  }
  const upperRing=new THREE.RingGeometry(10.5,15.05,64);upperRing.rotateX(-Math.PI/2);
  b.solid(upperRing,trim,cx,17.45,cz);
  // The 1810 Aedicule, east-facing entrance to Chapel of the Angel and
  // inner burial chamber. Dimensions from NTUA survey (2018): 2.9×3.4,
  // 2.0×1.9m. The cave's low breast-height entry is visual only.
  const ax=cx,az=cz;
  // 7.85×5.20m outer study, ~8.3×5.5 including projecting trim.
  for(const s of [-1,1]) {
    b.box(paleRose,ax,3.07,az+s*2.30,7.6,6.14,.56);
    b.box(rose,ax,1.13,az+s*2.61,7.60,2.23,.12);
    b.box(porcelain,ax,2.34,az+s*2.64,7.85,.21,.18);
    b.box(porcelain,ax,5.88,az+s*2.64,7.85,.30,.22);
    for(const x of [-2.8,-1.4,1.0,2.55]){
      b.cylinder(porcelain,ax+x,3.95,az+s*2.65,.32,3.0);
      b.box(gilded,ax+x,5.50,az+s*2.65,.47,.28,.45);
      b.box(porcelain,ax+x,2.45,az+s*2.65,.44,.21,.45);
    }
    for(const x of [-2.1,.1,1.95]){
      b.box(black,ax+x,3.86,az+s*2.66,1.07,2.25,.075);
      b.box(gilded,ax+x,4.05,az+s*2.71,.83,1.67,.04);
      b.box(blue,ax+x,4.07,az+s*2.74,.67,1.45,.04);
    }
  }
  b.box(paleRose,ax-3.70,3.07,az,.55,6.14,4.6);
  b.box(paleRose,ax+3.70,4.12,az,.55,4.04,4.60);
  for(const side of [-1,1])b.box(paleRose,ax+3.70,1.04,az+side*1.47,.55,2.08,1.66);
  portal(b,porcelain,ax+4.02,az,1.38,2.04,.48,.24,Math.PI/2);
  b.box(porcelain,ax,6.22,az,8.30,.32,5.50);
  b.box(trim,ax,6.49,az,8.0,.24,5.25);
  for(const s of [-1,1]){
    b.cylinder(porcelain,ax+4.05,2.56,az+s*1.05,.31,5.1);
    b.box(gilded,ax+4.05,5.07,az+s*1.05,.45,.24,.45);
    b.box(blue,ax+4.02,3.8,az+s*1.85,.10,1.55,.75);
  }
  // The west cupola reaches approximately 12.1m in the NTUA survey.
  b.cylinder(rose,ax-1.75,6.98,az,3.3,.7);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;b.cylinder(porcelain,ax-1.75+Math.cos(a)*1.4,8.03,az+Math.sin(a)*1.4,.22,1.55);
  }
  b.cylinder(porcelain,ax-1.75,8.85,az,3.25,.22);
  const onion=new THREE.LatheGeometry([
    [1.61,0],[1.78,.4],[1.9,.8],[1.78,1.22],[1.33,1.65],[.70,2.08],[.37,2.38],[.13,2.62],[0,2.72]
  ].map(([x,y])=>new THREE.Vector2(x,y)),32);
  b.solid(onion,black,ax-1.75,8.94,az);
  b.box(gilded,ax-1.75,11.85,az,.065,.60,.065);
  b.box(gilded,ax-1.75,11.99,az,.4,.065,.065);
  // 2.9×3.4m antechamber, central sacred stone. The low actual tomb
  // opening is modeled at human scale, but the full-height walker will
  // not squeeze through it; visualize the marble bench beyond.
  for(const side of [-1,1]) b.box(porcelain,ax+1.95,1.8,az+side*1.84,2.9,3.6,.28);
  b.box(porcelain,ax+.24,3.12,az,.48,3.6,3.4);
  for(const side of [-1,1]) b.box(porcelain,ax+.24,.65,az+side*1.08,.48,1.30,1.24);
  b.box(porcelain,ax+1.9,.47,az,.62,.94,.58);
  for(const side of [-1,1])b.box(porcelain,ax-1.65,1.5,az+side*1.10,2,3,.30);
  b.box(porcelain,ax-2.8,1.5,az,.30,3,2.2);
  b.box(porcelain,ax-1.6,.44,az-.64,1.94,.88,.58);
  b.box(rose,ax-1.65,3.15,az,2.25,.30,2.30);
  // Catholicon: central nave, columns, iconostasis and altar screen.
  for(const s of [-1,1]){
    for(const x of [-7.1,-2.1,2.9,7.9]){
      column(b,stone,trim,x,-23.2+s*5.15,9.0,1.32);
    }
    for(const x of [-4.6,.4,5.4]){
      portal(b,trim,x,-23.2+s*5.15,3.68,8.75,2.0,.44,0);
    }
  }
  for(const z of [-28,-24.8,-21.6,-18.4]){
    b.box(wood,10.05,2.15,z,.32,4.3,3.0);
    b.box(gilded,9.87,2.8,z,.08,1.65,1.9);
    b.box(blue,9.80,2.8,z,.06,1.40,1.62);
  }
  b.box(gilded,10.02,4.45,-23.2,.44,.32,13.3);
  b.cylinder(rose,.8,.35,-23.2,1.1,.70);
  b.cylinder(porcelain,.8,.75,-23.2,.80,.10);
  // Closed chapel backs and altar partition: the ambulatory remains
  // walkable around the east end, without opening private sacristies.
  for(const z of [-28.65,-17.65])b.box(trim,15.7,2.8,z,10.7,5.6,.6);
  b.box(trim,21.2,2.8,-23.2,.6,5.6,11.0);
  // Calvary stairs visible beside the entry; gated upper area retained as a
  // separate chapel, not an invented access route into the unmodeled rooms.
  for(let i=0;i<13;i++)b.box(trim,3.7,(i+1)*.145,-3.4-i*.31,1.45,(i+1)*.29,.33);
  b.box(iron,3.7,4.0,-7.60,1.45,.95,.065);
  for(let x=3.07;x<4.5;x+=.22)b.box(iron,x,4.0,-7.62,.035,.95,.07);
  b.flushParts();
}
