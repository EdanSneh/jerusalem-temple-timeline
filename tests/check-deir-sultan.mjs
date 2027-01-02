import assert from 'node:assert/strict';
import {Raycaster,Scene,Vector3,PerspectiveCamera} from 'three';
import {createCityscape} from '../src/models/cityscape.js';
import {createModelBuilder} from '../src/core/modeling.js';
import {createDetailLevels} from '../src/core/detail.js';
import {createMapLandmarks} from '../src/core/map-landmarks.js';
import {addLandscape} from '../src/core/background.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
import {modelPath} from '../src/models/catalog/path.js';
import {eyeHeight,createWalker} from '../src/core/camera/walker.js';
import {parvisFloor} from '../src/data/holy-sepulchre-parvis.js';
import {cityHeight} from '../src/models/site-plan.js';
import {deirWalk,deirRoofY,cisternWalk,cisternFloor,cisternFlights} from '../src/models/deir-sultan.js';
import {insideCistern} from '../src/core/camera/cistern-echo.js';
import index from '../src/models/catalog/index.json' with {type:'json'};
const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new Scene();
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(scene,{models:index.models,load});
(await map.prepare(2026,()=>false,false))();
const detail=createDetailLevels();
const clearings=map.sites.filter(site=>site.at(2026)&&site.span<100&&(!(site.subsurfaceFrom<=2026)||site.retainClearing)&&!(site.mappedFrom<=2026));
const grade=addLandscape(scene,createModelBuilder(),detail,clearings.map(s=>[s.x,s.z,s.span]));grade(true);
const iterator=createCityscape(createModelBuilder(),detail,clearings);
let result;do{result=iterator.next();}while(!result.done);
const {group,setModern}=result.value;scene.add(group);group.visible=true;setModern(true);
const camera=new PerspectiveCamera(),walker=createWalker(scene),keys=new Set(['KeyW']);
function update(x,y,z){camera.position.set(x,y,z);for(let j=0;j<300;j++){let {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}scene.updateMatrixWorld(true);walker.rebuild();}
function walk(eye,pts,label){
 for(const [x,z] of pts){
  update(eye.x,eye.y,eye.z);let reached=false;
  for(let i=0;i<400+Math.ceil(Math.hypot(x-eye.x,z-eye.z)*12);i++){
   const d=Math.hypot(x-eye.x,z-eye.z);if(d<.22){reached=true;break;}
   eye=walker.step(keys,Math.atan2(eye.x-x,eye.z-z),Math.min(1/60,d/9));
   if(i%120===119)update(eye.x,eye.y,eye.z);
  }
  if(!reached){const direction=new Vector3(x-eye.x,0,z-eye.z).normalize();const visible=[];scene.traverseVisible(o=>{if(o.isMesh&&!o.userData.noCollision)visible.push(o)});
   console.log('OBSTRUCTION',label,eye.toArray(),'to',x,z);
   for(const dz of [0,.15,.35,.55,.75]){
     const probe=eye.clone();probe.z+=dz;probe.y+=.05;
     for(const sign of [-1,1])for(const h of new Raycaster(probe,new Vector3(0,sign,0),0,5).intersectObjects(visible).slice(0,2))console.log('vertical',dz,sign,h.point.toArray(),h.object.material?.name,h.object.material?.color?.getHexString(),h.object.parent?.name);
   }
   for (const dy of [0,-.65,-1.42])for(const h of new Raycaster(new Vector3(eye.x,eye.y+dy,eye.z),direction,0,2.1).intersectObjects(visible).slice(0,3)){let path=[];for(let o=h.object;o;o=o.parent)path.push(o.name||o.type);console.log(h.point.toArray(),path.join(' / '));}
  }
  assert.ok(reached,label+' blocked at '+x+','+z+'; walker '+eye.toArray());
  if(label.startsWith('Coptic'))console.log('Coptic waypoint',x,z,'eye',eye.y.toFixed(2));
 }
 return eye;
}
const [a,z]=deirWalk[0];update(a,parvisFloor+eyeHeight,z);
let eye=walker.place(new Vector3(a,parvisFloor+eyeHeight+.025,z));
eye=walk(eye,deirWalk.slice(1),'Deir parvis to roof');
assert.ok(Math.abs(eye.y-deirRoofY-eyeHeight)<.44,'Reached actual courtyard roof '+eye.toArray());
console.log('Public chapel-to-rooftop route passed');
eye=walk(eye,[...deirWalk].reverse().slice(1),'Deir roof return');
assert.ok(Math.abs(eye.y-parvisFloor-eyeHeight)<.45,'Returned to actual parvis');
const [cx,cz]=cisternWalk[0];update(cx,cityHeight(cx,cz)+eyeHeight,cz);
const facade=group.getObjectByName('St Helena Coptic church and cistern');
assert.ok(facade,'Separate Coptic church geometry');
eye=walker.place(new Vector3(cx,cityHeight(cx,cz)+eyeHeight+.10,cz));
eye=walk(eye,cisternWalk.slice(1),'Coptic church to ancient cistern');
assert.ok(Math.abs(eye.y-cisternFloor-eyeHeight)<.45,'Actual cave floor reached '+eye.toArray());
assert.equal(cisternFlights.reduce((n,f)=>n+f.count,0),51);
assert.ok(insideCistern(eye),'Echo active only in chamber');
assert.ok(!insideCistern(new Vector3(-519,28.8,-107))&&!insideCistern(new Vector3(-536,42,-87)),'No echo outside or on rooftop');
console.log('Coptic church walk through 51 steps into cistern');
eye=walk(eye,[...cisternWalk].reverse().slice(1),'Cistern return');
assert.ok(Math.abs(eye.y-cityHeight(cx,cz)-eyeHeight)<.70,'Returned to public lane');
walker.free();
setModern(false);grade(false);let n=0;group.traverseVisible(o=>{if(o.name==='St Helena Coptic church and cistern'||o.name==='deir-sultan')n++});
assert.equal(n,0,'Modern public route withheld from earlier timeline');
