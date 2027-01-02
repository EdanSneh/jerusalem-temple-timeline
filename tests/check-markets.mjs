import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Scene, Vector3, Raycaster } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelPath } from '../src/models/catalog/path.js';
import index from '../src/models/catalog/index.json' with { type: 'json' };
import { createWalker, eyeHeight } from '../src/core/camera/walker.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';

const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async id=>loader.parseAsync(Uint8Array.from(await readFile(new URL('../src/models/catalog/'+modelPath(id,index.models[id]),import.meta.url))).buffer,'');
const map=await createMapLandmarks(new Scene(),{models:index.models,load});
async function year(y){(await map.prepare(y,()=>false,false))();map.root.updateMatrixWorld(true);}
const get=id=>map.root.getObjectByName(id);
function dims(id){const g=get(id);assert.ok(g?.userData.metricBuilding,id);assert.equal(g.userData.pads.length,0,id);return new Box3().setFromObject(g).getSize(new Vector3());}
function surface(g,x,z){const hit=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0)).intersectObject(g).find(h=>h.object.material.name==='Pedestrian pavement');assert.ok(hit,g.name+' pavement');return hit.point.y;}
function clear(g,x,y,z,direction,len){const hits=new Raycaster(new Vector3(x,y,z),new Vector3(...direction),.01,len).intersectObject(g);return hits.length===0;}
await year(1300);
assert.ok(dims('chain-gate').y<7);
const earlier=dims('khan-sultan');assert.ok(earlier.z<30);
await year(2026);
const cotton=dims('cotton-market'),chain=dims('chain-gate'),khan=dims('khan-sultan'),muristan=dims('muristan-bazaar'),hospice=dims('austrian-hospice');
assert.ok(cotton.x>94&&cotton.x<100&&cotton.z<24&&cotton.y<22,JSON.stringify(cotton));
assert.ok(chain.x<10&&chain.z<13&&chain.y<7,JSON.stringify(chain));
assert.ok(khan.x<25&&khan.z>50&&khan.z<60,JSON.stringify(khan));
assert.ok(muristan.x<65&&muristan.z<100&&muristan.y<22,JSON.stringify(muristan));
assert.ok(hospice.x<55&&hospice.z<40&&hospice.y<15,JSON.stringify(hospice));
const gate=get('chain-gate');
assert.ok(clear(gate,-155,2,52.4,[1,0,0],8),'southern Chain portal must be open');
assert.ok(!clear(gate,-155,2,46.8,[1,0,0],8),'north Tranquility portal must be shut');
const k=get('khan-sultan'), qx=-400,qz=66;
const qy=surface(k,qx,qz);
assert.ok(clear(k,qx,qy+.1,qz,[0,1,0],15),'Khan courtyard open to sky');
// An actual uninterrupted walking surface, not five disconnected blocks.
let previous;
for(let z=84.8;z>=78.6;z-=.1){
  const level=surface(k,qx,z);
  if(previous!==undefined)assert.ok(Math.abs(level-previous)<.12,'Khan transition discontinuity at '+z);
  previous=level;
}
const walkScene=new Scene();walkScene.add(k.clone());
const walker=createWalker(walkScene);
const startZ=85.5, startY=surface(k,qx,startZ);
walker.place(new Vector3(qx,startY+eyeHeight+.04,startZ));
let arrived;
for(let i=0;i<65;i++)arrived=walker.step(new Set(['KeyW']),0,1/60);
assert.ok(arrived.z<78,'Walker could not reach Khan courtyard: '+JSON.stringify(arrived));
assert.ok(arrived.y>qy+1.3,'Walker dropped through Khan ramp');
walker.free();
console.log('Market geometry: real scale, open southern Chain Gate, closed northern gate, open Khan courtyard, separate historical phases');
