import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Scene,Vector3,Raycaster } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelPath } from '../src/models/catalog/path.js';
import index from '../src/models/catalog/index.json' with {type:'json'};
import { createWalker,eyeHeight } from '../src/core/camera/walker.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { viaSegments,viaWalk,viaStations } from '../src/data/via-dolorosa-route.js';
import { planViaBays,viaMappedBlocks } from '../src/models/via-dolorosa-street.js';
import { routeLength } from '../src/data/roman-streets.js';
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(new Scene(),{models:index.models,load});
async function year(y){(await map.prepare(y,()=>false,false))();map.root.updateMatrixWorld(true);}
await year(1874);assert.ok(!map.root.getObjectByName('via-dolorosa'));
await year(1875);assert.equal(map.root.getObjectByName('via-dolorosa').userData.name,'representative');
await year(2026);
const g=map.root.getObjectByName('via-dolorosa'),arch=map.root.getObjectByName('ecce-homo');
assert.equal(g.userData.name,'modern');assert.equal(g.userData.routeLength,routeLength(viaWalk));
assert.ok(routeLength(viaWalk)>800&&routeLength(viaWalk)<920,routeLength(viaWalk));
assert.equal(viaStations.length,9);
assert.deepEqual(viaSegments.filter(s=>s.steps).map(s=>s.steps),[100,27,25,28]);
assert.equal(viaSegments[0].points[0][0],-184.8);
assert.ok(viaSegments[1].points.at(-1)[1]>viaSegments[1].points[0][1]+45);
assert.deepEqual(viaWalk.at(-1),[-582.3,-62.5]);
let bayCount=0;
for(const b of viaMappedBlocks)bayCount+=planViaBays(b,()=>0).size;
assert.ok(bayCount>10,bayCount);
const floorAt=(x,z)=>{
 const r=new Raycaster(new Vector3(x,300,z),new Vector3(0,-1,0));
 return r.intersectObject(g)[0]?.point.y;
};
for(const s of viaSegments)for(let i=1;i<s.points.length;i++){
 const a=s.points[i-1],b=s.points[i];
 for(let j=1;j<10;j++){
  const x=a[0]+(b[0]-a[0])*j/10,z=a[1]+(b[1]-a[1])*j/10;
  assert.ok(Number.isFinite(floorAt(x,z)),s.name+' disconnected pavement '+x+','+z);
 }
}
const archY=floorAt(-241,-281.3);
const d=new Vector3(-20.5,0,4.2).normalize();
assert.ok(!new Raycaster(new Vector3(-241-d.x*3,archY+1.7,-281.3-d.z*3),d,.01,6).intersectObject(arch).length,'Ecce Homo passage obstructed');
const world=new Scene();world.add(g.clone(),arch.clone());const walker=createWalker(world);
function walk(a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],dist=Math.hypot(dx,dz);
 const y=floorAt(...a);assert.ok(Number.isFinite(y));
 walker.place(new Vector3(a[0],y+eyeHeight+.02,a[1]));
 let result;
 for(let i=0;i<Math.ceil(dist/8*60);i++)result=walker.step(new Set(['KeyW']),Math.atan2(-dx,-dz),1/60);
 assert.ok(Math.hypot(result.x-a[0],result.z-a[1])>dist*.75,JSON.stringify({a,b,result}));
 assert.ok(result.y>y+eyeHeight-1,JSON.stringify({a,b,result}));
}
walk([-383,-190],[-400,-186.5]);
walk([-235,-282.5],[-248,-279.9]);
walker.free();
console.log('Via Dolorosa: '+Math.round(routeLength(viaWalk))+' m procession, '+bayCount+' mapped frontage edges, paved sections, walkable steps and Ecce Homo passage.');
