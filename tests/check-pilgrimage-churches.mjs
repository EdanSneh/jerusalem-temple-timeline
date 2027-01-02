import assert from 'node:assert/strict';
import { Box3 } from 'three';
import { pilgrimageChurchScene } from '../scripts/pilgrimage-churches.mjs';
import { pilgrimageChurches } from '../src/data/pilgrimage-churches.js';
import { duplicateFootprints } from '../src/data/overlap-replacements.js';
import { calendar } from '../src/core/calendar.js';
import { descriptions } from '../src/data/site-descriptions.js';
import { readFileSync } from 'node:fs';

const {models}=JSON.parse(readFileSync(new URL('../src/models/catalog/index.json',import.meta.url)));
const sites=calendar(models);
assert.equal(Object.keys(pilgrimageChurches).length,9);
let triangles=0;
function tri(scene){
  let n=0;
  scene.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;});
  return n;
}
for(const [id,church] of Object.entries(pilgrimageChurches)){
  const site=sites.find(s=>s.id===id), [x,z]=church.anchor;
  assert.equal(site.metricBuilding,true,id);
  assert.equal(site.at(church.steps[0].year-1),null,id);
  assert.equal(site.at(2026),'representative',id);
  assert.equal(descriptions[id].name,church.label,id);
  const main=pilgrimageChurchScene(id,'representative'), proxy=pilgrimageChurchScene(id,'distant');
  assert.ok(tri(proxy)<tri(main),id+' proxy');
  triangles+=tri(main);
  for(const phase of church.steps.map(s=>s.name)){
    const scene=pilgrimageChurchScene(id,phase);
    const b=new Box3().setFromObject(scene);
    assert.ok(Math.abs(b.min.y)<.001,id+' origin');
    assert.ok(Number.isFinite(scene.userData.baseY),id+' grade');
    const coords=church.polygons.flat();
    assert.ok(b.min.x+x>=Math.min(...coords.map(p=>p[0]))-3 && b.max.x+x<=Math.max(...coords.map(p=>p[0]))+3,id+' footprint x');
    assert.ok(b.min.z+z>=Math.min(...coords.map(p=>p[1]))-3 && b.max.z+z<=Math.max(...coords.map(p=>p[1]))+3,id+' footprint z');
    scene.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),id+' vertices');});
  }
}
for(const way of [106249447,166965387,612045244,290677052,280346237])assert.ok(duplicateFootprints.has(way));
console.log('Nine pilgrimage sites registered, dated, grounded, bounded and optimized: '+triangles+' combined near triangles');
