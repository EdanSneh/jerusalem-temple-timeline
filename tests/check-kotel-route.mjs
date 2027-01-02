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
import { kotelMainRoute, kotelArmenianRoute, routeLength, rooftopApproach, galiciaStairs, galiciaRoof } from '../src/models/kotel-route.js';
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
const camera=new PerspectiveCamera(),walker=createWalker(scene);
function update(x,y,z) {
  camera.position.set(x,y,z);
  for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}
  scene.updateMatrixWorld(true);
}
update(-739,cityHeight(-739,113)+eyeHeight,113);
const plaza=[];let facadeInstances=0,ironInstances=0;
group.traverseVisible(o=>{
  if(o.userData.jaffaSquare)plaza.push(o);
  if(o.isInstancedMesh&&o.material?.name==='Jaffa entry facade stone trim')facadeInstances+=o.count;
  if(o.isInstancedMesh&&o.material?.name==='Jaffa entry balcony ironwork')ironInstances+=o.count;
});
assert.equal(plaza.length,1,'The actual mapped Jaffa Gate square has its own paving material');
assert.ok(facadeInstances>12&&ironInstances>20,'Plaza hotel frontages and iron balconies visible at pedestrian height');
console.log('Jaffa entry near-detail:',facadeInstances,'stone trim instances;',ironInstances,'ironwork instances');
const moat=group.getObjectByName('Jaffa Gate citadel dry moat');
assert.ok(moat,'Mapped dry moat retaining walls and guardrail');
const moatHit=new Raycaster(new Vector3(-738,300,141),new Vector3(0,-1,0)).intersectObject(group,true)[0];
assert.ok(moatHit&&moatHit.object.material.name==='Citadel dry moat floor', 'Open moat floor visible from above; got '+moatHit?.object.material.name);
assert.ok(moatHit.point.y<cityHeight(-738,141)-4.5,'At least 4.5m visible dry moat excavation');
const groundMap=moatHit.object.material.map;
assert.ok(groundMap?.isDataTexture&&groundMap.name.includes('compact gravel'),'Dry moat floor has source-informed original ground texture');
const px=groundMap.image.data, colors=new Set();
let vegetation=0;
for(let i=0;i<px.length;i+=16){colors.add(px[i]+' '+px[i+1]+' '+px[i+2]);if(px[i+1]>px[i]&&px[i+1]>px[i+2]+9)vegetation++;}
assert.ok(colors.size>200&&vegetation>100,'Patchy dirt, limestone and subtle groundcover differ across the floor');
const uv=moatHit.object.geometry.attributes.uv;
for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)>=-.001&&uv.getX(i)<=1.001&&uv.getY(i)>=-.001&&uv.getY(i)<=1.001,'Texture mapped once onto the actual footprint');

console.log('Moat floor exposed', (cityHeight(-738,141)-moatHit.point.y).toFixed(2),'m below street grade');
update(-600,30,110);
const roof=group.getObjectByName('Galicia public rooftops');
const stairs=group.getObjectByName('Kotel public stairs');
const surface=group.getObjectByName('kotel-setts');
const market=group.getObjectByName('market');
assert.ok(roof&&stairs&&surface?.isMesh&&market?.isMesh,'Missing public roof, stairs or route surfaces');
assert.equal(surface.material.map.name,'Weathered limestone setts');
assert.ok(stairs.userData.stepCount>40,'Mapped staircase tread geometry missing');
const total=kotelMainRoute.reduce((s,r)=>s+routeLength(r),0);
assert.ok(total>590&&total<710,'Map route should match the approximately 650m Google pedestrian result: '+total);
console.log('Mapped gate→Kotel route:',total.toFixed(1),'m');
assert.ok(routeLength({points:galiciaStairs.points})>12&&roof.userData.roofY-roof.userData.bottom>=4,'Mapped iron stair geometry');
assert.equal(galiciaRoof.osm,655718796);

const down=new Vector3(0,-1,0);
function roadY(x,z) {
  const hit=new Raycaster(new Vector3(x,300,z),down).intersectObjects([surface,market,stairs,courts],true)[0];
  if(!hit)return cityHeight(x,z)+.12;
  return hit.point.y;
}
function walk(eye,points,what) {
  for(const [tx,tz] of points){
    update(eye.x,eye.y,eye.z);walker.rebuild();
    let reached=false;
    const limit=Math.ceil(Math.hypot(tx-eye.x,tz-eye.z)*60/9)+260;
    for(let i=0;i<limit;i++){
      const d=Math.hypot(tx-eye.x,tz-eye.z);if(d<.24){reached=true;break;}
      const yaw=Math.atan2(eye.x-tx,eye.z-tz);eye=walker.step(new Set(['KeyW']),yaw,Math.min(1/60,d/9));
      if(i%120===119)update(eye.x,eye.y,eye.z);
    }
    if(!reached){
      const direction=new Vector3(tx-eye.x,0,tz-eye.z).normalize();
      const visible=[];scene.traverseVisible(o=>{if(o.isMesh)visible.push(o)});
      for(const dy of [0,-.8,-1.45]){
        const from=eye.clone();from.y+=dy;
        for(const hit of new Raycaster(from,direction,0,3).intersectObjects(visible).slice(0,3)){
          const names=[];for(let p=hit.object;p;p=p.parent)names.push(p.name||p.type);
          console.log("blocked by",from.toArray(),hit.point.toArray(),names.join(" / "));
        }
      }
    }
    assert.ok(reached,what+' blocked at '+tx+','+tz+'; walker '+eye.toArray().map(n=>n.toFixed(2)).join(','));
  }
  return eye;
}
const route=kotelMainRoute.flatMap((r,i)=>i?r.points.slice(1):r.points);
// The public route begins just inside the real gate threshold.
const start=route[0],end=route.at(-1);
update(start[0],roadY(...start)+eyeHeight,start[1]);
let eye=walker.place(new Vector3(start[0],roadY(...start)+eyeHeight+.04,start[1]));
eye=walk(eye,route.slice(1),'Jaffa Gate→Kotel');
assert.ok(Math.hypot(eye.x-end[0],eye.z-end[1])<.25&&Math.abs(eye.y-roadY(...end)-eyeHeight)<1.0,'Arrive on the prayer plaza rather than above or under it');
console.log('Walked the continuous route through mapped stairs onto the plaza');

const southern=kotelArmenianRoute.flatMap((r,i)=>i?r.points.slice(1):r.points);
const southernLength=kotelArmenianRoute.reduce((s,r)=>s+routeLength(r),0);
assert.ok(southernLength>1250&&southernLength<1500,'Route passes St James and Zion Gate on measured public streets');
assert.ok(southern.some(p=>p[0]===-683.4&&p[1]===343.8),'Missing St James street gate');
update(southern[0][0],roadY(...southern[0])+eyeHeight,southern[0][1]);
eye=walker.place(new Vector3(southern[0][0],roadY(...southern[0])+eyeHeight+.04,southern[0][1]));
eye=walk(eye,southern.slice(1),'Armenian Quarter to Kotel');
assert.ok(Math.hypot(eye.x-southern.at(-1)[0],eye.z-southern.at(-1)[1])<.25&&Math.abs(eye.y-roadY(...southern.at(-1))-eyeHeight)<1,'Arrived on the lower prayer plaza');
console.log('Walked continuous Armenian Quarter and Zion Gate route',southernLength.toFixed(1),'m');

const roofStart=rooftopApproach.points[0],roofSteps=galiciaStairs.points,roofTarget=[-451,85.9];


update(roofStart[0],roadY(...roofStart)+eyeHeight,roofStart[1]);
eye=walker.place(new Vector3(roofStart[0],roadY(...roofStart)+eyeHeight+.04,roofStart[1]));
eye=walk(eye,rooftopApproach.points.slice(1),'Chabad Street to iron stairs');
eye=walk(eye,[roofSteps[1],[-466.9,114.1],[-465,112],[-460.3,107.1],[-460.3,100.2],[-450.2,99.9],roofTarget],'Iron stair ascent');
assert.ok(Math.abs(eye.y-roof.userData.roofY-eyeHeight)<.4,'Standing on mapped Galicia roof '+eye.y+' vs '+roof.userData.roofY);
eye=walk(eye,[[-450.2,99.9],[-460.3,100.2],[-460.3,107.1],[-465,112],[-466.9,114.1],roofSteps[1],roofSteps[0],...rooftopApproach.points.slice(0,-1).reverse()],'Return by iron staircase');
assert.ok(Math.abs(eye.y-roadY(...roofStart)-eyeHeight)<.7,'Returned to street level');
walker.free();
console.log('Galicia roof: public street→mapped iron staircase→roof→same route return passed');
setModern(false);
assert.ok(!roof.parent.visible&&!stairs.parent.visible,'Contemporary geometry must not leak into historical views');
