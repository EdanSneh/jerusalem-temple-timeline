import assert from 'node:assert/strict';
import { Box3, Raycaster, Vector3 } from 'three';
import { towerOfDavidScene } from '../scripts/tower-of-david.mjs';
import { calendar } from '../src/core/calendar.js';
import index from '../src/models/catalog/index.json' with { type: 'json' };

const site = calendar(index.models).find(s => s.id === 'tower-of-david');
for (const [year, name] of [[-37,'herodian'], [70,'roman'], [1099,'medieval'], [1239,'ruins'], [1240,'medieval'], [1260,'ruins'], [1310,'mamluk'], [1537,'ottoman'], [1654,'ottoman'], [1655,'representative']]) {
  assert.equal(site.at(year),name,year);
}
const modern=towerOfDavidScene('representative');
const before=towerOfDavidScene('ottoman');
for(const scene of [modern,before])scene.updateMatrixWorld(true);
const bounds=new Box3().setFromObject(modern);
assert.ok(bounds.max.x - bounds.min.x > 70 && bounds.max.z-bounds.min.z > 90, 'metric footprint');
assert.ok(bounds.max.y-new Box3().setFromObject(before).max.y>10,'minaret appears only in later scene');
const ray=(x,y,z,dx,dy,dz,distance=60)=>new Raycaster(
  new Vector3(x-site.x,y,z-site.z),
  new Vector3(dx,dy,dz).normalize(),0,distance).intersectObject(modern,true);
const center=ray(-804,50,190,0,-1,0)[0];
assert.ok(center && center.point.y<4,'courtyard is open, not covered by a large roof');
// Gate passage must have an open mouth, and both sides must have continuous
// load-bearing masonry up to their roof line.
const a=[-784,147],b=[-768,161],d=Math.hypot(16,14);
const dx=16/d,dz=14/d,c=[a[0]+16*.54,a[1]+14*.54];
for(const offset of [-3.05,0,3.05]){
  const x=c[0]+dx*offset+dz*3,z=c[1]+dz*offset-dx*3;
  const result=ray(x,4,z,-dz,0,dx,8);
  if(offset)assert.ok(result.length,'gate pier is attached');
  else assert.equal(result.length,0,'gate opening is not a solid wall');
}
// Individual inner arcade roofs are bonded at their structural bearing edges.
assert.ok(ray(-832,7.8,175,1,0,0,5).length, 'west arcade rear bearing');
assert.ok(ray(-807,8.05,225,0,0,-1,5).length,'south arcade rear bearing');
console.log('Citadel historical scene selection, metric footprint, open courtyard, attached gate piers, clear passage and arcade roof bearings passed');
