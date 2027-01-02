import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Scene, Vector3, Raycaster } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelPath } from '../src/models/catalog/path.js';
import index from '../src/models/catalog/index.json' with { type:'json' };
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { createWalker, eyeHeight } from '../src/core/camera/walker.js';
import { modernTerrainHeight } from '../src/core/background.js';
import { inside, pointsFrom } from '../src/models/site-plan.js';
import { roadSurfaces } from '../src/data/modern-road-surfaces.js';
import { routeLength } from '../src/data/roman-streets.js';
import { jaffaRoad, jaffaTrackNorth, jaffaTrackSouth, tramGauge, pedestrianWidth } from '../src/data/jaffa-road.js';

const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(new Scene(),{models:index.models,load});
(await map.prepare(2010,()=>false,false))();
assert.equal(map.root.getObjectByName('jaffa-road'),undefined,'Do not show modern Red Line before 2011');
(await map.prepare(2011,()=>false,false))();map.root.updateMatrixWorld(true);
const model=map.root.getObjectByName('jaffa-road'),bounds=new Box3().setFromObject(model),size=bounds.getSize(new Vector3());
assert.equal(model.userData.metricRoute,true);
assert.equal(model.userData.pads.length,0);
assert.ok(model.userData.routeLength>1910&&model.userData.routeLength<1930);
assert.equal(model.userData.routeLength,routeLength(jaffaRoad));
assert.ok(size.x>1635&&size.z>930&&bounds.min.x>-2700);
const meshes=[];
model.traverse(m=>{if(m.isMesh)meshes.push(m)});
assert.ok(meshes.every(m=>!m.material.name.toLowerCase().includes('column')));
const floor=meshes.filter(m=>['Jaffa promenade paving','Jaffa promenade side paving','Western Jaffa carriageway'].includes(m.material.name));
const steel=meshes.filter(m=>m.material.name==='Light rail steel');
const bedding=meshes.filter(m=>['Jaffa promenade paving','Jaffa promenade side paving','Western Jaffa carriageway','Embedded and separated light rail bed'].includes(m.material.name));
function surface(ms,x,z){return new Raycaster(new Vector3(x,500,z),new Vector3(0,-1,0)).intersectObjects(ms)[0]?.point.y;}
function sample(a,b,t,offset=0){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return[a[0]+dx*t-dz/l*offset,a[1]+dz*t+dx/l*offset];}
for(let i=1;i<jaffaRoad.length;i++){
 const a=jaffaRoad[i-1],b=jaffaRoad[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;
 for(let j=.5;j<l;j+=3){
  const p=sample(a,b,j/l),h=surface(floor,...p);
  assert.ok(Number.isFinite(h)&&h>=modernTerrainHeight(...p)-.02&&h<modernTerrainHeight(...p)+.35,'Jaffa road floor contact: '+p);
 }
}
const a=[-1082,-171.9],b=[-1099.1,-185.6];
for(const side of [-1,1]){
 const p=sample(a,b,.5,side*(pedestrianWidth/2-.3));
 assert.ok(Number.isFinite(surface(floor,...p)),'Jaffa pedestrian corridor width');
 const outside=sample(a,b,.5,side*(pedestrianWidth/2+.4));
 assert.equal(surface(floor,...outside),undefined);
}
for(const track of [jaffaTrackNorth,jaffaTrackSouth]){
 for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<5)continue;
  for(const side of [-1,1]){
   const rail=sample(a,b,.5,side*tramGauge/2);
   const h=surface(steel,...rail);
   assert.ok(Number.isFinite(h)&&h>modernTerrainHeight(...rail),'Mapped rail gauge absent near '+rail);
   const support=surface(bedding,...rail);
   assert.ok(Number.isFinite(support),'Rail lacks street or separate bed near '+rail);
  }
 }
}
// No duplicate paving of the already mapped Jaffa Gate approach/road network.
const existing=roadSurfaces.filter(([k])=>k!=='paint').map(([kind,[outline,...holes]])=>[kind,pointsFrom(outline),holes.map(pointsFrom)]);
for(let i=1;i<jaffaRoad.length;i++){
 const a=jaffaRoad[i-1],b=jaffaRoad[i];if(b[0]<-1260)break;
 for(const offset of [-6.5,0,6.5]){
  const p=sample(a,b,.5,offset);
  assert.ok(!existing.some(([,outer,holes])=>inside(...p,outer)&&!holes.some(h=>inside(...p,h))),'Duplicated existing mapped street surface: '+p);
 }
}
const scene=new Scene();scene.add(model.clone());const walker=createWalker(scene);
const start=sample(a,b,.1,1.6),height=surface(floor,...start);
walker.place(new Vector3(start[0],height+eyeHeight+.025,start[1]));
const heading=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));
let p;
for(let i=0;i<90;i++)p=walker.step(new Set(['KeyW']),heading,1/60);
assert.ok(Math.hypot(p.x-start[0],p.z-start[1])>11,'Walker blocked on Jaffa boulevard');
assert.ok(Math.abs(p.y-surface(floor,p.x,p.z)-eyeHeight)<.2,'Walker fell through grade-following road');
walker.free();
console.log('Jaffa Road: 1.92 km mapped route, 14 m promenade, double tracks at 1435 mm gauge, connected grade, no Roman columns and no duplicate road surfaces');
