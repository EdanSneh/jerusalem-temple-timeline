import assert from 'node:assert/strict';
import { Box3, Vector3, Raycaster } from 'three';
import { hezekiahPoolScene } from '../scripts/hezekiah-pool.mjs';
import { hezekiahPoolSite, hezekiahPoolOutline } from '../src/data/hezekiah-pool.js';
import { footprints } from '../src/data/jerusalem-2026.js';
import { pointsFrom, inside } from '../src/models/site-plan.js';
import { placements } from '../src/data/landmark-years.js';
import { periodAt } from '../src/core/periods.js';
const id='hezekiah-pool', site=placements.find(p=>p.id===id);
assert.deepEqual([site.x,site.z],[hezekiahPoolSite.x,hezekiahPoolSite.z]);
assert.deepEqual(site.clearing,[0,0],'surrounding buildings must be retained');
const model=hezekiahPoolScene('representative');
model.updateMatrixWorld(true);
const bounds=new Box3().setFromObject(model), size=bounds.getSize(new Vector3());
assert.ok(size.x>44 && size.x<47 && size.z>73 && size.z<76,'measured irregular footprint');
const nearby=footprints.map(([id,, ,flat])=>[id,pointsFrom(flat)]).filter(([,p])=>p.some(([x,z])=>x>-690&&x<-615&&z>10&&z<115));
for(const mesh of model.children) {
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+site.x,z=p.getZ(i)+site.z;
    assert.ok(inside(x,z,hezekiahPoolOutline),'model must not project past the OSM basin');
    for(const [id,b] of nearby)assert.ok(!inside(x,z,b),'pool crosses mapped building '+id);
  }
}
const center=new Raycaster(new Vector3(0,100,0),new Vector3(0,-1,0)).intersectObject(model,true)[0];
assert.ok(center && center.object.material.name==='Dry gravel basin','visible dry basin, not a solid roof');
assert.equal(periodAt(1967).name,'Israel');
assert.equal(periodAt(2026).name,'Israel');
assert.equal(periodAt(1966).name,'Israel (west) · Jordan (east)');
console.log('Mapped pool registration, 75×46m shape, positive-area clearance, retained neighbors, visible basin and Israel period label passed');
