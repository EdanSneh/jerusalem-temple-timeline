// Inspect actual per-scene material references in binary GLB metadata.
// Images elsewhere in the same file do not count for a flat phase.
import { readFile, readdir } from 'node:fs/promises';
const root=new URL('../src/models/',import.meta.url);
const json=bytes=>JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
const summary={};
for(const file of (await readdir(root,{recursive:true})).filter(f=>f.endsWith('.glb')).sort()){
 const [category]=file.split('/');
 const rows=summary[category]??={files:0,scenes:0,noImageFiles:0,noImageScenes:0,noFinishFiles:0,noFinishScenes:0,flatVariants:[]};
 rows.files++;
 const g=json(await readFile(new URL(file,root)));
 const materials=g.materials??[];
 const image=m=>Object.keys(m).some(k=>k.endsWith('Texture'))||Object.keys(m.pbrMetallicRoughness??{}).some(k=>k.endsWith('Texture'));
 const procedural=m=>Boolean(m.extras?.finish||m.extras?.masonry);
 if(!materials.some(image))rows.noImageFiles++;
 if(!materials.some(m=>image(m)||procedural(m)))rows.noFinishFiles++;
 const nodeMaterials=(i,used)=>{
   const n=g.nodes[i];
   if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives)if(p.material!==undefined)used.add(p.material);
   for(const c of n.children??[])nodeMaterials(c,used);
 };
 for(const scene of g.scenes){
   rows.scenes++;
   const used=new Set();for(const i of scene.nodes)nodeMaterials(i,used);
   const active=[...used].map(i=>materials[i]);
   if(!active.some(image))rows.noImageScenes++;
   if(!active.some(m=>image(m)||procedural(m))){
     rows.noFinishScenes++;rows.flatVariants.push(file+'#'+scene.name);
   }
 }
}
console.log(JSON.stringify(summary,null,2));
