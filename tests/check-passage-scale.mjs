import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {passages,routeLength} from '../src/data/passage-studies.js';
import {modelPath} from '../src/models/catalog/path.js';
const dir=new URL('../src/models/catalog/',import.meta.url);
const {models}=JSON.parse(await readFile(new URL('index.json',dir)));
// Every existing tunnel/aqueduct generator entry must use metric studies;
 // future additions may not silently fall back to the monumental arch.
const catalogCorridors=Object.entries(models).filter(([,spec])=>['tunnel','aqueduct'].includes(spec.form)).map(([id])=>id).sort();
assert.deepEqual(Object.keys(passages).sort(),catalogCorridors);
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
for(const [id,spec] of Object.entries(passages)){
  if(spec.route) assert.ok(Math.abs(routeLength(spec.route)-(id==='wall-tunnels'?500:spec.modelLength))<.005,id+' route length');
  const bytes=await readFile(new URL(modelPath(id,models[id]),dir));
  const gltf=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
  const full=gltf.scenes.find(s=>s.name==='representative'),section=gltf.scenes.find(s=>s.name==='section');
  assert.ok(full.userData.metricStudy&&section.userData.metricStudy,id);
  if(spec.kind!=='trough'){
    const cutaway=gltf.scenes.find(s=>s.name==='cutaway');
    assert.ok(cutaway.userData.metricStudy&&cutaway.userData.cutaway,id+' selected cutaway');
    assert.equal(cutaway.userData.representedLength,spec.sectionLength,id);
    const cutBounds=new Box3().setFromObject(cutaway).getSize(new Vector3());
    assert.ok(cutBounds.x<spec.width+1.2&&cutBounds.y<spec.height+1.2&&Math.abs(cutBounds.z-spec.sectionLength)<.5,id+' selected cutaway scale');
  }
  assert.equal(full.userData.representedLength,spec.modelLength,id);
  assert.equal(section.userData.passageWidth,spec.width,id);
  assert.equal(section.userData.passageHeight,spec.height,id);
  const size=new Box3().setFromObject(section).getSize(new Vector3());
  assert.ok(size.x < spec.width+1.2 && size.y<spec.height+1.2 && Math.abs(size.z-spec.sectionLength)<.5,id+' cross-section '+size.toArray());
  if(spec.route&&id!=='wall-tunnels'){
    const bounds=new Box3().setFromObject(full).getSize(new Vector3());
    assert.ok(Math.max(bounds.x,bounds.z)>250,id+' collapsed route');
  }
}
console.log('Six physically sized passage assets, covered close sections and measured schematic route lengths passed.');
