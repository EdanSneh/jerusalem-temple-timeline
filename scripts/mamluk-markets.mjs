import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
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

export function marketScene(id, phase, { coarse = false } = {}) {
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
        if(coarse){
          // Render the actual outer vault shell, visible end rings and six
          // interior faces from an aerial view, without individual wedge
          // thickness or hidden intermediate surfaces.
          const count=6,positions=[];
          const point=(i,r,vv)=>{const t=i*Math.PI/count;return [u+Math.cos(t)*(half+r),y+Math.sin(t)*(rise+r),v+vv];};
          const tri=(a,b,c)=>positions.push(...a,...b,...c);
          const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
          for(let i=0;i<count;i++){
            const j=i+1,halfD=depth/2;
            quad(point(i,thickness,-halfD),point(j,thickness,-halfD),point(j,thickness,halfD),point(i,thickness,halfD));
            quad(point(i,0,halfD),point(j,0,halfD),point(j,0,-halfD),point(i,0,-halfD));
            quad(point(i,0,-halfD),point(j,0,-halfD),point(j,thickness,-halfD),point(i,thickness,-halfD));
            quad(point(i,thickness,halfD),point(j,thickness,halfD),point(j,0,halfD),point(i,0,halfD));
          }
          const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));g.computeVertexNormals();
          g.rotateY(a).translate(x,0,z);add(g,stone);return;
        }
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
      if(!coarse){
        f.box(s*(half+depth/2),y+1.55,v-pitch/2,depth,3.1,.22);
        f.box(s*half,y+1.55,v-pitch/2,.35,3.1,.32,pale);
      }
      f.box(s*(half+depth/2),y+3.12,v,depth,.24,pitch);
      if(!coarse)f.box(s*(half+.09),y+.40,v, .18,.8,pitch-.45,timber);
    }
    if(roof){
      f.arch(0,y+2.75,v,1.95,half,.3,pitch-.52);
      if(!coarse)f.arch(0,y+2.75,v-pitch/2,1.95,half,.35,.46);
      // Continuous side roofing, with a narrow natural light opening at every bay.
      if(!coarse)for(const s of [-1,1]) f.box(s*(half+.15),y+2.95,v,.3,.45,pitch);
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
    if(phase==='extended'&&!coarse){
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
    for(let i=0;i<8;i++){
      // The southern half-bay ends just inside the mapped Chain Street
      // frontage. The previous full bay blocked the pedestrian street.
      const v=i===0?25.95:entrance-i*3.15,pitch=i===0?1.05:3.15;
      marketBay(f,height(0,v),v,pitch,1.55,3.1,true);
    }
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
    // Modern mapped market parcel, connected Aftimos footways, and shop
    // footprints. Coordinates use the existing viewer's metre projection.
    // Retain the actual lane network and open space rather than scattering
    // individual square shop and pavement slabs across the terrain.
    const local = ([x,z]) => [x-anchor.x,z-anchor.z];
    const parcel=[
      [-592.2,2.1],[-525.5,1.4],[-522.1,63.4],[-521.9,105],
      [-584.6,108.3],[-579.5,81.6],[-582,63.5],[-591,65.2],
    ].map(local);
    const blocks=[
      [[-571.7,16.2],[-562.5,16],[-557.3,5.5],[-579,5.6]],
      [[-590.1,5.8],[-589.5,58.9],[-586.7,58.9],[-575.9,38.7],[-576.3,18.6],[-582.8,5.8]],
      [[-577.7,59.5],[-575.4,60.7],[-558,60.5],[-558,56.2],[-564.9,46],[-570.8,45.9]],
      [[-552.1,64],[-552,72.9],[-574.2,73.4],[-576.9,72.9],[-578.5,71.3],[-578.6,70],[-578.6,67.3],[-577.3,65.7],[-575.4,64.5]],
      [[-555.8,28.1],[-530.6,27.7],[-530.6,29.2],[-527.2,29.2],[-527.2,33.4],[-529,33.6],[-528.2,59.5],[-531.6,61.2],[-537.2,61.6],[-542.2,60.6],[-544.1,58.5],[-557.3,38.7],[-555.5,38.5]],
      [[-547.9,4.2],[-531.2,4],[-530.9,20.8],[-556.2,21.1],[-556,18.1]],
      [[-546.5,66],[-531.7,65.7],[-531.7,68.5],[-526.5,68.3],[-526.4,72.7],[-531.7,72.8],[-531.6,78.8],[-543.2,79],[-543.3,73.1],[-546.4,73.2]],
      [[-577.9,78.1],[-578.3,83.6],[-559.3,83.4],[-559.5,76.4],[-574.9,76.3],[-576.5,77.1]],
      [[-576.7,85.1],[-558.4,84.2],[-557.6,104.9],[-576.1,106.2]],
      [[-556.2,84.3],[-549.2,83.8],[-548.3,95.1],[-555.3,95.7]],
      [[-554.9,97.1],[-548.2,96.5],[-547.8,102.6],[-554.5,103.1]],
      [[-579.5,88.4],[-577.1,88.2],[-577.3,106.4],[-583,106.6]],
      [[-548.2,83.3],[-543.4,83.1],[-543.2,89.6],[-548,89.8]],
      [[-534.5,86.9],[-529.1,86.9],[-528.2,102.4],[-533.7,102.7]],
      [[-527.7,87.4],[-523.2,87.1],[-522.5,102.4],[-527.1,102.6]],
      [[-541.2,89],[-535.8,88.8],[-535.3,98.6],[-540.7,99.3]],
      [[-546.6,99.5],[-542,98.9],[-541.6,102.2],[-546.2,102.7]],
    ].map(poly=>poly.map(local));
    const lanes=[
      [[-561.9,25.2],[-560.7,22.8],[-557.7,16.5],[-550.7,2.2]],
      [[-582,63.5],[-579.6,74.2],[-577.9,75.7],[-579.5,81.6],[-584.6,108.3]],
      [[-562.9,34.1],[-560.5,38.7],[-548.4,57.4],[-547.1,63],[-523.2,62.9]],
      [[-560.7,22.8],[-557.5,22.8],[-525.7,22.9]],
      [[-549.4,77.9],[-548.9,73.3],[-547.1,63]],
      [[-577.9,75.7],[-558.8,75.3],[-552.4,75.7],[-549.4,77.9],[-546.4,80.8],[-536.2,82.9],[-522.5,82.7]],
      [[-582,63.5],[-547.1,63]],
      [[-566,25.6],[-573.2,16.8],[-583.4,3.4]],
      [[-591.8,64.4],[-582,63.5],[-568,38.6],[-565.5,33.9]],
      [[-526.1,2.2],[-550.7,2.2],[-583.4,3.4],[-593,3.4]],
      // The public street boundaries are also shop-facing, not blank backs.
      [[-526.1,2.2],[-525.7,22.9],[-523.2,62.9],[-522.5,82.7],[-521.9,105]],
      [[-597.5,108],[-584.6,108.3],[-578.6,108],[-555.5,107.7],[-546.7,107.2],[-521.9,105]],
    ].map(poly=>poly.map(local));
    const ground=(x,z)=>height(x,z)+.1;
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const metricPatch=(polygon,level,material,subdivision=0,upward=true)=>{
      const triangles=T.ShapeUtils.triangulateShape(polygon.map(p=>new T.Vector2(...p)),[]);
      const positions=[],uv=[];
      function triangle(a,b,c,depth){
        if(depth){
          const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
          triangle(a,ab,ca,depth-1);triangle(ab,b,bc,depth-1);
          triangle(ca,bc,c,depth-1);triangle(ab,bc,ca,depth-1);
          return;
        }
        const ny=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
        const order=(upward?ny<0:ny>0)?[a,c,b]:[a,b,c];
        for(const p of order){positions.push(p[0],level(...p),p[1]);uv.push(p[0]/4,p[1]/4);}
      }
      for(const [a,b,c] of triangles)triangle(polygon[a],polygon[b],polygon[c],subdivision);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
      add(geo,material);
    };
    // One continuous terrain-conforming stone surface under all buildings
    // and lanes. Shared triangle subdivision prevents sliver gaps at joins.
    metricPatch(parcel,ground,paving,coarse?4:5);
    const [fx,fz]=local([-563.7,29.5]),fy=ground(fx,fz)+.06;
    cylinder(fx,fy+.35,fz,2.6,.65);
    cylinder(fx,fy+1.05,fz,.52,1.5);
    cylinder(fx,fy+1.7,fz,1.25,.25);
    function distanceToLane(p){
      let best=Infinity;
      for(const line of lanes)for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1];
        const t=T.MathUtils.clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz),0,1);
        best=Math.min(best,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz));
      }
      return best;
    }
    // Thickness is real geometry: extrude horizontal edges toward the
    // building interior, rather than painting portals onto a double-sided sheet.
    function extrudeProfile(profile, origin, angle, depth, mat=stone, inset=0) {
      const sh=new T.Shape();
      profile.forEach(([u,y],i)=>i===0?sh.moveTo(u,y):sh.lineTo(u,y));
      sh.closePath();
      // Distant wall surfaces only need the actual outward face, not
      // hidden internal reveals. Keep the cornice extrusion for roof seams.
      if(coarse&&mat===stone){
        const g=new T.ShapeGeometry(sh);
        const idx=g.index;
        for(let i=0;i<idx.count;i+=3){const b=idx.getX(i+1);idx.setX(i+1,idx.getX(i+2));idx.setX(i+2,b);}
        g.computeVertexNormals();
        g.translate(0,0,inset).rotateY(angle).translate(origin[0],0,origin[1]);
        add(g,mat);return;
      }
      const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false});
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/2);
      g.translate(0,0,inset).rotateY(angle).translate(origin[0],0,origin[1]);
      add(g,mat);
    }
    function wall(a,b,bottom,top,mat=stone,depth=.42,inset=0) {
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      if(l<.01)return;
      extrudeProfile([[0,bottom(...a)],[l,bottom(...b)],[l,top(...b)],[0,top(...a)]],
        a,Math.atan2(-dz,dx),depth,mat,inset);
    }
    function insideBlock(p,poly) {
      let hit=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const a=poly[i],b=poly[j];
        if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
      }
      return hit;
    }
    for(const [blockIndex,footprint] of blocks.entries()){
      // Normalize edge winding so the +depth direction always points
      // into the mapped building, never out onto the mapped alleys.
      const area=footprint.reduce((sum,a,i)=>{const b=footprint[(i+1)%footprint.length];return sum+a[0]*b[1]-b[0]*a[1];},0);
      const poly=area>0?footprint:[...footprint].reverse();
      const roof=Math.max(...poly.map(p=>ground(...p)))+5.5;
      const under=(x,z)=>ground(x,z)-.3, top=()=>roof;
      metricPatch(poly,top,pale,0);
      // Give the roof a real underside and a raised masonry cornice.
      metricPatch(poly,()=>roof-.24,stone,0,false);
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
        const angle=Math.atan2(-dz,dx);
        const street=distanceToLane(mid(a,b))<5&&l>3;
        wall(a,b,()=>roof-.18,()=>roof+.13,pale,.55,-.07);
        if(!street){wall(a,b,under,()=>roof-.13);continue;}
        // Full-height back and end walls remain where the polygon has no
        // street-facing shop frontage. Each facade is divided into broad
        // masonry bays with real arched openings and thick stone reveals.
        const n=Math.max(1,Math.round(l/3.45));
        const along=t=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)];
        for(let j=0;j<n;j++){
          const left=along(j/n),right=along((j+1)/n),m=mid(left,right);
          const f=frame(m[0],m[1],angle),bay=l/n;
          const half=Math.min(1.13,bay*.32),ring=.2,outer=half+ring,base=ground(...m);
          const spring=base+1.94,rise=.61;
          const center=(j+.5)/n;
          if(coarse){
            // A deliberately simple architectural facade. Preserve the real
            // bay opening, wall plane and roof edge rather than decimating
            // separate voussoirs, tiny battens and shelving into spiky faces.
            const profile=[[-bay/2,under(...left)],[-half,under(...m)],[-half,spring]];
            for(let v=1;v<=6;v++){const t=Math.PI*(1-v/6);profile.push([Math.cos(t)*half,spring+Math.sin(t)*rise]);}
            profile.push([half,under(...m)],[bay/2,under(...right)],[bay/2,roof-.13],[-bay/2,roof-.13]);
            extrudeProfile(profile,m,angle,.42,stone);
            // Dark, simple inset faces communicate the recessed shop bays
            // from above; no geometry is added to the alley itself.
            const inwards=[-dz/l,dx/l];
            const recess=.52;
            if([-1,0,1].every(side=>insideBlock([m[0]+inwards[0]*recess+side*dx/l*half*.85,m[1]+inwards[1]*recess+side*dz/l*half*.85],poly))){
              f.box(0,base+1.27,recess,half*1.9,2.48,.06,(blockIndex+j)%2?timber:green);
            }
            continue;
          }
          // The two side piers extend all the way through the wall. A
          // separate voussoir ring and matching vaulted spandrel leave an
          // actual keyhole-free opening across the full masonry thickness.
          wall(left,along(center-half/l),under,()=>spring,stone);
          wall(along(center+half/l),right,under,()=>spring,stone);
          const profile=[[-bay/2,spring],[-outer,spring]];
          for(let v=0;v<=14;v++){const t=Math.PI*(1-v/14);profile.push([Math.cos(t)*outer,spring+Math.sin(t)*(rise+ring)]);}
          profile.push([bay/2,spring],[bay/2,roof-.13],[-bay/2,roof-.13]);
          extrudeProfile(profile,m,angle,.42,stone);
          f.arch(0,spring,.16,rise,half,ring,.55,(blockIndex+i+j)%3===0);
          for(const side of [-1,1]) {
            // Real dressed-stone jamb blocks and a proud springing course.
            for(let course=0;course<4;course++)f.box(side*(half+.115),base+.25+course*.47,-.015,.23,.45,.56,pale);
            f.box(side*(half+.13),spring-.035,-.045,.3,.14,.61,pale);
          }
          // Measure a safe depth inside the actual footprint before
          // creating recessed shop bays. Nothing protrudes into an alley.
          const inwards=[-dz/l,dx/l];
          let recess=.56;
          for(let d=.8;d<=2.5;d+=.15){
            if(![-1,0,1].every(side=>insideBlock([m[0]+inwards[0]*d+side*dx/l*half*.85,m[1]+inwards[1]*d+side*dz/l*half*.85],poly)))break;
            recess=d;
          }
          if(recess>.65){
            // Thick threshold, side reveals and interior back wall: not a
            // transparent plane or dark door texture laid over masonry.
            f.box(0,base+.025,recess/2,2*half,.11,recess,pale);
            for(const side of [-1,1])f.box(side*(half+.07),base+1.28,recess/2,.14,2.5,recess,stone);
            f.box(0,base+1.25,recess+.12,half*2,2.5,.24,stone);
            const shutter=(blockIndex+j)%2?timber:green;
            // The two solid door leaves sit at the back of the reveal.
            // Individual raised rails, battens and metal handles catch
            // actual light at human scale. Some bays remain visually open.
            if((blockIndex+i+j)%4!==1){
              for(const side of [-1,1]){
                const u=side*half*.48;
                f.box(u,base+1.02,recess-.1,half*.94,1.98,.10,shutter);
                for(let k=0;k<4;k++)f.box(u-half*.35+k*half*.23,base+1.02,recess-.168,.045,1.91,.035,shutter);
                for(const h of [.32,1.6])f.box(u,base+h,recess-.18,half*.9,.10,.045,shutter);
                f.box(side*.13,base+1.06,recess-.205,.065,.17,.095,bronze);
              }
            }else{
              // Open bays still have a substantial stone recess; two
              // shallow timber shelves model a simple market display.
              f.box(0,base+.85,recess-.22,half*1.8,.10,.38,timber);
              f.box(0,base+.32,recess-.22,half*1.8,.10,.38,timber);
            }
            // A small, projecting iron lintel detail where the shop
            // frontage uses a documented ornamental metal beam.
            if((blockIndex+i+j)%5===0){
              f.box(0,base+2.73,-.055,half*2,.085,.11,bronze);
              f.box(0,base+2.68,-.105,.17,.17,.09,bronze);
            }
          }
        }
      }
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
  const meshes=[...parts].map(([m,g])=>{
    let geometry=mergeGeometries(g);
    if(coarse)geometry.deleteAttribute('uv');
    if(id==="muristan-bazaar"||coarse)geometry=mergeVertices(geometry);
    // Unlike the generic simplifier, mergeVertices includes the existing
    // correctly-authored normals in its key, so wall/roof edges stay crisp.
    const material=coarse?new T.MeshStandardMaterial({name:m.name,color:m.color,roughness:m.roughness}):m;
    return new T.Mesh(geometry,material);
  });
  scene.add(...meshes);
  const bounds=new T.Box3().setFromObject(scene);
  scene.userData.baseY=bounds.min.y;
  for(const mesh of meshes)mesh.geometry.translate(0,-bounds.min.y,0);
  return scene;
}
