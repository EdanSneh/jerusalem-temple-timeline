import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3, PerspectiveCamera } from 'three';
import { createCityscape } from '../src/models/cityscape.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { createPrayerCourts } from '../src/models/western-wall.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { eyeHeight, createWalker } from '../src/core/camera/walker.js';
import { cityHeight } from '../src/models/site-plan.js';
import { datedWalks,findWalkSupports,createWalkAnimation,walkTrack } from '../src/transitions/walks.js';
import { events } from '../src/timeline.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import index from '../src/models/catalog/index.json' with {type:'json'};

const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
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
const courts=await createPrayerCourts({loadAsync:async url=>loader.parseAsync(Uint8Array.from(await readFile(new URL(url))).buffer,'')},true);
scene.add(courts);

const camera=new PerspectiveCamera(),controls=new OrbitControls(camera);
controls.minDistance=24;
function update(x,y,z) {
 camera.position.set(x,y,z);
 for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}
 scene.updateMatrixWorld(true);
}
assert.equal(datedWalks.length,3);assert.ok(datedWalks.every(w=>w.year===2026));
for(const v of ['misgav','eliaCircle','rock2026','cemetery','ascension','scopus2026']){
 assert.ok(!events.modern.views.includes(v)&&events.streets.views.includes(v),v+' quick-view only');
}
for(const v of ['sanctuary2026','wall2026','chainMarket','galiciaStairs'])assert.ok(events.modern.views.includes(v),v);
for(const walk of datedWalks){
 update(walk.points[0][0],25,walk.points[0][1]);
 const supports=findWalkSupports(scene,walk);
 assert.ok(supports.length>0,walk.id+' has no supports');
 let errors=0;const animation=createWalkAnimation(walk,{camera,controls,supports,applyLens:f=>{camera.fov=f},onError:()=>errors++});
 assert.ok(animation.duration>5);
 let last,maxRise=0;
 for(let t=0;t<animation.duration;t+=.08){
  const p=animation.sample(t);
  if(!Number.isFinite(p.y))console.log('missing support',walk.id,p.x,p.z);
  assert.ok(Number.isFinite(p.y),walk.id+' unsupported '+p.x+','+p.z);
  animation.animate(t);
  assert.ok(Math.abs(camera.position.y-p.y-1.7)<.21,'camera lost eye level');
  if(last){assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<.51,'jumped across a corner');maxRise=Math.max(maxRise,Math.abs(p.y-last.y));}
  last=p;
 }
 animation.animate(animation.duration);
 const [x,z]=walk.points.at(-1);
 assert.ok(Math.hypot(camera.position.x-x,camera.position.z-z)<.01);
 assert.equal(errors,0);
 if(walk.id==='galicia-rooftop-walk'){
  const roof=group.getObjectByName('Galicia public rooftops');
  assert.ok(Math.abs(camera.position.y-roof.userData.roofY-1.7)<.3);
  const dir=camera.getWorldDirection(new Vector3());assert.ok(dir.x>.8&&dir.z<0,'final rooftop view should face Temple Mount');
 }
 animation.reset();assert.equal(controls.minDistance,24);assert.equal(camera.near,.1);
 console.log(walk.id,'max floor change per .08s',maxRise);
 assert.ok(maxRise<.9,'camera route jumps across a level change: '+maxRise);
 console.log(walk.id,'duration',Math.round(animation.duration),'s, grounded camera and reset passed');
}
