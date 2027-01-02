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
import { saintJamesApproach as plan } from '../src/data/saint-james.js';
import { saintJamesPortal, saintJamesHostPoints, approachY } from '../src/models/saint-james-approach.js';
import { footprints } from '../src/data/jerusalem-2026.js';
import { pointsFrom } from '../src/models/site-plan.js';
import index from '../src/models/catalog/index.json' with {type:'json'};

const context={fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const host=saintJamesHostPoints(plan.host,pointsFrom(footprints.find(f=>f[0]===plan.host)[3]));
const portals=host.map((a,i)=>saintJamesPortal(plan.host,a,host[(i+1)%host.length])).filter(Boolean);
assert.equal(portals.length,2,'exactly two mapped host entrances carved');
const scene=new Scene();
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(scene,{models:index.models,load});
(await map.prepare(2026,()=>false,false))();
const clearings=map.sites.filter(site=>site.at(2026)&&site.span<100&&(!(site.subsurfaceFrom<=2026)||site.retainClearing)&&!(site.mappedFrom<=2026));
const detail=createDetailLevels(), steps=createCityscape(createModelBuilder(),detail,clearings);
let result;do{result=steps.next()}while(!result.done);
const {group,setModern}=result.value;scene.add(group);group.visible=true;setModern(true);
const camera=new PerspectiveCamera();camera.position.set(-685,27,344);
for(let i=0;i<200;i++){const {pending,changed}=detail.update(camera);if(!pending&&!changed)break;}
scene.updateMatrixWorld(true);
const approach=group.getObjectByName('Saint James street approach and courtyard');
assert.ok(approach?.visible,'approach geometry missing in actual map');
const pavement=approach.getObjectByName('Saint James continuous paved approach');
for(let j=1;j<plan.route.length;j++){
 const a=plan.route[j-1], b=plan.route[j], n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.3);
 for(let i=0;i<=n;i++){
  const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
  const hit=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0)).intersectObject(pavement)[0];
  assert.ok(hit,'missing pavement '+[x,z]);
  assert.ok(Math.abs(hit.point.y-approachY(x,z))<.3,'pavement not grade-following');
 }
}
const x0=plan.route[0][0]+.35,z0=plan.route[0][1];
const walker=createWalker(scene);
let eye=walker.place(new Vector3(x0,approachY(x0,z0)+eyeHeight+.03,z0));
for(const [tx,tz] of [...plan.route.slice(1),[-660.2,351.18],[-648.5,351.68]]){
 let reached=false;
 for(let i=0;i<420;i++){
  const d=Math.hypot(tx-eye.x,tz-eye.z);
  if(d<.20){reached=true;break;}
  eye=walker.step(new Set(['KeyW']),Math.atan2(eye.x-tx,eye.z-tz),Math.min(1/60,d/9));
 }
 assert.ok(reached,`Blocked at ${tx},${tz}; walker at ${eye.x.toFixed(2)},${eye.y.toFixed(2)},${eye.z.toFixed(2)}`);
}
assert.ok(eye.y>27&&eye.y<28,'walker did not reach cathedral interior floor');
walker.free();
console.log('Actual cityscape walker: Armenian Patriarchate Road → vaulted dogleg → open courtyard → cathedral interior.');
