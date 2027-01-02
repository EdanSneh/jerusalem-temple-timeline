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
import { datedWalks,findWalkSupports,createWalkAnimation,walkTrack,galiciaDomeFocus,galiciaOverlook } from '../src/transitions/walks.js';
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
// A normal corner must turn while moving, even if its exact street centerline
// cannot safely be rounded. Only an intentional reversal may become stationary.
const ordinary=walkTrack([[0,0],[8,0],[8,8]]);
assert.ok(ordinary.pieces.every(p=>p.kind==='walk'&&Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])>0));
assert.ok(ordinary.pieces.some(p=>Math.abs(p.delta)>.02),'ordinary corner does not ease its heading');
const accepted=walkTrack([[0,0],[8,0],[8,8]],{canRound:()=>true});
assert.equal(accepted.rounded,1);
for(const piece of accepted.pieces)for(const p of [piece.a,piece.b]){
 assert.ok(Math.min(Math.abs(p[0]-8),Math.abs(p[1]))<.16,'cut outside bounded centerline corner');
}
const rejected=walkTrack([[0,0],[8,0],[8,8]],{canRound:()=>false});
assert.equal(rejected.rounded,0);
assert.ok(rejected.pieces.some(p=>Math.abs(p.delta)>.02),'unsafe corner still turns while walking');
assert.equal(datedWalks.length,3);assert.ok(datedWalks.every(w=>w.year===2026));
for(const v of ['misgav','eliaCircle','rock2026','cemetery','ascension','scopus2026']){
 assert.ok(!events.modern.views.includes(v)&&events.streets.views.includes(v),v+' quick-view only');
}
for(const v of ['sanctuary2026','wall2026','chainMarket','galiciaStairs'])assert.ok(events.modern.views.includes(v),v);
for(const walk of datedWalks){
 update(walk.points[0][0],25,walk.points[0][1]);
 const supports=findWalkSupports(scene,walk);
 assert.ok(supports.length>0,walk.id+' has no supports');
 let errors=0;const animation=createWalkAnimation(walk,{camera,controls,supports,scene,applyLens:f=>{camera.fov=f},onError:()=>errors++});
 assert.ok(animation.duration>5);
 const {pieces,rounded}=animation.track;
 assert.ok(walk.arrivalTitle.startsWith('Arrived'));
 assert.ok(pieces.filter(p=>p.kind==='walk').every(p=>Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])>1e-6),'ordinary movement stopped');
 assert.equal(pieces.filter(p=>p.kind==='retrace').length,walk.id==='via-dolorosa-walk'?2:0,'unexpected stop at normal corner');
 assert.equal(pieces.filter(p=>p.kind==='arrival-pan').length,walk.id==='galicia-rooftop-walk'?1:0);
 const moving=pieces.filter(p=>p.kind==='walk');
 assert.ok(moving.some(p=>Math.abs(p.delta)>.01),'headings must turn during travel');
 const final=moving.at(-1);
 assert.ok(Math.hypot(final.b[0]-final.a[0],final.b[1]-final.a[1])/(final.end-final.start)<2.4,'arrival should decelerate rather than abruptly stop');
 console.log(walk.id,'physically accepted rounded corners:',rounded);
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
  assert.deepEqual(walk.points.at(-1),galiciaOverlook);
  const dome=(await load('dome-of-the-rock')).scenes.find(s=>s.name==='later-shrine');
  scene.add(dome);update(camera.position.x,camera.position.y,camera.position.z);
  // Use the real rendered dome mesh, not a made-up height or direction.
  const meshes=[];scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
  const from=camera.position.clone(),look=new Vector3(...galiciaDomeFocus).sub(from).normalize();
  assert.ok(dir.dot(look)>.999,'final framing misses Dome of Rock');
  for(const [dy,dz] of [[0,0],[4,0],[0,5],[0,-5]]){
   const target=new Vector3(galiciaDomeFocus[0],galiciaDomeFocus[1]+dy,galiciaDomeFocus[2]+dz),heading=target.clone().sub(from);
   const hit=new Raycaster(from,heading.clone().normalize(),.1,heading.length()).intersectObjects(meshes)[0];
   assert.ok(hit,'expected actual gold dome hit');
   let o=hit.object;while(o&&o!==dome)o=o.parent;
   assert.equal(o,dome,'Dome of Rock blocked by '+hit.object.name);
  }
  scene.remove(dome);
 }
 const arrivedPose=camera.position.clone(),arrivalLook=camera.getWorldDirection(new Vector3());
 animation.reset();assert.equal(controls.minDistance,24);assert.equal(camera.near,.1);
 assert.ok(camera.position.distanceTo(arrivedPose)<1e-6&&camera.getWorldDirection(new Vector3()).distanceTo(arrivalLook)<1e-6,'arrival reset snapped camera pose');
 assert.equal(camera.fov,walk.endFov??70,'arrival should retain the final eye-level lens');
 console.log(walk.id,'max floor change per .08s',maxRise);
 assert.ok(maxRise<.9,'camera route jumps across a level change: '+maxRise);
 console.log(walk.id,'duration',Math.round(animation.duration),'s, grounded camera and reset passed');
}
