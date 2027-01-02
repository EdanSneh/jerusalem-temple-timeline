import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3, PerspectiveCamera } from 'three';
import { createCityscape } from '../src/models/cityscape.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { eyeHeight, createWalker } from '../src/core/camera/walker.js';
import { cityHeight } from '../src/models/site-plan.js';
import { marketRoutes, routeSamples, marketPaints } from '../src/models/jaffa-market.js';
import index from '../src/models/catalog/index.json' with {type:'json'};

const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),
  createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const scene=new Scene();
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(scene,{models:index.models,load});
(await map.prepare(2026,()=>false,false))();
const sites=map.sites;
const clearings=sites.filter(site=>site.at(2026)&&site.span<100&&(!(site.subsurfaceFrom<=2026)||site.retainClearing)&&!(site.mappedFrom<=2026));
const detail=createDetailLevels();
const steps=createCityscape(createModelBuilder(),detail,clearings);
let result;do{result=steps.next()}while(!result.done);
const {group,setModern}=result.value;
scene.add(group);group.visible=true;setModern(true);
const camera=new PerspectiveCamera();camera.position.set(-620,cityHeight(-620,110)+eyeHeight,110);
// Exercise the actual lazy cityscape LOD using the camera entry point.
for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}
scene.updateMatrixWorld(true);
const surface=group.getObjectByName('market');
assert.ok(surface?.isMesh,'Modern market paving mesh missing');
const down=new Vector3(0,-1,0);
function surfaceY(x,z) {
  const hit=new Raycaster(new Vector3(x,300,z),down).intersectObject(surface)[0];
  assert.ok(hit,`Market paving hole at ${x},${z}`);
  return hit.point.y;
}

for(const route of marketRoutes){
  let length=0,previous;
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i];
    length+=Math.hypot(b[0]-a[0],b[1]-a[1]);
  }
  assert.ok(length>240&&length<265,route.name+' real mapped length: '+length);
  for(const [x,z] of routeSamples(route,.7).slice(1,-1)){
    const y=surfaceY(x,z);
    assert.ok(y>=cityHeight(x,z)-.35,route.name+' paving below city grade');
    if(previous!==undefined)assert.ok(Math.abs(previous-y)<.6,route.name+' discontinuous paving');
    previous=y;
  }
  console.log(route.name, length.toFixed(1)+'m of continuous grade-conforming paving');
}
let detailed=0,goods=0,doorInstances=0;
const paints=new Set(marketPaints);
group.traverseVisible(o=>{
  if(o.name==='Jaffa market detailed storefronts')detailed++;
  if(o.isInstancedMesh&&paints.has(o.material.color?.getHex()))doorInstances+=o.count;
  if(o.isInstancedMesh&&o.material.color?.getHex()===0x78543c)goods+=o.count;
});
assert.ok(detailed>0&&doorInstances>100&&goods>2,'Detailed visible doors and open shop display fixtures missing');
console.log(detailed+' detailed storefront cells, '+doorInstances+' door leaves/panel/rail instances, '+goods+' shelves');

const walker=createWalker(scene);
function walk(points) {
  let [x,z]=points[0];
  let eye=walker.place(new Vector3(x,surfaceY(x,z)+eyeHeight+.03,z));
  assert.ok(eye.y-surfaceY(x,z)<eyeHeight+.5,'Walker starts above shops rather than at street');
  for(const [tx,tz] of points.slice(1)){
    let reached=false;
    const limit=Math.ceil(Math.hypot(tx-eye.x,tz-eye.z)*60/9)+80;
    for(let i=0;i<limit;i++){
      const d=Math.hypot(tx-eye.x,tz-eye.z);
      if(d<.22){reached=true;break;}
      const yaw=Math.atan2(eye.x-tx,eye.z-tz);
      eye=walker.step(new Set(['KeyW']),yaw,Math.min(1/60,d/9));
    }
    assert.ok(reached,`Blocked street at ${tx},${tz}; walker at ${eye.x.toFixed(2)},${eye.z.toFixed(2)}`);
    assert.ok(Math.abs(eye.y-surfaceY(eye.x,eye.z)-eyeHeight)<.55,'Lost walkable grade');
  }
}
function insetEnds(route) {
  const p=route.points, inset=(a,b)=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [a[0]+(b[0]-a[0])*.4/length,a[1]+(b[1]-a[1])*.4/length];
  };
  return [inset(p[0],p[1]),...p.slice(1,-1),inset(p.at(-1),p.at(-2))];
}
walk(insetEnds(marketRoutes[0]));
walk(insetEnds(marketRoutes[1]).reverse());
walker.free();
setModern(false);
let historical=0;group.traverseVisible(o=> {if(o.name==='Jaffa market detailed storefronts'||o.name==='market')historical++});
assert.equal(historical,0,'Modern shutters/paving leaked into earlier reconstruction');
console.log('Real human walker traversed 500 metres of gate market and Christian Quarter branch; details modern-only');
