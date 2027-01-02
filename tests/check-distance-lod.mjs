import assert from 'node:assert/strict';
import * as T from 'three';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelPath } from '../src/models/catalog/path.js';
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { createBuildingOcclusion, detailDemand } from '../src/core/distance-lod.js';
import { distantLandmarks } from '../src/data/distant-landmarks.js';
const folder=new URL('../src/models/catalog/',import.meta.url);
const {models}=JSON.parse(await readFile(new URL('index.json',folder)));
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const load=async(id,coarse)=>loader.parseAsync(Uint8Array.from(await readFile(new URL(coarse?'../lod/'+id+'.glb':modelPath(id,models[id]),folder))).buffer,'');
const tris=g=>{let n=0;g.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)});return n;};
let planarFaces=0;
// Any exactly horizontal face has an exactly vertical normal, not an
// average of perpendicular walls or nearby decorations. Check every proxy.
function checkPlanarNormals(root,id){
 root.traverse(o=>{
  if(!o.isMesh)return;
  assert.ok(!o.material.map,id+' distant geometry stays textureless');
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let j=0;j<(ix?.count??p.count);j+=3){
   const indices=[0,1,2].map(k=>ix?ix.getX(j+k):j+k);
   a.fromBufferAttribute(p,indices[0]);b.fromBufferAttribute(p,indices[1]).sub(a);c.fromBufferAttribute(p,indices[2]).sub(a);
   const f=b.cross(c).normalize();
   if(f.y>.99999){planarFaces++;for(const i of indices)assert.ok(n.getY(i)>.99,id+' flat roof triangle must shade upward');}
  }
 });
}
for(const id of distantLandmarks){
 const [full,coarse]=await Promise.all([load(id,false),load(id,true)]);
 assert.deepEqual(coarse.scenes.map(s=>s.name),full.scenes.map(s=>s.name),id+' historical phase names preserved');
 let before=0,after=0;
 for(let i=0;i<full.scenes.length;i++){
  const a=full.scenes[i],b=coarse.scenes[i];
  assert.ok(b.userData.distantLOD,id+' proxy asset identity');
  checkPlanarNormals(b,id);
  before+=tris(a);after+=tris(b);
  const x=new T.Box3().setFromObject(a),y=new T.Box3().setFromObject(b);
  assert.ok(x.min.distanceTo(y.min)<.1&&x.max.distanceTo(y.max)<.1,id+' registration bounds');
 }
 assert.ok(after<=before,id+' proxy cannot increase triangle count');
 if(['muristan-bazaar','hurva','western-cardo','cotton-market','austrian-hospice'].includes(id))assert.ok(after<before*.35,id+' heavy proxy must remove at least 65% of triangles');
}
const camera=new T.PerspectiveCamera(45,2,.5,6200);
const bounds=new T.Box3(new T.Vector3(-5,0,-5),new T.Vector3(5,20,5));
camera.position.set(0,10,100);camera.lookAt(0,10,0);
assert.ok(detailDemand(camera,bounds,30,false,false));
camera.lookAt(0,10,200);
assert.ok(!detailDemand(camera,bounds,30,false,false),'Off-frustum distant detail deferred');
assert.ok(detailDemand(camera,bounds,30,true,false),'Explicit selected detail overrides frustum');
camera.position.set(0,10,60);
assert.ok(detailDemand(camera,bounds,30,false,false,true),'Nearby walker geometry never deferred by frustum');
const wall={id:1,height:20,base:0,top:20,points:[[-20,40],[20,40],[20,52],[-20,52]]};
const blocker=createBuildingOcclusion([wall]);
const hidden=new T.Box3(new T.Vector3(-3,8,-90),new T.Vector3(3,12,-85));
assert.ok(blocker(new T.Vector3(0,10,100),hidden),'All sampled rays through solid upper masonry');
assert.ok(!blocker(new T.Vector3(0,2,100),hidden),'Ground-level opening uncertainty preserves detail');
assert.ok(!blocker(new T.Vector3(0,10,100),hidden,new Set([1])),'Target chunk cannot occlude itself');
// Real runtime loader, not a test double for its state machine.
const requested=[];
const scene=new T.Scene();
const map=await createMapLandmarks(scene,{models,load:(id,coarse)=>{requested.push([id,Boolean(coarse)]);return load(id,coarse);}},{lod:true});
(await map.prepare(2026,()=>false,false))();
const id='muristan-bazaar';
assert.ok(planarFaces>1000,'All distant architectural roof surfaces checked');
for(const site of ['muristan-bazaar','cotton-market','khan-sultan','hurva','kidane-mehret','dominican-saint-stephen']){
 const proxy=await load(site,true);
 assert.ok(proxy.scenes.every(scene=>scene.userData.authoredProxy),site+' uses source-authored distance geometry');
 if(site==='muristan-bazaar')assert.ok(tris(proxy.scenes[0])<6500,'Authored market proxy remains lightweight');
}
assert.ok(requested.some(([name,coarse])=>name===id&&coarse));
assert.ok(!requested.some(([name,coarse])=>name===id&&!coarse),'Aerial preparation must not fetch detailed GLB');
const old=map.root.getObjectByName(id);
camera.position.set(-557,30,53);camera.lookAt(-557,25,70);
let changed;
const loaded=new Promise(resolve=>changed=resolve);
map.updateLOD(camera,2026,id,true,()=>{if(map.root.getObjectByName(id)!==old)changed();});
await Promise.race([loaded,new Promise((_,reject)=>setTimeout(()=>reject(Error('Detailed model load timed out')),2000))]);
const full=map.root.getObjectByName(id);assert.ok(tris(full)>tris(old)*4,'Near-selected full geometry restored');
camera.position.set(-292,757,1320);camera.lookAt(-281,-9,-105);
map.updateLOD(camera,2026,null,false,()=>{});
assert.equal(map.root.getObjectByName(id),old,'Distant full model detached instead of merely hidden');
console.log(planarFaces+' planar faces with valid upward normals.');
console.log('Independent historical proxies, exact bounds, deferred download, selected/near upgrade, distant unload, and conservative occlusion passed.');
