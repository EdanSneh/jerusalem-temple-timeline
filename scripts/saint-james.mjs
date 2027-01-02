import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture, surface } from './model-textures.mjs';
import { grade, footprint } from '../src/models/ground.js';
import { saintJames as site } from '../src/data/saint-james.js';

// Architectural registration: UNESCO 2007 measured plan/sections and
// photographic documentation, present-day OSM 265410575 envelope, courtyard
// and interior Google Maps panoramas (2017/2020). See research/saint-james.md.
const mat=(name,color,pattern='limestone',roughness=.92)=>new T.MeshStandardMaterial({name,color,map:texture(pattern),roughness});
const stone=mat('Rough limestone ashlar',0xbba98b), cut=mat('Pale dressed voussoirs and cornices',0xe0d4bd);
const deep=mat('Weathered stone',0x9d9077), plaster=mat('Pale vault plaster',0xe5dfd0,'sand');
const floor=mat('Paved limestone terrace',0xc5bbab), interior=mat('Polished church flagstones',0xe1ded0);
const timber=mat('Dark carved timber',0x4c3322,'cedar'), iron=mat('Black forged iron',0x333334,'metal',.7);
const cage=mat('White painted iron window cage',0xbfc1bc,'metal',.75);
const gold=mat('Aged gilt bronze',0xc0a465,'metal',.55), glass=mat('Recessed blue-grey glazing',0x536674,'sand',.55);
const lead=mat('Ribbed grey dome sheeting',0xa2a3a2,'qibli-lead-dome',.65);
const carpet=mat('Woven burgundy runner',0x7d3541,'sand',1);
const blue=mat('Cobalt and white decorative ceramic',0xffffff,'glazed-tile',.55);
// Original geometric blue-and-white ceramic pattern, not a copy of a sacred
// image or of any individual historic tile. Four motif repeats per texture.
{
  const size=128, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const a=(x%32)-15.5,b=(y%32)-15.5,r=Math.hypot(a,b),t=Math.atan2(b,a);
    const petals=6.3+3.3*Math.cos(t*8), corner=(Math.abs(a)>10&&Math.abs(b)>10);
    const line=x%32===0||y%32===0;
    const ink=(r<petals&&r>2)||(Math.abs(r-12)<.8)||(corner&&Math.abs(Math.abs(a)+Math.abs(b)-25)<1.4);
    const i=(y*size+x)*4;
    const c=line?[166,164,156]:ink?[36,67,135]:[228,231,224];pixels.set([...c,255],i);
  }
  const tex=new T.DataTexture(pixels,size,size);tex.name='Original cobalt ceramic florets';
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;blue.map=tex;
}

const heading=site.heading, origin=site.anchor;
const toWorld=(x,z)=>[origin[0]+x*Math.cos(heading)+z*Math.sin(heading),origin[1]-x*Math.sin(heading)+z*Math.cos(heading)];
const ground=(x,z)=>grade(footprint(...toWorld(x,z),.08,.08),2026).high;
const churchFloor=grade(footprint(...origin,38,29),2026).high+.12;
const low=grade(footprint(...origin,38,29),2026).low-.30-churchFloor;
const unitBox=new T.BoxGeometry();
const cross=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));

export function saintJamesScene(phase) {
  const modern=phase==='representative', decorated=phase!=='medieval';
  const scene=new T.Scene();scene.name=phase;
  scene.userData={landmark:'saint-james',metricBuilding:true,registeredMetres:true,
    interpretation: modern?'Existing cathedral: UNESCO survey, mapped outline, and courtyard photographs.':
      'Earlier architectural phase; documented medieval masonry and vaulted volumes retained. Pre-1927 dome profile is interpretive.'};
  const parts=new Map();
  function add(g,m,x=0,y=0,z=0,a=0,metric=true) {
    if(g.index)g=g.toNonIndexed();
    g.rotateY(a).translate(x,y,z);
    if(metric){
      const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
      if(u)for(let i=0;i<p.count;i++){
        const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
        const s=m===blue?.84:m===floor||m===interior?1.7:2.35;
        u.setXY(i,(ax>ay&&ax>az?p.getZ(i):p.getX(i))/s,(ay>ax&&ay>az?p.getZ(i):p.getY(i))/(m===blue?.84:s*.68));
      }
    }
    g.rotateY(heading);
    if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g);
  }
  function box(x,y,z,w,h,d,m=stone,a=0){
    if(w<=0||h<=0||d<=0)return;
    add(unitBox.clone().scale(w,h,d),m,x,y+h/2,z,a);
  }
  function cylinder(x,y,z,r1,r2,h,m=stone,n=32) {
    add(new T.CylinderGeometry(r1,r2,h,n),m,x,y+h/2,z);
  }
  function beam(a,b,r,m=iron){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A);
    const l=dir.length();if(l<.005)return;
    const g=new T.CylinderGeometry(r,r,l,8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    const c=A.add(B).multiplyScalar(.5);add(g,m,...c.toArray());
  }
  function frame(x,z,a=0){
    const at=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
    return {
      at,
      box(u,y,v,w,h,d,m=stone){const [xx,zz]=at(u,v);box(xx,y,zz,w,h,d,m,a);},
      add(g,m,u=0,y=0,v=0){const [xx,zz]=at(u,v);add(g,m,xx,y,zz,a);},
      bar(u,y,v,du,dy,dv,r,m=iron){const [xx,zz]=at(u,v),[qx,qz]=at(u+du,v+dv);beam([xx,y,zz],[qx,y+dy,qz],r,m);},
    };
  }
  function archY(x,half,rise) {
    // Two centered circular arcs for the slightly pointed Crusader profiles.
    const r=(rise*rise+half*half)/(2*half),c=r-half;
    return Math.sqrt(Math.max(0,r*r-(Math.abs(x)+c)*(Math.abs(x)+c)));
  }
  function archWall(f,u,v,base,width,top,clear,spring,rise,depth,m=stone,trim=.22){
    const h=clear/2, sh=new T.Shape();
    sh.moveTo(-width/2,0);sh.lineTo(-h,0);sh.lineTo(-h,spring);
    for(let j=1;j<=40;j++){const x=-h+clear*j/40;sh.lineTo(x,spring+archY(x,h,rise));}
    sh.lineTo(h,0);sh.lineTo(width/2,0);sh.lineTo(width/2,top);sh.lineTo(-width/2,top);sh.closePath();
    const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);
    f.add(g,m,u,base,v);
    // Continuous masonry voussoirs occupy the band outside the arch opening.
    // At each side they project modestly from the wall, not into the passage.
    for(let j=0;j<18;j++){
      const t0=-1+2*j/18,t1=-1+2*(j+1)/18;
      const inner0=[t0*h,spring+archY(t0*h,h,rise)],inner1=[t1*h,spring+archY(t1*h,h,rise)];
      const oh=h+trim,outer0=[t0*oh,spring+archY(t0*oh,oh,rise+trim)],outer1=[t1*oh,spring+archY(t1*oh,oh,rise+trim)];
      const sh=new T.Shape();sh.moveTo(...inner0);sh.lineTo(...inner1);sh.lineTo(...outer1);sh.lineTo(...outer0);sh.closePath();
      const g=new T.ExtrudeGeometry(sh,{depth:depth+.08,bevelEnabled:false});g.translate(0,0,-(depth+.08)/2);
      f.add(g,j%4===0?stone:cut,u,base,v);
    }
    for(const s of [-1,1])f.box(u+s*(h+trim/2),base,v,trim,spring,depth+.08,cut);
  }
  // Upper gallery or narrow windows: hole in a physical stone wall, deep
  // reveal and recessed glass, not a dark rectangle pasted on a solid block.
  function windowWall(f,u,v,base,width,height,depth,windows,m=stone) {
    const sh=new T.Shape();sh.moveTo(-width/2,0);sh.lineTo(width/2,0);sh.lineTo(width/2,height);sh.lineTo(-width/2,height);sh.closePath();
    for(const [dx,y,w,h] of windows){
      const p=new T.Path();p.moveTo(dx-w/2,y);p.lineTo(dx-w/2,y+h);p.lineTo(dx+w/2,y+h);p.lineTo(dx+w/2,y);p.closePath();sh.holes.push(p);
    }
    const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);f.add(g,m,u,base,v);
    for(const [dx,y,w,h,grille] of windows){
      f.box(u+dx,base+y,v+.08,w-.09,h-.08,.1,glass);
      for(const s of [-1,1])f.box(u+dx+s*(w/2+.04),base+y-.06,v-depth/2-.02,.12,h+.12,.15,cut);
      f.box(u+dx,base+y-.09,v-depth/2-.04,w+.23,.13,.20,cut);
      f.box(u+dx,base+y+h,v-depth/2-.02,w+.23,.14,.14,cut);
      if(grille&&modern) {
        const out=v-depth/2-.23;
        for(let j=0;j<5;j++)f.bar(u+dx+(j-2)*w/4,base+y,out,0,h,0,.025,cage);
        for(const y0 of [base+y+.04,base+y+h-.04,base+y+h*.5])f.bar(u+dx-w/2,y0,out,w,0,0,.027,cage);
        for(const s of [-1,1])for(const y0 of [base+y,base+y+h])
          f.bar(u+dx+s*w/2,y0,out,0,0,.24,.026,cage);
      }
    }
  }
  function plaque(f,u,y,v,w,h){
    f.box(u,y,v,w,h,.10,deep);
    f.box(u,y+.07,v-.062,w-.14,h-.14,.075,cut);
    f.box(u,y+h*.13,v-.112,w*.11,h*.70,.045,deep);
    f.box(u,y+h*.50,v-.112,w*.57,h*.08,.045,deep);
    for(const s of [-1,1]){
      f.box(u+s*w*.4,y+.08,v-.11,.05,h-.16,.035,stone);
      f.box(u,y+(s+1)/2*(h-.18)+.08,v-.11,w*.84,.045,.035,stone);
    }
  }
  function grille(f,u,v,y,w,h){
    f.box(u,y,v,w,.13,.18,cut);
    for(let i=0;i<=Math.floor(w/.36);i++)f.bar(u-w/2+i*w/Math.floor(w/.36),y+.13,v,0,h-.13,0,.022,iron);
    for(const t of [.2,.85])f.bar(u-w/2,y+h*t,v,w,0,0,.025,iron);
    // Simple forged scroll/lozenge motifs braced against the horizontal rails.
    for(let i=0;i<Math.floor(w/.72);i++){
      const c=u-w/2+.36+i*.72, mid=y+h*.52,d=.20;
      f.bar(c-d,mid,v,d,d,0,.023,iron);f.bar(c,mid+d,v,d,-d,0,.023,iron);
      f.bar(c+d,mid,v,-d,-d,0,.023,iron);f.bar(c,mid-d,v,-d,d,0,.023,iron);
    }
  }
  function deck(x,z,w,d,y,h=.40,material=floor){
    box(x,y,z,w,h,d,material);
    // Edge coping is a supported roof course, not freestanding trim.
    for(const s of [-1,1]) {
      box(x,y+h,z+s*(d/2-.11),w,.25,.22,cut);
      box(x+s*(w/2-.11),y+h,z,.22,.25,d,cut);
    }
  }
  function groin(x,z,w,d,spring,rise) {
    // Two intersecting barrel vaults, gently pointed cross-vault profile.
    const p=[],uv=[],n=18;
    function vertex(i,j) {
      const u=-1+2*i/n,v=-1+2*j/n;
      const h=spring+rise*Math.max(Math.sqrt(Math.max(0,1-u*u)),Math.sqrt(Math.max(0,1-v*v)));
      p.push(x+u*w/2,h,z+v*d/2);uv.push((x+u*w/2)/2.5,(z+v*d/2)/2.5);
    }
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      vertex(i,j);vertex(i+1,j);vertex(i+1,j+1);vertex(i,j);vertex(i+1,j+1);vertex(i,j+1);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,plaster,0,0,0,0,false);
  }
  function roofHole(x0,x1,z0,z1,y,h,cx,cz,r) {
    const s=new T.Shape();s.moveTo(x0,-z0);s.lineTo(x1,-z0);s.lineTo(x1,-z1);s.lineTo(x0,-z1);s.closePath();
    const hole=new T.Path();hole.absarc(cx,-cz,r,0,Math.PI*2,true);s.holes.push(hole);
    const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:36});g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,floor);
  }

  // Main sanctuary: real rectangular exterior with three eastern apses
  // inside, one-metre walls, and three longitudinal vaulted bays.
  box(3.25,low,-2.38,28.1,-low,16.9,stone);
  box(3.25,-.09,-2.38,28.1,.16,16.9,interior);
  const west=frame(-10.75,0,Math.PI/2);
  archWall(west,1.6,0,0,17,12.2,2.2,2.2,.86,1.0,stone,.18);
  // Recessed stepped portal, layered stone orders and deep decorated jambs.
  archWall(west,1.6,-.52,0,3.35,3.43,2.05,2.18,.93,.25,cut,.12);
  for(const s of [-1,1]){
    west.box(1.6+s*1.34,.02,-.70,.29,.22,.38,deep);
    west.box(1.6+s*1.34,.24,-.70,.22,2.13,.27,cut);
    west.box(1.6+s*1.34,2.30,-.70,.35,.21,.42,cut);
  }
  // North or south external walls of the high church; smaller side chapels
  // and roofs remain physically attached to the core rather than isolated.
  box(3.25,0,-10.45,28.1,12.25,.90,stone);
  box(3.25,0,5.61,28.1,12.25,.90,stone);
  const east=frame(17.15,0,-Math.PI/2);
  windowWall(east,-2.38,0,0,16.9,12.25,1.1,[[-5,8,.55,1.15],[0,7.55,.80,1.50],[5,8,.55,1.15]]);
  // Three interior apse/altar recesses; eastern exterior remains a broad planar wall.
  for(const [z,w] of [[-8.38,3.2],[-1.6,6.2],[4.58,2.4]]){
    box(13.6,0,z,5.4,.23,w,interior);
    const f=frame(14.85,z,Math.PI/2);archWall(f,0,0,.25,w+.48,7.7,w-.20,4.5,w*.43,.55,cut,.16);
    box(16.0,.25,z,1.08,.85,w*.57,stone);
    box(16.0,1.1,z,1.20,.15,w*.64,cut);
    if(decorated) {
      const a=frame(15.35,z,Math.PI/2);
      a.box(0,1.2,0,w*.62,3.8,.23,timber);
      for(let j=-1;j<=1;j++){
        a.box(j*w*.19,1.4,-.14,w*.15,2.70,.09,deep);
        a.box(j*w*.19,3.95,-.20,w*.17,.12,.14,gold);
        a.box(j*w*.19,2.75,-.22,.05,.58,.05,gold);
        a.box(j*w*.19,3.10,-.22,.34,.05,.05,gold);
      }
      a.box(0,4.98,-.02,w*.68,.21,.30,gold);
    }
  }
  // Four central supports define the Greek-cross crossing, with piers, plinths,
  // capitals, real arch openings above them, and cross-vaults elsewhere.
  const pierX=[-4.95,2.25],pierZ=[-5.67,2.47];
  for(const x of pierX)for(const z of pierZ){
    box(x,0,z,1.65,.24,1.65,cut);box(x,.24,z,1.48,6.75,1.48,stone);
    box(x,6.99,z,1.80,.35,1.80,cut);box(x,7.34,z,1.57,.32,1.57,deep);
    if(decorated){
      for(const s of [-1,1]){
        box(x+s*.75,.24,z,.05,1.16,1.43,blue);
        box(x,.24,z+s*.75,1.43,1.16,.05,blue);
        box(x+s*.76,1.5,z,.065,4.9,1.24,timber);
        box(x,1.5,z+s*.76,1.24,4.9,.065,timber);
        box(x+s*.81,1.62,z,.03,.10,1.02,gold);
        box(x,1.62,z+s*.81,1.02,.10,.03,gold);
      }
    }
  }
  for(const x of pierX){
    const f=frame(x,-1.6,Math.PI/2);archWall(f,0,0,7.5-4.0,8.15,8.7,6.60,3.95,3.28,.63,cut,.20);
  }
  for(const z of pierZ){
    const f=frame(-1.35,z);archWall(f,0,0,3.5,7.2,8.75,5.8,3.95,3.27,.62,cut,.20);
  }
  // Three nave vault runs; central bay remains open to the domed lantern.
  for(const [x,w] of [[-7.55,6.2],[-1.35,6.4],[5.5,6.2],[11.15,4.4]]){
    groin(x,-8.15,w,3.40,7.15,3.85);
    groin(x,4.40,w,2.65,7.15,3.85);
    if(x!==-1.35)groin(x,-1.6,w,6.55,7.25,4.25);
  }
  if(decorated) {
    for(const z of [-9.96,5.11])box(3.4,.08,z,27.25,1.26,.07,blue);
    box(1.0,.075,-1.6,16.1,.022,4.35,carpet);
    // Hanging lamps on actual chains attached to the crown of each vaulted bay.
    for(const [x,z,h] of [[-7.55,-1.6,11.5],[5.5,-1.6,11.5],[-1.35,-8.15,11],[-1.35,4.4,11],[-1.35,-1.6,17.8]]){
      beam([x,h,z],[x,3.6,z],.018,iron);
      cylinder(x,3.40,z,.37,.15,.25,gold,20);
      cylinder(x,3.25,z,.15,.29,.15,gold,20);
      for(let i=0;i<6;i++){const t=i*Math.PI/3;beam([x+Math.cos(t)*.10,3.39,z+Math.sin(t)*.10],[x+Math.cos(t)*.43,3.65,z+Math.sin(t)*.43],.022,gold);}
      cylinder(x,3.65,z,.46,.46,.055,gold,28);
    }
  }
  const domeX=-1.60,domeZ=-1.60;
  roofHole(-10.99,17.69,-10.88,6.10,11.68,.62,domeX,domeZ,3.30);
  for(const z of [-10.75,5.98])box(3.35,12.30,z,28.0,.34,.23,cut);
  for(const x of [-10.87,17.57])box(x,12.30,-2.38,.22,.34,16.68,cut);

  // Western entrance porch with three 4.80m pointed archways, elevated
  // matroneum and window cages. The schematic terrain rises by ~2.8m
  // toward the interior; adapt the steps inside the porch, not in the courtyard.
  const facade=frame(-17.56,-1.60,Math.PI/2);
  const entranceLow=ground(-18.03,-1.6)+.07-churchFloor;
  const bay=[-6,0,6];
  for(const u of bay){
    const localZ=-1.6-u,bayLow=ground(-18.0,localZ)+.07-churchFloor;
    const lowY=u===0?entranceLow:bayLow;
    archWall(facade,u,0,lowY,6.0,7.50-lowY,4.80,4.0,2.60,.90,stone,.24);
    // Three porch bays support the west gallery. Side bays have a stone
    // parapet and wrought-iron grille in the later appearance, center open.
    const firstX=-18.04,lastX=-11.27,steps=Math.max(1,Math.ceil(-lowY/.20));
    for(let i=0;i<steps;i++){
      const x0=T.MathUtils.lerp(firstX,lastX,i/steps),x1=T.MathUtils.lerp(firstX,lastX,(i+1)/steps);
      const top=T.MathUtils.lerp(lowY,.015,(i+1)/steps);
      box((x0+x1)/2,low,localZ,x1-x0+.006,top-low,5.95,floor);
    }
    groin(-14.65,localZ,6.7,4.80,4.12,2.87);
    if(decorated&&u!==0)grille(facade,u,-.44,lowY+.16,4.55,1.13);
  }
  for(const z of [-10.59,7.39])box(-14.58,low,z,6.96,14.10-low,.44,stone);
  // The gallery floor is directly supported by the vaults and the porch piers.
  box(-14.55,7.02,-1.6,6.97,.48,18.0,floor);
  const upperWindows=[[-7.0,1.30,.84,1.63,true],[-4.3,1.35,.82,1.58,true],[-1.45,1.35,.94,1.75,true],[1.4,1.30,.82,1.58,true],[4.3,1.35,.82,1.58,true],[7.0,1.30,.84,1.63,true]];
  windowWall(facade,0,0,7.50,18,6.28,.9,upperWindows);
  if(decorated){
    for(const u of [-5.65,-2.85,0,2.85,5.65])plaque(facade,u,8.65,-.47,.72,1.08);
    for(const u of [-7.0,-4.3,-1.45,1.4,4.3,7]){
      // Small, recessed upper-wall rosette/square vents seen in the photos.
      facade.box(u,11.38,-.46,.21,.21,.075,deep);
    }
    const portal=frame(-11.33,-1.6,Math.PI/2);
    for(const u of [-2.25,2.25])plaque(portal,u,.93,-.44,.83,1.38);
    // Ceramic image niches appear as framed original geometric tile panels,
    // not fabricated copies of paintings or Armenian inscriptions.
    for(const u of [-3.7,3.7]){
      portal.box(u,.18,-.06,1.12,1.54,.05,blue);
      portal.box(u,.13,-.10,1.26,.09,.10,cut);
      portal.box(u,1.72,-.10,1.26,.09,.10,cut);
    }
  }
  for(const u of bay)groin(-14.60,-1.6+u,6.7,4.8,10.65,3.12);
  deck(-14.55,-1.60,6.95,18.0,13.76,.30);
  // South chapel of Holy Etchmiadzin, four cross-vault bays, actual 25 x 7 m
  // scale. The southern facade has blind/recessed arches and small windows.
  box(3.8,low,9.60,25.0,-low,6.96,stone);box(3.8,-.08,9.60,25,.14,6.96,interior);
  const south=frame(3.8,12.65,Math.PI);
  for(let i=0;i<4;i++){
    const u=-9.375+i*6.25;
    archWall(south,u,0,0,6.25,8.16,5.60,4.07,3.67,.76,stone,.18);
    // Blind niches: backing plaster is visibly recessed from the heavy arch.
    windowWall(south,u,.52,0,5.64,7.93,.36,[[0,3.35,.58,.79,false]],plaster);
    groin(3.8-u,9.60,5.6,5.8,4.02,3.78);
    if(decorated)box(3.8-u,.08,6.28,5.80,1.24,.07,blue);
  }
  box(-8.38,0,9.60,.63,8.24,6.94,stone);box(15.99,0,9.60,.65,8.24,6.94,stone);
  deck(3.8,9.60,25.0,6.94,8.10,.35);
  // West stair wing and east service bay connect to the chapel. These are
  // modest volumes in the mapped outline, not a separate surrounding complex.
  for(const [x,w,h] of [[-13.32,9.25,9.1],[17.04,1.48,6.8]]){
    box(x,low,10.19,w,h-low,5.76,stone);deck(x,10.19,w,5.76,h,.25);
  }
  box(-14.45,low,-11.37,7.13,7.3-low,1.48,stone);deck(-14.45,-11.37,7.13,1.48,7.3,.23);
  box(3.2,low,-11.14,28.0,7.18-low,.57,stone);deck(3.2,-11.14,28,.57,7.18,.25);
  box(-3.35,low,-12.24,5.55,7.5-low,3.05,stone);deck(-3.35,-12.24,5.55,3.05,7.5,.28);

  // Central round stone lantern rises from the flat roof; separate, deeply
  // recessed arched glazed openings and blind arcade with engaged colonnettes.
  const dBase=12.27,drumR=4.10,innerR=3.30;
  function band(a,b,lo,hi,ri,ro,m=stone){
    const positions=[],uv=[],k=Math.max(2,Math.ceil((b-a)*20));
    function pt(t,r,y){return [domeX+Math.cos(t)*r,y,domeZ+Math.sin(t)*r];}
    function tri(p,q,r){for(const v of [p,q,r]){positions.push(...v);uv.push(v[0]/2.2,v[1]/1.3+v[2]/2.2);}}
    function quad(p,q,r,s){tri(p,q,r);tri(r,s,p);}
    for(let i=0;i<k;i++){
      const t0=T.MathUtils.lerp(a,b,i/k),t1=T.MathUtils.lerp(a,b,(i+1)/k);
      quad(pt(t1,ro,lo),pt(t0,ro,lo),pt(t0,ro,hi),pt(t1,ro,hi));
      quad(pt(t0,ri,lo),pt(t1,ri,lo),pt(t1,ri,hi),pt(t0,ri,hi));
      quad(pt(t1,ro,hi),pt(t0,ro,hi),pt(t0,ri,hi),pt(t1,ri,hi));
      quad(pt(t0,ro,lo),pt(t1,ro,lo),pt(t1,ri,lo),pt(t0,ri,lo));
    }
    for(const [t,flip] of [[a,false],[b,true]]){
      const p=pt(t,ri,lo),q=pt(t,ro,lo),r=pt(t,ro,hi),s=pt(t,ri,hi);
      if(flip)quad(p,s,r,q);else quad(p,q,r,s);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m,0,0,0,0,false);
  }
  band(0,2*Math.PI,dBase,12.63,innerR,drumR+.17,cut);
  const count=12, pitch=Math.PI*2/count,opening=.30;
  for(let i=0;i<count;i++){
    const center=i*pitch,window=i%3===0;
    band(center-pitch/2,center-opening/2,12.63,15.20,innerR,drumR);
    band(center+opening/2,center+pitch/2,12.63,15.20,innerR,drumR);
    band(center-opening/2,center+opening/2,12.63,13.08,innerR,drumR);
    for(let j=0;j<12;j++){
      const s0=-1+2*j/12,s1=-1+2*(j+1)/12,t0=center+opening*s0/2,t1=center+opening*s1/2;
      const h=14.34+.70*Math.max(archY(s0,.99,1)/1.03,archY(s1,.99,1)/1.03);
      // Stone above the arch crown; actual arch openings in four bays.
      band(t0,t1,Math.max(14.34,h),15.20,innerR,drumR,stone);
      if(window)band(t0,t1,13.08,Math.max(14.34,h),innerR+.16,innerR+.22,glass);
      else band(t0,t1,13.08,Math.max(14.34,h),innerR,drumR-.15,deep);
      band(t0,t1,Math.max(14.34,h)-.105,Math.max(14.34,h)+.035,drumR-.10,drumR+.06,cut);
    }
    for(const t of [center-opening/2,center+opening/2]){
      const x=domeX+Math.cos(t)*drumR,z=domeZ+Math.sin(t)*drumR;
      cylinder(x,13.05,z,.105,.105,1.37,cut,10);cylinder(x,14.40,z,.15,.12,.11,cut,10);
    }
    if(window&&modern){
      const f=frame(domeX+Math.cos(center)*(innerR+.30),domeZ+Math.sin(center)*(innerR+.30),Math.PI/2-center);
      for(const s of [-1,0,1])f.box(s*.25,13.1,0,.035,1.27,.05,cage);
      f.box(0,13.71,0,.84,.035,.05,cage);
    }
  }
  band(0,Math.PI*2,15.12,15.40,innerR,drumR+.18,cut);
  // Existing roof photo shows the broad sloping stone collar and smaller
  // ribbed metal cap. Earlier dome geometry is a deliberately plain study.
  function lathe(x,z,profile,m,steps=72){
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),steps);
    add(g,m,x,0,z,0,false);
  }
  lathe(domeX,domeZ,[[4.19,15.36],[4.19,15.52],[3.65,15.76],[2.41,16.18],[2.32,16.26]],stone);
  cylinder(domeX,16.12,domeZ,2.46,2.46,.19,cut);
  if(modern) {
    const profile=[...Array(22)].map((_,i)=>{const t=(Math.PI/2)*i/21;return [2.38*Math.cos(t),16.26+2.02*Math.sin(t)];});
    lathe(domeX,domeZ,profile,lead);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      for(let j=1;j<profile.length;j++){
        const b=profile[j-1],c=profile[j];
        beam([domeX+Math.cos(a)*(b[0]+.015),b[1]+.012,domeZ+Math.sin(a)*(b[0]+.015)],
          [domeX+Math.cos(a)*(c[0]+.015),c[1]+.012,domeZ+Math.sin(a)*(c[0]+.015)],.026,lead);
      }
    }
  }else{
    lathe(domeX,domeZ,Array.from({length:24},(_,i)=>{const t=(Math.PI/2)*i/23;return [2.38*Math.cos(t),16.26+2.10*Math.sin(t)];}),cut);
  }
  // Shallow inner domical vault: underside reaches the documented ~17.8 m.
  const innerCap=new T.SphereGeometry(1,36,18,0,Math.PI*2,0,Math.PI/2);
  innerCap.scale(2.75,2.4,2.75).translate(0,15.40,0);
  innerCap.scale(-1,1,1);innerCap.computeVertexNormals();add(innerCap,plaster,domeX,0,domeZ);
  cylinder(domeX,18.28,domeZ,.16,.23,.28,cut,16);
  box(domeX,18.56,domeZ,.10,1.22,.10,iron);
  box(domeX,19.25,domeZ,.63,.10,.10,iron);
  // Small separate bell turret at the east end of the southern roof, with
  // masonry plinth, four open arches, a pointed roof and cross.
  const bellX=13.6,bellZ=9.65,bellBase=8.45;
  box(bellX,bellBase,bellZ,2.55,.39,2.55,cut);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,f=frame(bellX,bellZ,a);
    archWall(f,0,1.07,bellBase+.39,2.14,3.25,1.32,1.69,.96,.26,stone,.12);
  }
  box(bellX,bellBase+3.64,bellZ,2.45,.30,2.45,cut);
  cylinder(bellX,bellBase+3.94,bellZ,.13,1.45,2.0,cut,4);
  box(bellX,bellBase+5.94,bellZ,.08,.80,.08,iron);box(bellX,bellBase+6.38,bellZ,.43,.08,.08,iron);
  if(!modern)cylinder(bellX,bellBase+1.95,bellZ,.43,.64,.73,gold,18);
  // Modest terrace rail above the south chapel, according to survey photo.
  if(modern){
    for(let i=0;i<=41;i++)box(-8.2+i*.59,8.51,12.95,.035,.66,.04,iron);
    beam([-8.2,9.16,12.95],[16,9.16,12.95],.026,iron);
  }
  const meshes=[...parts].map(([m,gs])=>{const mesh=new T.Mesh(mergeGeometries(gs),m);mesh.receiveShadow=true;scene.add(mesh);return mesh;});
  const b=new T.Box3().setFromObject(scene);scene.userData.baseY=churchFloor+b.min.y;
  for(const mesh of meshes)mesh.geometry.translate(0,-b.min.y,0);
  scene.userData.entrance={x:-18.04,z:-1.6,relativeY:entranceLow-b.min.y};
  scene.userData.churchFloor=churchFloor;
  return scene;
}
