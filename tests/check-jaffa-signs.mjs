import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { buildSites } from '../src/models/old-city-sites.js';
import { historicalJaffaPlaques, plaqueSpecs } from '../src/models/jaffa-signs.js';
const context = {fillRect(){},fillText(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>context})};
const city=new THREE.Group();
buildSites(city,createModelBuilder());
city.updateMatrixWorld(true);
const gate=city.getObjectByName('jaffa-gate'), plaques=gate.getObjectByName('Historic Jaffa Gate plaques');
assert.equal(plaques.children.length,4);
assert.deepEqual(plaqueSpecs.bezalel.lines.slice(0,3),['JAFFA GATE','باب الخليل','שער יפו']);
assert.deepEqual(plaqueSpecs.jordanian.lines,['ميدان عمر بن الخطاب','OMAR IBN EL-KHATTAB SQ.']);
assert.deepEqual(plaqueSpecs.hebrew.lines,['ככר עמר אבן כ׳טאב']);
for(const panel of plaques.children){
  const normal = panel.getWorldQuaternion(new THREE.Quaternion());
  const n=new THREE.Vector3(0,0,1).applyQuaternion(normal);
  const center=panel.getWorldPosition(new THREE.Vector3());
  const ray=new THREE.Raycaster(center.clone().addScaledVector(n,.04),n.clone().negate(),0,.09);
  const hits=ray.intersectObjects(gate.children.filter(o=>o!==plaques),true);
  assert.ok(hits.length,panel.name+' must be physically attached to gate masonry');
}
const old=new THREE.Group();
const wall=new THREE.Mesh(new THREE.BoxGeometry(25,14,8),new THREE.MeshStandardMaterial());
wall.position.y=7;old.add(wall);
for(const [year,count] of [[1915,0],[1923,2],[1965,2],[1966,3],[1968,4],[2010,4],[1921,0]]){
  const set=historicalJaffaPlaques(old,year);
  assert.equal(set.children.filter(p=>p.visible).length,count);
}
console.log('Historic Jaffa Gate inscriptions, physical mounts, and dates passed');
