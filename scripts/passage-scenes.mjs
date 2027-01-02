// Metric cross-sections and length studies, separate from generic arch models.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture, surface } from './model-textures.mjs';
import { passages, routeLength } from '../src/data/passage-studies.js';

const unit = new T.BoxGeometry();
const stone = new T.MeshStandardMaterial({ color:0xc2aa89, map:texture('limestone'), roughness:.95 });
const rock = new T.MeshStandardMaterial({ color:0xb7a18a, map:texture('rock'), roughness:1 });
const water = new T.MeshStandardMaterial({ color:0x538b96, map:texture('water'), roughness:.52 });
const concrete = new T.MeshStandardMaterial({ color:0xa5a39c, map:texture('rock'), roughness:.92 });
const asphalt = new T.MeshStandardMaterial({ color:0x595956, map:texture('rock'), roughness:.92 });
const marking = new T.MeshStandardMaterial({ color:0xe5e4d8, map:texture('rock'), roughness:.9 });

export function passageScene(id, phase) {
  const spec=passages[id];
  if(!spec)return null;
  const section=phase==='section', close=section||phase==='cutaway';
  const length=close?spec.sectionLength:spec.modelLength;
  const scene=new T.Scene();
  scene.name=phase;
  scene.userData={landmark:id,interpretation:spec.summary,metricStudy:true,
    representedLength:length,passageWidth:spec.width,passageHeight:spec.height,
    routeLength:spec.length,cutaway:!section};
  let path=!close&&spec.route&&Math.abs(routeLength(spec.route)-length)<.01
    ?spec.route:[[0,0],[0,length]];
  const cx=path.reduce((n,p)=>n+p[0],0)/path.length,cz=path.reduce((n,p)=>n+p[1],0)/path.length;
  path=path.map(([x,z])=>[x-cx,z-cz]);
  const segments=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const subdivisions=Math.ceil(len/(spec.kind==='road'?5:3.5));
    for(let k=0;k<subdivisions;k++) {
      const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      segments.push([p(k/subdivisions),p((k+1)/subdivisions)]);
    }
  }
  const store=new Map(),transform=new T.Object3D();
  function box(material,x,y,z,sx,sy,sz,angle=0,roll=0) {
    transform.position.set(x,y,z);transform.rotation.set(0,angle,roll,'YXZ');transform.scale.set(sx,sy,sz);transform.updateMatrix();
    if(!store.has(material))store.set(material,[]);
    store.get(material).push(surface(unit,sx,sy,sz).clone().applyMatrix4(transform.matrix));
  }
  const road=spec.kind==='road', open=spec.kind==='trough', rough=spec.kind==='rock', wet=rough||spec.kind==='covered'||open;
  const material=road?concrete:rough?rock:stone;
  let travelled=0;
  segments.forEach(([a,b],i)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],run=Math.hypot(dx,dz);
    const nx=dz/run,nz=-dx/run,angle=Math.atan2(dx,dz);
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    const width=spec.width*(rough?(1+.07*Math.sin(i*1.8)):1);
    const height=spec.height*(rough?(1+.065*Math.cos(i*.63)):1);
    const shell=road?.4:rough?.22:.18;
    const floorY=id==='siloam-tunnel' ? -.30*travelled/spec.length : 0;
    box(road?asphalt:material,x,floorY-.07,z,width+2*shell,.14,run+.02,angle);
    if(wet&&!road)box(water,x,floorY+.025,z,width*.76,.035,run+.02,angle);
    const covered=!open&&(section||(close?i===0:i<2||i%12===0));
    if(rough) {
      // Hand-hewn corridors are not rectangular: illustrate a variable-sided
      // rock section with an irregular rounded crown, not precision survey data.
      const profile=[[-.5,0],[-.53,.34],[-.48,.70],[-.27,.96],[.02,1],
        [.31,.95],[.49,.73],[.54,.33],[.5,0]];
      for(let j=1;j<profile.length;j++){
        if(!covered&&j>=3&&j<=6)continue;
        const [ax,ay]=[profile[j-1][0]*width,profile[j-1][1]*height];
        const [bx,by]=[profile[j][0]*width,profile[j][1]*height];
        const vx=bx-ax,vy=by-ay,l=Math.hypot(vx,vy),roll=Math.atan2(vy,vx);
        // Outward offset preserves the metric clear-space dimensions.
        const off=(ax+bx)/2 - vy/l*shell/2,cy=(ay+by)/2 + vx/l*shell/2;
        box(material,x+nx*off,floorY+cy,z+nz*off,l+shell*.55,shell,run+shell*.36,angle,roll);
      }
    } else {
      for(const side of [-1,1]) {
        const off=side*(width+shell)/2;
        box(material,x+nx*off,floorY+height/2,z+nz*off,shell,height,run+shell*.36,angle);
      }
      // Keep some cover slabs for context even in an open-roof length study.
      if(covered)box(material,x,floorY+height+shell/2,z,width+2*shell,shell,run+.04,angle);
    }
    if(road) {
      box(marking,x,floorY+.012,z,.13,.02,run*.5,angle);
      for(const side of [-1,1])box(marking,x+nx*side*(width/2-.4),floorY+.014,z+nz*side*(width/2-.4),.11,.02,run+.01,angle);
    }
    travelled+=run;
  });
  for(const [material,geometries] of store) {
    const mesh=new T.Mesh(mergeGeometries(geometries),material);
    scene.add(mesh);
  }
  return scene;
}
