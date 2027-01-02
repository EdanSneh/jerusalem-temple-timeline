import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3, PerspectiveCamera, Box3 } from 'three';
import { createCityscape } from '../src/models/cityscape.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { eyeHeight, createWalker } from '../src/core/camera/walker.js';
import { cityHeight,inside } from '../src/models/site-plan.js';
import { tenWestOldCityStreets } from '../src/data/ten-west-old-city-streets.js';
import { documentedStreetRoutes,documentedStreetPaving,eightStreetView,photographedStreetSection,eightStreetPortal,eightStreetPortalHosts } from '../src/models/eight-old-city-streets.js';
import { routeSamples } from '../src/models/jaffa-market.js';
import { footprints } from '../src/data/jerusalem-2026.js';
import index from '../src/models/catalog/index.json' with {type:'json'};
const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new Scene(),loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(scene,{models:index.models,load});
(await map.prepare(2026,()=>false,false))();
const clearings=map.sites.filter(site=>site.at(2026)&&site.span<100&&(!(site.subsurfaceFrom<=2026)||site.retainClearing)&&!(site.mappedFrom<=2026));
const detail=createDetailLevels(),steps=createCityscape(createModelBuilder(),detail,clearings);
let result;do{result=steps.next()}while(!result.done);
const {group,setModern}=result.value;
scene.add(group);group.visible=true;setModern(true);
const camera=new PerspectiveCamera(64,1,.3,5000),down=new Vector3(0,-1,0);
const art=group.getObjectByName('Ten documented western Old City streets');
assert.equal(art.children.length,10);
assert.equal(new Set(tenWestOldCityStreets.map(s=>s.id)).size,10);
assert.equal(documentedStreetPaving().length,documentedStreetRoutes.filter(r=>r.surface!=="existing").length);
scene.updateMatrixWorld(true);
const pavements=[],asphalt=[];group.traverseVisible(o=>{if(o.name==='eight-street-setts')pavements.push(o);if(o.name==='asphalt')asphalt.push(o);});
assert.ok(pavements.length>1,'Long paving tiled for culling');
const floorAt=(x,z,existing=false)=>new Raycaster(new Vector3(x,300,z),down).intersectObjects(existing?asphalt:pavements)[0]?.point.y;
let distance=0;
for(const s of tenWestOldCityStreets){
 const routes=documentedStreetRoutes.filter(r=>r.streetId===s.id);
 let metres=0,paved=0,holes=0;
 for(const r of routes){
  const samples=routeSamples(r,1.1).slice(1,-1);
  for(let i=1;i<r.points.length;i++)metres+=Math.hypot(r.points[i][0]-r.points[i-1][0],r.points[i][1]-r.points[i-1][1]);
  for(const [x,z] of samples){const floor=floorAt(x,z,s.surface==='existing');if(floor!==undefined&&floor>=cityHeight(x,z)-.45)paved++;else holes++;}
 }
 console.log(s.name,metres.toFixed(1)+'m',paved+' ground-conforming samples',holes+' holes');
 assert.ok(paved>14&&holes/Math.max(1,paved+holes)<(s.surface==='existing'?.22:.12),s.id+' continuous paving');
 distance+=metres;
 const view=eightStreetView(s.id);
 assert.equal(view.title,s.name);
 camera.position.set(...view.position);camera.lookAt(...view.focus);
 for(let i=0;i<160;i++){const d=detail.update(camera);if(!d.changed&&!d.pending)break;}
 scene.updateMatrixWorld(true);
 // A short real human-physics walk near each review-camera location. Test
 // both directions because street grade and the route can have a bend.
 const x=view.position[0],z=view.position[2],floor=floorAt(x,z,s.surface==='existing');
 assert.ok(Number.isFinite(floor),s.id+' review camera on route');
 const dir=new Vector3(view.focus[0]-x,0,view.focus[2]-z).normalize();
 const walker=createWalker(scene);
 let best=0;
 for(const sign of [-1,1]){
   let eye=walker.place(new Vector3(x,floor+eyeHeight+.08,z));
   const start=eye.clone();const yaw=Math.atan2(-dir.x*sign,-dir.z*sign);
   // Actual WASD input and character capsule; prevent inadvertent roof spawn.
   const startGround=eye.y-floor;
   if(startGround>2.65){console.log('START ABOVE GROUND',s.id,startGround,eye.toArray(),floor);continue;}
   for(let i=0;i<90;i++)eye=walker.step(new Set(['KeyW']),yaw,1/60);
   best=Math.max(best,Math.hypot(eye.x-start.x,eye.z-start.z));
 }
 walker.free();
 console.log(s.id,'walking',best.toFixed(2)+'m');
 assert.ok(best>2.2,s.id+' actual walking route obstructed');
 const details=[],photoMeshes=[];art.children.find(g=>g.userData.street===s.id).traverseVisible(o=>{
   if(o.userData.artifacts)details.push(...o.userData.artifacts);
   if(o.name==='Photo-informed street artifacts'&&o.children.length)photoMeshes.push(o);
 });
 console.log('Visible source artifacts',s.id,details);
 if(['greek-catholic','st-mark'].includes(s.id))assert.ok(photoMeshes.length,s.id+' original source-photo detail');
 else assert.ok(details.length,s.id+' distinct western photo artifact not attached');

}
const observed=art.children.map(g=>({name:g.name,roofs:0,steps:0,arches:0}));
for(let i=0;i<art.children.length;i++)art.children[i].traverse(o=>{
 if(o.name.includes('continuous vaulted limestone roof'))observed[i].roofs++;
 if(o.name.includes('stair treads'))observed[i].steps++;
 if(o.name==='Attached masonry arch and springing piers')observed[i].arches++;
});
console.log(observed);
assert.ok(observed.find(s=>s.name.includes('Casa Nova')).steps>0);
assert.ok(observed.find(s=>s.name.includes('Maronite')).steps>0);
assert.ok(observed.find(s=>s.name.includes('Saint James')).arches>0);
assert.ok(observed.find(s=>s.name.includes('Or HaHayim')).roofs>0);
assert.ok(observed.find(s=>s.name.includes('Misgav Ladach')).roofs>0);
assert.equal(observed.find(s=>s.name.includes('Batei Mahase')).roofs,0);
assert.ok(tenWestOldCityStreets.every(street=>photographedStreetSection(street.id)));
for(const id of [1550439740,290725362]){
  assert.ok(eightStreetPortalHosts.has(id),'mapped western host');
  const row=footprints.find(r=>r[0]===id),pts=[];
  for(let i=0;i<row[3].length;i+=2)pts.push([row[3][i],row[3][i+1]]);
  const portals=pts.map((a,i)=>eightStreetPortal(id,a,pts[(i+1)%pts.length],()=>0)).filter(Boolean);
  console.log('Mapped host',id,'open wall faces',portals.length,portals.map(p=>p.right-p.left));
  assert.ok(portals.length>=2,'both route-wall crossings open');
  const route=documentedStreetRoutes.find(r=>r.osm===(id===1550439740?1005635992:26492742));
  const points=routeSamples(route,.5),insideIndices=points.map((p,i)=>inside(...p,pts)?i:-1).filter(i=>i>=0);
  assert.ok(insideIndices.length>3,'mapped route crosses host');
  const path=points.slice(Math.max(0,insideIndices[0]-5),Math.min(points.length,insideIndices.at(-1)+7));
  const [x,z]=path[0],ground=floorAt(x,z);
  camera.position.set(x,ground+eyeHeight,z);camera.lookAt(path[1][0],ground+eyeHeight,path[1][1]);
  for(let i=0;i<150;i++){const d=detail.update(camera);if(!d.changed&&!d.pending)break;}
  scene.updateMatrixWorld(true);
  const walker=createWalker(scene);let eye=walker.place(new Vector3(x,ground+eyeHeight+.12,z));
  assert.ok(eye.y-ground<eyeHeight+.9,'start beneath portal roof');
  for(const [tx,tz] of path.slice(1)){
    for(let i=0;i<200;i++){
      const gap=Math.hypot(tx-eye.x,tz-eye.z);if(gap<.20)break;
      const yaw=Math.atan2(eye.x-tx,eye.z-tz);
      eye=walker.step(new Set(['KeyW']),yaw,Math.min(1/60,gap/9));
    }
    if(Math.hypot(tx-eye.x,tz-eye.z)>=.45){console.log('PASSAGE BLOCKED',id,[tx,tz],eye.toArray());throw Error('Mapped portal route physically blocked');}
  }
  const last=path.at(-1);assert.ok(Math.hypot(last[0]-eye.x,last[1]-eye.z)<.45);
  console.log('Physical walker crossed mapped overhead host',id, path.length,'samples');
  walker.free();
}
setModern(false);assert.ok(!art.parent.visible,'Modern street artifact layer absent in earlier eras');
console.log(distance.toFixed(1)+' m exactly named contemporary western corridor treatments');
