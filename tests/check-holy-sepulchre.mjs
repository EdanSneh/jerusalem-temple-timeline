import assert from 'node:assert/strict';
import { Group, Box3, Vector3, Raycaster, PerspectiveCamera } from 'three';
import {createDetailLevels} from '../src/core/detail.js';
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

// A single continuous human walk from the parvis, left doorway, around
// Stone of Anointing into the Rotunda, and back without teleportation.
const indoorWalker=createWalker(parent);
const inWorld=([x,z])=>church.localToWorld(new Vector3(x,1.725,z));
const circuit=[[-3.05,2],[-3.05,-8.3],[-12,-9.5],[-11.5,-16.4],[-15.5,-18.7],[-16,-21.4]];
let indoorEye=indoorWalker.place(inWorld(circuit[0]));
function walkTo(point){
  const target=inWorld(point);
  const distance=Math.hypot(target.x-indoorEye.x,target.z-indoorEye.z);
  // Update the heading as collision response nudges the capsule, like
  // the street walks; the historic church path and tolerance are unchanged.
  for(let i=0;i<Math.ceil(distance/.15)+160;i++){
    const delta=target.clone().sub(indoorEye),d=Math.hypot(delta.x,delta.z);
    if(d<.20)break;
    indoorEye=indoorWalker.step(keys,Math.atan2(-delta.x,-delta.z),Math.min(1/60,d/9));
  }
  assert.ok(indoorEye.distanceTo(target)<.90,'Continuous walk to '+point+' reached '+church.worldToLocal(indoorEye.clone()).toArray());
}
for(const point of circuit.slice(1))walkTo(point);
// The actual shrine threshold leads to the Chapel of the Angel.
for(const point of [[-18.8,-21.4],[-19.4,-21.4],[-16,-21.4]])walkTo(point);
// The west transept also opens into the main nave; the Omphalos is a real obstacle.
for(const point of [[-15.5,-18.7],[-11.5,-16.4],[-9,-19],[-5,-22],[2,-23]])walkTo(point);
for(const point of [[-5,-22],[-9,-19],[-11.5,-16.4],[-12,-9.5],[-3.05,-8.3],[-3.05,2]])walkTo(point);
indoorWalker.free();
const [rx,rz]=[-22.06,-21.43];
const below=church.localToWorld(new Vector3(rx+2,9,rz));
const upward=new Raycaster(below,new Vector3(0,1,0),0,32).intersectObject(church,true)[0];
assert.ok(upward&&upward.point.y-parvisFloor>24,'The Rotunda opens upwards into the actual hollow dome');
// Default exterior camera's forward axis is aimed at the left entry.
const approach=parvisApproach('holy-sepulchre');
const approachWalker=createWalker(parent);
let fromCamera=approachWalker.place(new Vector3(...approach.position));
const headingDelta=new Vector3(...approach.focus).sub(fromCamera);
const cameraHeading=Math.atan2(-headingDelta.x,-headingDelta.z);
const approachDistance=Math.hypot(headingDelta.x,headingDelta.z)+4;
for(let i=0;i<Math.round(approachDistance/.15);i++)fromCamera=approachWalker.step(keys,cameraHeading,1/60);
assert.ok(church.worldToLocal(fromCamera.clone()).z< -2.8,'Forward from the Holy Sepulchre view enters the vestibule');
approachWalker.free();
console.log('Walk through main entrance to Anastasis, Aedicule, Catholicon and back, without roof collision or teleportation, passed');

// Distant native shell is cheap and never carries the high-poly indoor
// geometry. Near demand is distance based, not gaze dependent.
const lodRoot=new Group(), lod=createDetailLevels();
const lodChurch=buildHolySepulchreParvis(lodRoot,createModelBuilder(),lod).church;
const close=lodChurch.getObjectByName('Holy Sepulchre walkable geometry');
const far=lodChurch.getObjectByName('Holy Sepulchre distant silhouette');
let cost=o=>{let triangles=0;o.traverse(mesh=>{if(mesh.isMesh)triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1)});return triangles;};
assert.ok(close&&!close.visible&&far.visible);
assert.ok(cost(far)<cost(close)/8,'Distant church must be substantially cheaper than the walkable interior');
const camera=new PerspectiveCamera();
camera.position.set(-575,parvisFloor+2,-40);lod.update(camera);
assert.ok(close.visible&&!far.visible,'Collision-capable detail appears before entering the church');
camera.position.set(-575,parvisFloor+400,-40);lod.update(camera);
assert.ok(!close.visible&&far.visible,'Distant camera releases expensive interior');
console.log('Native church detail: '+cost(close)+' near tris vs '+cost(far)+' far tris');
