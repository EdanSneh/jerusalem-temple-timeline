import assert from 'node:assert/strict';
import { Box3,Raycaster,Scene,Vector3,PerspectiveCamera } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createCityscape } from '../src/models/cityscape.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createWalker,eyeHeight } from '../src/core/camera/walker.js';
import { cityHeight,inside } from '../src/models/site-plan.js';
import { redeemer as site,redeemerViews,redeemerLookoutY,redeemerOutline } from '../src/data/redeemer.js';
import { events } from '../src/timeline.js';
import index from '../src/models/catalog/index.json' with {type:'json'};

const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const scene=new Scene(),map=await createMapLandmarks(scene,{models:index.models,load});
async function year(y){(await map.prepare(y,()=>false,false))();scene.updateMatrixWorld(true);}
await year(1897);assert.ok(!map.root.getObjectByName('redeemer'));
await year(1898);assert.ok(map.root.getObjectByName('redeemer'));
await year(2026);
const church=map.root.getObjectByName('redeemer');assert.ok(church.userData.metricBuilding);
const bounds=new Box3().setFromObject(church);
assert.ok(bounds.min.x<-525&&bounds.max.x>-485&&bounds.max.y>site.churchFloor+48);
assert.equal(redeemerLookoutY-site.churchFloor,40);
for(const name of ['redeemerEntrance','redeemerTower'])assert.ok(events.modern.views.includes(name));
const detail=createDetailLevels(),steps=createCityscape(createModelBuilder(),detail,map.sites.filter(s=>s.at(2026)&&s.span<100&&!(s.mappedFrom<=2026)&&!s.referenceLocations));
let result;do{result=steps.next()}while(!result.done);
scene.add(result.value.group);result.value.group.visible=true;result.value.setModern(true);
const camera=new PerspectiveCamera();
function update(p){camera.position.copy(p);for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}scene.updateMatrixWorld(true);}
const walker=createWalker(scene);
function walk(eye,points,label){
 for(const [tx,tz] of points){
  update(eye);walker.rebuild();
  let arrived=false;
  for(let i=0;i<Math.ceil(Math.hypot(tx-eye.x,tz-eye.z)*60/9)+180;i++){
   const d=Math.hypot(tx-eye.x,tz-eye.z);if(d<.20){arrived=true;break;}
   eye=walker.step(new Set(['KeyW']),Math.atan2(eye.x-tx,eye.z-tz),Math.min(1/60,d/9));
  }
  assert.ok(arrived,label+' blocked near '+[tx,tz]+' eye '+eye.toArray());
 }
 return eye;
}
// Public Muristan Street -> real west portal -> nave -> tower entry room.
const entry=new Vector3(-527.7,cityHeight(-527.7,-22.5)+eyeHeight+.03,-22.5);
update(entry);let eye=walker.place(entry);
eye=walk(eye,[site.entrance,[-521.85,-22.5],site.anchor],'Church entry and tower base');
assert.ok(Math.abs(eye.y-site.churchFloor-eyeHeight)<.4);
console.log('Actual church entrance and tower base are reachable on foot.');
// The two fast travel points stand on actual floors, not floating sky positions.
for(const name of ['redeemerTower','redeemerEntrance','redeemerTower']){
 const p=new Vector3(...redeemerViews[name].position);update(p);walker.rebuild();eye=walker.place(p);
 assert.ok(eye.distanceTo(p)<.15,name+' does not stand on intended floor: '+eye.toArray());
}
const [x,z]=site.anchor,top=redeemerLookoutY;
eye=walk(eye,[[x+2.0,z],[x,z],[x,z-2],[x,z],[x-2,z],[x,z],[x,z+2],[x,z]],'Tower viewing floor');
assert.ok(Math.abs(eye.y-top-eyeHeight)<.20);
const ray=(origin,dir,length)=>new Raycaster(origin,dir.clone().normalize(),.01,length).intersectObject(church)[0];
for(const dir of [new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,0,1),new Vector3(0,0,-1)]){
 assert.ok(!ray(new Vector3(x,top+eyeHeight,z),dir,8),'A viewing aperture is blocked');
 assert.ok(ray(new Vector3(x,top+.65,z),dir,8),'The balcony needs a safety parapet');
}
const dome=(await load('dome-of-the-rock')).scenes.find(s=>s.name==='later-shrine');scene.add(dome);
const from=new Vector3(x,top+eyeHeight,z),target=new Vector3(-56,34,-33);
update(from);
const dir=target.clone().sub(from),meshes=[];scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
const hit=new Raycaster(from,dir.clone().normalize(),.01,dir.length()).intersectObjects(meshes)[0];
assert.ok(hit,'gold dome is expected in the actual viewpoint');
let parent=hit.object;while(parent&&parent!==dome)parent=parent.parent;assert.equal(parent,dome,'Dome of the Rock sightline is occluded by '+hit.object.name);
const back=new Vector3(...redeemerViews.redeemerEntrance.position);
update(back);walker.rebuild();eye=walker.place(back);
assert.ok(eye.distanceTo(back)<.15,'return fast travel is not grounded');
eye=walk(eye,[[-527.7,-22.5]],'Return out church door');walker.free();
console.log('40 m lookout, four open apertures, railings, Dome of Rock sightline and grounded church ↔ tower shortcut passed.');
