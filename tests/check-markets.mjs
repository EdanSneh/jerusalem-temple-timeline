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
assert.ok(muristan.x<75&&muristan.z<110&&muristan.y<22,JSON.stringify(muristan));
assert.ok(hospice.x<55&&hospice.z<40&&hospice.y<15,JSON.stringify(hospice));
const bz=get('muristan-bazaar');
// Sample the mapped network's square approaches and alleys. Their actual
// market pavement remains connected, terrain-following and open above.
const lanes=[
[[-560.7,22.8],[-525.7,22.9]],
[[-566,25.6],[-573.2,16.8],[-583.4,3.4]],
[[-562.9,34.1],[-560.5,38.7],[-548.4,57.4],[-547.1,63],[-523.2,62.9]],
[[-582,63.5],[-547.1,63]],
[[-577.9,75.7],[-558.8,75.3],[-552.4,75.7],[-549.4,77.9],[-546.4,80.8],[-536.2,82.9],[-522.5,82.7]]
];
for(const lane of lanes)for(let i=1;i<lane.length;i++){
 const [ax,az]=lane[i-1],[bx,bz0]=lane[i],length=Math.hypot(bx-ax,bz0-az);
 let last;
 for(let j=0;j<=Math.ceil(length/.8);j++){
   const t=j/Math.ceil(length/.8),x=ax+(bx-ax)*t,z=az+(bz0-az)*t;
   const value=surface(bz,x,z);
   if(last!==undefined)assert.ok(Math.abs(value-last)<.55,'Stepped Muristan lane at '+[x,z]);
   last=value;
   assert.ok(clear(bz,x,value+.1,z,[0,1,0],15),'Blocked mapped Muristan lane at '+[x,z]);
 }
}
const bazaarScene=new Scene();bazaarScene.add(bz.clone());
const bazaarWalker=createWalker(bazaarScene);
const mx=-558.5,mz=22.9,my=surface(bz,mx,mz);
bazaarWalker.place(new Vector3(mx,my+eyeHeight+.025,mz));
let walked;
for(let i=0;i<150;i++)walked=bazaarWalker.step(new Set(['KeyW']),-Math.PI/2,1/60);
assert.ok(walked.x>-538,'Walker blocked crossing Muristan lane: '+JSON.stringify(walked));
assert.ok(Math.abs(walked.y-surface(bz,walked.x,walked.z)-eyeHeight)<.2,'Walker fell off connected Muristan paving');
// The standard street wall now has genuine depth and a real opening into
// a shop; a neighbouring stone jamb still stops movement.
const shopX=-543.55,shopZ=22.4,shopY=surface(bz,shopX,shopZ);
const ray=(x,y,z)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,0,-1),.01,5).intersectObject(bz);
const door=ray(shopX,shopY+1.32,shopZ)[0];
const pier=ray(-542.2,shopY+1.32,shopZ)[0];
assert.ok(door&&door.distance>3.3&&['Painted door','Shop shutters','Ashlar'].includes(door.object.material.name),'Shopfront does not have a genuine recessed opening');
assert.ok(pier&&pier.distance<1.7&&pier.object.material.name==='Dressed limestone','Shop arch jamb has no physical geometry');
bazaarWalker.place(new Vector3(shopX,shopY+eyeHeight+.04,shopZ));
let insideShop;
for(let i=0;i<35;i++)insideShop=bazaarWalker.step(new Set(['KeyW']),0,1/60);
assert.ok(insideShop.z<20.2&&insideShop.z>18.5,'Walker could not enter a real shop recess: '+JSON.stringify(insideShop));
bazaarWalker.free();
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
