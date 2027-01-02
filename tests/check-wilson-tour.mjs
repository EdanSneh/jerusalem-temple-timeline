import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3, PerspectiveCamera } from 'three';
import { createCityscape } from '../src/models/cityscape.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { prayerY } from '../src/models/western-wall.js';
import { buildWesternWallTour,publicTourOrigin,tourWaypoints,tourRoomDimensions } from '../src/models/western-wall-tour.js';
import { wilsonArchDimensions } from '../src/models/wilson-prayer-hall.js';
import { createModernJerusalem } from '../src/scenes/modern-jerusalem.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { eyeHeight, createWalker } from '../src/core/camera/walker.js';
import { cityHeight } from '../src/models/site-plan.js';
import { kotelMainRoute, routeLength, rooftopApproach, galiciaStairs, galiciaRoof } from '../src/models/kotel-route.js';
import index from '../src/models/catalog/index.json' with {type:'json'};

const context=new Proxy({getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new Scene();
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(scene,{models:index.models,load});
(await map.prepare(2026,()=>false,false))();
const detail=createDetailLevels();
const steps=createCityscape(createModelBuilder(),detail,map.sites.filter(site=>site.at(2026)&&site.span<100&&(!(site.subsurfaceFrom<=2026)||site.retainClearing)&&!(site.mappedFrom<=2026)));
let result;do{result=steps.next()}while(!result.done);
const {group,setModern}=result.value;
scene.add(group);group.visible=true;setModern(true);
const modern=await createModernJerusalem(createModelBuilder(),{loadAsync:async url=>loader.parseAsync(Uint8Array.from(await readFile(new URL(url))).buffer,'')});
scene.add(modern);
const camera=new PerspectiveCamera(),walker=createWalker(scene);
function update(x,y,z) {
  camera.position.set(x,y,z);
  for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}
  scene.updateMatrixWorld(true);
}

const hall=modern.getObjectByName('Wilson’s Arch covered prayer hall');
assert.ok(hall);
const path=hall.userData.walk;
function walk(eye,points){
 for(const [tx,tz] of points){
  update(eye.x,eye.y,eye.z);walker.rebuild();
  const limit=Math.ceil(Math.hypot(tx-eye.x,tz-eye.z)*60/9)+260;
  for(let i=0;i<limit&&Math.hypot(tx-eye.x,tz-eye.z)>.22;i++){
   const d=Math.hypot(tx-eye.x,tz-eye.z);
   eye=walker.step(new Set(['KeyW']),Math.atan2(eye.x-tx,eye.z-tz),Math.min(1/60,d/9));
  }
  if(Math.hypot(tx-eye.x,tz-eye.z)>.23){
   const direction=new Vector3(tx-eye.x,0,tz-eye.z).normalize();
   const visible=[];scene.traverseVisible(o=>{if(o.isMesh)visible.push(o)});
   for(const dy of [0,-.8,-1.45])for(const hit of new Raycaster(eye.clone().add(new Vector3(0,dy,0)),direction,0,3).intersectObjects(visible).slice(0,2)){
    const names=[];for(let p=hit.object;p;p=p.parent)names.push(p.name||p.type);
    console.log('blocked',hit.point.toArray(),names.join(' / '));
   }
  }
  assert.ok(Math.hypot(tx-eye.x,tz-eye.z)<.23,'Blocked at '+tx+','+tz+' walker '+eye.toArray());
  assert.ok(Math.abs(eye.y-prayerY-eyeHeight)<.5,'Not standing on prayer floor: '+eye.toArray());
 }
 return eye;
}
const first=path[0];
update(first[0],prayerY+eyeHeight,first[1]);
let eye=walker.place(new Vector3(first[0],prayerY+eyeHeight+.03,first[1]));
eye=walk(eye,path.slice(1));eye=walk(eye,path.slice(0,-1).reverse());
assert.ok(Math.hypot(eye.x-first[0],eye.z-first[1])<.23);
walker.free();console.log('Wilson’s Arch physically walked from open plaza into covered prayer hall and returned at prayer-floor level');

assert.deepEqual(wilsonArchDimensions,{span:12.9,length:15});
assert.equal(tourRoomDimensions.greatStone.length,13.6);
assert.deepEqual(tourRoomDimensions.aqueduct,{width:.9,length:80,height:7});
const study=buildWesternWallTour(),tourScene=new Scene();tourScene.add(study);tourScene.updateMatrixWorld(true);
const touring=createWalker(tourScene);
const world=([x,y,z])=>new Vector3(x+publicTourOrigin[0],y+publicTourOrigin[1],z+publicTourOrigin[2]);
let tourist=touring.place(world(tourWaypoints[0]));
for(const pt of tourWaypoints.slice(1)){
 const target=world(pt),d=tourist.distanceTo(target);
 touring.rebuild();
 const limit=Math.ceil(d*60/9)+300;
 for(let i=0;i<limit&&Math.hypot(tourist.x-target.x,tourist.z-target.z)>.22;i++){
   const ds=Math.hypot(tourist.x-target.x,tourist.z-target.z);
   tourist=touring.step(new Set(['KeyW']),Math.atan2(tourist.x-target.x,tourist.z-target.z),Math.min(1/60,ds/9));
 }
 assert.ok(Math.hypot(tourist.x-target.x,tourist.z-target.z)<.23,'Public tour gallery path blocked '+target.toArray()+' walker '+tourist.toArray());
 assert.ok(Math.abs(tourist.y-target.y)<.45,'Visitor left the physical floor');
}
touring.free();
console.log('Public archaeological tour study: physically walked all highlights, full 80m human-scale water channel, and twin-vaulted pool gallery');

const landmark=map.sites.find(site=>site.id==='wall-tunnels');
assert.ok(landmark);
await map.preparePassage('wall-tunnels');
map.showPassage('wall-tunnels',2026,'tour');
const mountedTour=scene.getObjectByName('Western Wall public archaeological tour study');
assert.ok(mountedTour?.visible,'Tour selection does not mount the public exhibit');
const entryView=map.view(landmark,2026,'tour');
assert.equal(entryView.position[1],publicTourOrigin[1]+1.7);
assert.equal(entryView.position[2],publicTourOrigin[2]+1.5);
map.showPassage('wall-tunnels',2026,'cutaway');
assert.equal(mountedTour.visible,false,'Tour must not remain visible in cutaway');
map.showPassage('wall-tunnels',2026,'route');
assert.equal(mountedTour.visible,false,'Tour must not remain visible in route overview');
map.showPassage('wall-tunnels',2026,'tour');
assert.equal(mountedTour.visible,true);
map.showPassage(null,2026,'route');
assert.equal(mountedTour.visible,false,'Tour must be hidden when another site is selected');
console.log('Landmark public tour, existing cutaway, route overview, and deselection visibility verified');
