import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture, surface } from './model-textures.mjs';
import { cityHeight, templeMountDeckY } from '../src/models/site-plan.js';
import { terrainHeight } from '../src/core/background.js';

export const metricBuildings = {
  'cotton-market': { x: -209.7, z: -24.7 },
  'chain-gate': { x: -151, z: 49.6 },
  'khan-sultan': { x: -400, z: 81 },
  'muristan-bazaar': { x: -557, z: 54 },
  'austrian-hospice': { x: -355.6, z: -288.8 },
};
const stone = new T.MeshStandardMaterial({ name: 'Ashlar', color: 0xd9c5a6, map: texture('limestone'), roughness: .96 });
const pale = new T.MeshStandardMaterial({ name: 'Dressed limestone', color: 0xf0dfc0, map: texture('limestone'), roughness: .92 });
const dark = new T.MeshStandardMaterial({ name: 'Dark voussoirs', color: 0x8e8070, map: texture('limestone'), roughness: .9 });
const paving = new T.MeshStandardMaterial({ name: 'Pedestrian pavement', color: 0xc5b296, map: texture('limestone'), roughness: .98 });
const timber = new T.MeshStandardMaterial({ name: 'Shop shutters', color: 0x775637, map: texture('cedar'), roughness: .9 });
const green = new T.MeshStandardMaterial({ name: 'Painted door', color: 0x38634f, map: texture('cedar'), roughness: .8 });
const bronze = new T.MeshStandardMaterial({ name: 'Metal railing', color: 0x3c433b, map: texture('metal'), roughness: .7 });
const boxGeo = new T.BoxGeometry();
const rotate = (x,z,a) => [x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];

export function marketScene(id, phase) {
  const anchor = metricBuildings[id];
  const scene = new T.Scene();
  scene.name = phase;
  scene.userData = { landmark: id, metricBuilding: true, interpretation: 'Measured where documented; other dimensions illustrative' };
  const parts = new Map();
  function add(g,m) {
    if (g.index) g = g.toNonIndexed();
    if (!parts.has(m)) parts.set(m,[]);
    parts.get(m).push(g);
  }
  function box(x,y,z,w,h,d,m=stone,a=0) {
    if (w<=0 || h<=0 || d<=0) return;
    add(surface(boxGeo,w,h,d).clone().scale(w,h,d).rotateY(a).translate(x,y,z),m);
  }
  function cylinder(x,y,z,r,h,m=pale) {
    add(surface(new T.CylinderGeometry(1,1,1,16),r*2,h,r*2).scale(r,h,r).translate(x,y,z),m);
  }
  function frame(x,z,a=0) {
    return {
      box(u,y,v,w,h,d,m=stone) { const [px,pz]=rotate(u,v,a);box(x+px,y,z+pz,w,h,d,m,a); },
      arch(u,y,v,rise,half,thickness,depth,alternate=false) {
        // Wedge-shaped masonry with actual empty opening below. Each wedge's normals
        // and repeating UVs are generated in metres rather than stretched to the span.
        const count=14;
        for(let i=0;i<count;i++){
          const lo=Math.PI*i/count,hi=Math.PI*(i+1)/count;
          const sh=new T.Shape();
          sh.moveTo(Math.cos(lo)*half,Math.sin(lo)*rise);
          sh.lineTo(Math.cos(lo)*(half+thickness),Math.sin(lo)*(rise+thickness));
          sh.lineTo(Math.cos(hi)*(half+thickness),Math.sin(hi)*(rise+thickness));
          sh.lineTo(Math.cos(hi)*half,Math.sin(hi)*rise);
          sh.closePath();
          const g=new T.ExtrudeGeometry(sh,{ depth, bevelEnabled:false });
          const uv=g.attributes.uv;
          for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/4,uv.getY(j)/2);
          g.translate(u,y,v-depth/2).rotateY(a).translate(x,0,z);
          add(g,alternate&&i%2===0?dark:stone);
        }
      },
    };
  }
  const height = (u,v) => Math.max(terrainHeight(anchor.x+u,anchor.z+v),cityHeight(anchor.x+u,anchor.z+v))+.12;
  function slab(x,y,z,w,d,a=0) {box(x,y-.10,z,w,.2,d,paving,a);}
  // A 3.17m vaulted bay for each shop pair. Real openings on corridor and
  // transverse sightlines; shallow shop chambers, not a row of solid cubes.
  function marketBay(f,y,v,pitch,half,depth,roof=true) {
    const total=half+depth;
    f.box(0,y-.10,v,2*total,.2,pitch,paving);
    for(const s of [-1,1]){
      f.box(s*(total-.15),y+1.55,v,.3,3.1,pitch);
      f.box(s*(half+depth/2),y+1.55,v-pitch/2,depth,3.1,.22);
      f.box(s*half,y+1.55,v-pitch/2,.35,3.1,.32,pale);
      f.box(s*(half+depth/2),y+3.12,v,depth,.24,pitch);
      f.box(s*(half+.09),y+.40,v, .18,.8,pitch-.45,timber);
    }
    if(roof){
      f.arch(0,y+2.75,v,1.95,half,.3,pitch-.52);
      f.arch(0,y+2.75,v-pitch/2,1.95,half,.35,.46);
      // Continuous side roofing, with a narrow natural light opening at every bay.
      for(const s of [-1,1]) f.box(s*(half+.15),y+2.95,v,.3,.45,pitch);
    }
  }
  if(id==='cotton-market'){
    const theta=Math.PI/2+.104; // longitudinal local z follows the east–west mapped street.
    const f=frame(0,0,theta), pitch=95/30;
    for(let i=0;i<30;i++){
      const v=-47.5+pitch*(i+.5);
      const [u,w]=rotate(0,v,theta);
      // Interpreted surface rises toward the Haram while following the surrounding city.
      const y=Math.max(height(u,w),T.MathUtils.lerp(-13.3,templeMountDeckY+.1,(v+47.5)/95));
      marketBay(f,y,v,pitch,1.8,3.1,true);
      if(i<29){
        const vn=v+pitch/2,[un,wn]=rotate(0,vn,theta);
        const next=Math.max(height(un,wn),T.MathUtils.lerp(-13.3,templeMountDeckY+.1,(vn+47.5)/95));
        f.box(0,Math.max(next,y)-.07,vn,3.6,Math.max(.14,Math.abs(next-y)+.14),.25,paving);
      }
    }
    if(phase==='extended'){
      // The Ottoman shop expansion is represented by frontage details, not a longer bazaar.
      for(let i=0;i<4;i++){const v=-46+i*2.5,[u,w]=rotate(0,v,theta);const y=Math.max(height(u,w),T.MathUtils.lerp(-13.3,templeMountDeckY+.1,(v+47.5)/95)); f.box((i%2?1:-1)*2.2,y+1.5,v,.08,2,1.4,timber);}
    }
  } else if(id==='chain-gate'){
    const f=frame(0,0,Math.PI/2), y=templeMountDeckY+.04;
    f.box(0,y-.12,0,11.7,.24,8.4,paving);
    for(const [u,closed] of [[-2.8,false],[2.8,phase==='one-closed']]){
      for(const v of [-3.65,2.9]){
        for(const s of [-1,1]){
          f.box(u+s*1.77,y+1.8,v,.72,3.6,.9,stone);
          f.box(u+s*1.38,y+1.6,v,.22,3.2,.7,pale);
        }
        f.arch(u,y+3.3,v,1.6,1.45,.45,.8,true);
        f.box(u,y+5.45,v,4.2,.7,.9);
      }
      f.arch(u,y+3.25,-.35,1.6,1.55,.35,5.7);
      if(closed) f.box(u,y+1.6,2.9,2.9,3.2,.2,green);
      else for(const s of [-1,1]) f.box(u+s*1.35,y+1.5,2.1,.15,3,.8,green);
    }
    for(const u of [-5.6,0,5.6]) f.box(u,y+2.75,-.35,.65,5.5,7.8);
  } else if(id==='khan-sultan'){
    // Street entrance to the south; covered market and stable hall to the north,
    // then a separate open courtyard with two tiers of cells.
    const f=frame(0,0), entrance=27;
    for(let i=0;i<8;i++){const v=entrance-i*3.15; marketBay(f,height(0,v),v,3.15,1.55,3.1,true);}
    if(phase==='earlier') {
      // Only the earlier covered hall is represented before Barquq's documented renewal.
      scene.userData.interpretation='Earlier covered market, without reconstructed Mamluk courtyard';
    } else {
    const courtyardZ=-15,courtW=12,courtD=23,y=height(0,courtyardZ);
    slab(0,y,courtyardZ,courtW+9,courtD+3);
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const v=courtyardZ-courtD/2+2+i*3.8;
        f.box(s*10.3,y+3.4,v,.5,6.8,3.8);
        f.box(s*8.25,y+3.4,v-1.9,4.5,6.8,.3);
        f.box(s*8.25,y+3.3,v,4.5,.28,3.8,pale);
        f.box(s*8.25,y+6.75,v,4.5,.3,3.8,pale);
        for(let level=0;level<2;level++){
          const h=y+level*3.3;
          const face=frame(s*6.1,v,Math.PI/2);
          for(const k of [-1,1])face.box(k*1.45,h+1,0,.75,2,.55,pale);
          face.arch(0,h+1.95,0,.85,1.05,.28,.55);
        }
        f.box(s*5.3,y+3.27,v,1.35,.22,3.8,pale);
        f.box(s*4.7,y+3.72,v,.1,.75,3.8,bronze);
      }
    }
    f.box(0,y+3.4,courtyardZ-12.8,21,.55,1);
    f.box(0,y+5.0,courtyardZ-12.8,21,3.4,1);
    // A solid, continuous threshold links the covered hall's last floor to
    // the courtyard. Match the actual end elevations, with a small overlap
    // into each slab so a walker never meets an unsupported seam.
    const hallEnd=entrance-7*3.15, hallY=height(0,hallEnd);
    const south=hallEnd-3.15/2+0.05, north=courtyardZ+13-0.05;
    const underside=Math.min(hallY,y,height(0,(south+north)/2))-.3;
    const profile=new T.Shape();
    profile.moveTo(north,y); profile.lineTo(south,hallY);
    profile.lineTo(south,underside); profile.lineTo(north,underside);
    profile.closePath();
    const ramp=new T.ExtrudeGeometry(profile,{depth:3.1,bevelEnabled:false});
    const uv=ramp.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/2);
    ramp.rotateY(-Math.PI/2).translate(1.55,0,0);
    add(ramp,paving);
    // Tall masonry portal at the courtyard mouth, not an isolated floating
    // slabs-only bridge. Preserve the full 3.1 m pedestrian opening.
    for(const side of [-1,1]){
      f.box(side*1.78,y+1.25,north,.46,2.8,.65,pale);
      f.box(side*1.8,(y+hallY)/2-.18,(north+south)/2,.45,Math.abs(y-hallY)+.3,south-north,stone);
    }
    f.arch(0,y+2.6,north,1.5,1.55,.34,.65);
    }
  } else if(id==='muristan-bazaar'){
    // Open pedestrian square and short intersecting streets. Based on the
    // existing OSM Muristan polygon and Aftimos centerline network.
    const squareY=height(-3,-25); slab(-3,squareY,-25,19,17);
    cylinder(-3,squareY+.35,-25,2.6,.65);cylinder(-3,squareY+1.05,-25,.52,1.5);cylinder(-3,squareY+1.7,-25,1.25,.25);
    const rows=[[-23,-9,0,6], [18,-8,0,7],[-20,24,0,5], [14,28,0,5],[-1,-43,Math.PI/2,6],[-3,-6,Math.PI/2,4], [-19,37,Math.PI/2,4]];
    for(const [x,z,a,n] of rows){
      for(let j=0;j<n;j++){
        const offset=(j-(n-1)/2)*3.7,[u,v]=rotate(0,offset,a);
        const cx=x+u,cz=z+v,y=height(cx,cz),f=frame(cx,cz,a);
        slab(cx,y,cz,7,3.7,a);
        f.box(-3,y+2.8,0,.4,5.6,3.7);
        f.box(0,y+2.8,-1.85,6,5.6,.35);
        f.box(0,y+5.65,0,6,.3,3.7);
        f.box(3,y+4.2,0,.45,2.9,3.7);
        for(const k of [-1,1])f.box(3,y+1.4,k*1.5,.5,2.8,.7,pale);
        f.box(3.2,y+2.8,0,1.75,.15,3.4,j%2?dark:green);
      }
    }
    // Approaches from Muristan Street, David Street and the Christian Quarter.
    for(const [x,z,a,l] of [[14,-30,Math.PI/2,30],[-3,11,0,54],[-14,-42,.5,24]]){
      const f=frame(x,z,a);
      for(let i=0;i<Math.ceil(l/3);i++){const v=i*3-l/2,[u,w]=rotate(0,v,a);f.box(0,height(x+u,z+w)-.1,v,3.6,.2,3,paving);}
    }
  } else if(id==='austrian-hospice'){
    // Mapped main building footprint approx. 46 x 23 m, not the whole property.
    const a=-.305, f=frame(0,0,a), y=height(0,0)+.25;
    const stories=phase==='extended'?3:2, h=stories*3.4;
    f.box(0,y+h/2,0,45.5,h,21.6);
    f.box(0,y+h+.14,0,46,.35,22,pale);
    for(const s of [-1,1]){
      f.box(0,y+h+.65,s*10.7,46,.7,.38,pale);
      f.box(s*22.6,y+h+.65,0,.38,.7,22,pale);
      for(let level=0;level<stories;level++) for(let i=0;i<12;i++){
        const u=-20.9+i*3.8,hy=y+.9+level*3.4;
        f.box(u,hy+.75,s*10.83,1.1,1.5,.07,dark);
        f.arch(u,hy+1.5,s*10.92,.45,.55,.15,.12);
        f.box(u,hy-.08,s*10.97,1.4,.14,.32,pale);
      }
    }
    f.box(0,y+2,10.96,2.05,3.4,.15,green);
    f.arch(0,y+3.5,11.03,.9,1.1,.25,.2,true);
    if(phase==='extended'){
      for(const s of [-1,1]) f.box(s*15,y+h+.7,-3,5,1.1,4,stone);
    }
  }
  const meshes=[...parts].map(([m,g])=>new T.Mesh(mergeGeometries(g),m));
  scene.add(...meshes);
  const bounds=new T.Box3().setFromObject(scene);
  scene.userData.baseY=bounds.min.y;
  for(const mesh of meshes)mesh.geometry.translate(0,-bounds.min.y,0);
  return scene;
}
