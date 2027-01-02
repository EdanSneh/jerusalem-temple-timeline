import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PNG } from 'pngjs';
import { modelPath } from '../src/models/catalog/path.js';
import { texturedNativePhases } from '../scripts/native-material-textures.mjs';
import { restoreSurfaces } from '../src/models/landmark.js';
globalThis.self??=globalThis;
globalThis.createImageBitmap??=async blob=>{
 const b=Buffer.from(await blob.arrayBuffer());let end=b.length;
 while(end>b.length-3&&b[end-1]===0)end--;
 return PNG.sync.read(b.subarray(0,end));
};
const folder=new URL('../src/models/catalog/',import.meta.url);
const {models}=JSON.parse(await readFile(new URL('index.json',folder)));
let phases=0,materialCount=0;
for(const [id,names] of Object.entries(texturedNativePhases)){
 const bytes=await readFile(new URL(modelPath(id,models[id]),folder));
 const file=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 for(const scene of file.scenes){
   const active=new Set();
   scene.traverse(o=>{if(o.isMesh&&o.material.userData.metricSurface)active.add(o.material)});
   if(!names.includes(scene.name)){
     assert.equal(active.size,0,id+' intentionally unchanged phase '+scene.name);
     continue;
   }
   assert.ok(active.size>0,id+' '+scene.name+' must have a new texture');
   phases++;materialCount+=active.size;
   restoreSurfaces(scene);
   for(const material of active){
     assert.equal(material.map.image.width,128,'Embedded texture image');
     assert.ok(material.userData.metricSurface.tileMetres.every(v=>v>0&&v<10),'Physical repeat in metres');
     const shader={uniforms:{},vertexShader:'#include <common>\n#include <project_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>'};
     material.onBeforeCompile(shader);
     assert.ok(shader.vertexShader.includes('instanceMatrix*metricPosition'),'Per-instance world position projection');
     assert.ok(shader.fragmentShader.includes('p.xz/metricTileSize'),'Horizontal surface texture has physical XZ projection');
     assert.ok(shader.fragmentShader.includes('p.xy/metricTileSize'),'Wall projection remains vertically consistent');
     assert.deepEqual(shader.uniforms.metricTileSize.value.toArray(),material.userData.metricSurface.tileMetres);
   }
 }
}
assert.equal(phases,17);
console.log('Verified',phases,'new full-detail material phases and',materialCount,'metric texture assignments; low-detail phases untouched.');
