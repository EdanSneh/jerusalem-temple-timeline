import assert from 'node:assert/strict';
import { Group, Box3, Vector3, Raycaster } from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { modernTerrainHeight, terrainHeight } from '../src/core/background.js';
import { createWalker } from '../src/core/camera/walker.js';
import { parvisWays, parvisFloor, mosqueMinaret } from '../src/data/holy-sepulchre-parvis.js';
import { buildHolySepulchreParvis, parvisApproach } from '../src/models/holy-sepulchre-parvis.js';

const parent = new Group();
const {church,mosque,south,court} = buildHolySepulchreParvis(parent,createModelBuilder());
parent.updateMatrixWorld(true);
assert.equal(church.userData.landmark,'holy-sepulchre');
assert.equal(mosque.userData.landmark,'omar');
assert.equal(south.userData.landmark,'gethsemane-metochion');
const bounds = new Box3().setFromObject(mosque);
assert.ok(Math.abs(bounds.max.y - parvisFloor - 15)<.15,'Square minaret is physically 15 m high');
assert.ok(bounds.min.x < -605 && bounds.max.x > -576 && bounds.max.x < -574,'Mosque follows actual 30m plan, not 14m mosque proxy');
assert.ok(bounds.min.z < -26 && bounds.max.z > -9,'Mapped mosque depth retained');
const minaretHit = new Raycaster(new Vector3(...[mosqueMinaret[0],100,mosqueMinaret[1]]),new Vector3(0,-1,0)).intersectObject(mosque,true)[0];
assert.ok(minaretHit && Math.abs(minaretHit.point.y-parvisFloor-15)<.2,'Minaret over mapped tower location');
assert.equal(parvisWays[612045223].length,19,'Measured courtyard outline');

for(const [x,z] of [[-575.5,-41.5],[-575,-48],[-577,-52],[-580,-58],[-570,-45],[-578,-38]]) {
  const hit=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0)).intersectObject(court,true)[0];
  assert.ok(hit && Math.abs(hit.point.y-parvisFloor)<.035,'Continuous courtyard paving at '+x+','+z);
  assert.ok(modernTerrainHeight(x,z)<parvisFloor,'Modern terrain below pavement');
  const from=new Vector3(x,parvisFloor+1.7,z);
  const obstruction=new Raycaster(from,new Vector3(1,0,0),0,.6).intersectObjects([church,mosque,south],true);
  assert.equal(obstruction.length,0,'Standing room on courtyard');
}
assert.ok(terrainHeight(-575,-48)>modernTerrainHeight(-575,-48),'Modern grade does not change the earlier timeline');

const doorWest = church.localToWorld(new Vector3(-3.05,1.7,2));
const doorEast = church.localToWorld(new Vector3(3.05,1.7,2));
const forward = new Vector3(-Math.sin(church.rotation.y),0,-Math.cos(church.rotation.y));
assert.equal(new Raycaster(doorWest,forward,0,3.5).intersectObject(church,true).length,0,'Left doorway actually has an open threshold');
assert.ok(new Raycaster(doorEast,forward,0,3.5).intersectObject(church,true).length,'East doorway remains masonry-blocked');
const walker=createWalker(parent);
const keys=new Set(['KeyW']);
let eye=walker.place(new Vector3(-577,parvisFloor+1.725,-40));
for(let i=0;i<41;i++)eye=walker.step(keys,Math.PI,1/60);
assert.ok(eye.z>-35.8 && eye.y>parvisFloor+1.95,'Walker climbs documented southern entrance steps: '+eye.toArray());
walker.free();
for(const id of ['holy-sepulchre','omar']) {
  const camera=parvisApproach(id);
  assert.ok(camera.position[1]>parvisFloor+1.7);
}
console.log('Measured parvis, paved ground, open church doorway, blocked east aperture, walkable entrance steps and 15m square minaret passed');
