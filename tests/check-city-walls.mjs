import assert from 'node:assert/strict';
import { Matrix4, Vector3, Raycaster } from 'three';
import { wallPeriods, wallPeriodAt, wallsAt } from '../src/data/city-walls.js';
import { createHistoricalWalls } from '../src/models/historical-city-walls.js';
import { createDetailLevels } from '../src/core/detail.js';
const { group, setYear } = createHistoricalWalls(() => 0);
const visible = name => group.children.find(child => child.name === name && child.visible);
function coreHeight(name) {
  const mesh = visible(name).getObjectByName('Masonry core');
  const matrix = new Matrix4();
  mesh.getMatrixAt(0, matrix);
  return new Vector3().setFromMatrixScale(matrix).y;
}
assert.deepEqual(wallPeriods.map(([year]) => year), wallPeriods.map(([year]) => year).sort((a,b) => a-b));
assert.equal(wallPeriodAt(-1800)[1], 'Gihon passage');
assert.equal(wallPeriodAt(66)[1], 'Third Wall completed');
assert.ok(wallsAt(-725).some(route => route.name === 'Broad Wall'));
setYear(-725);
assert.ok(visible('Broad Wall'));
assert.ok(visible('Western Hill').userData.proposed);
setYear(-586);
assert.ok(!visible('Broad Wall'));
const remnantName = 'Eastern slope · surviving masonry';
assert.ok(visible(remnantName).userData.remnant);
assert.ok(!visible(remnantName).getObjectByName('Wall crown'));
assert.ok(visible('Western Hill · ruins').userData.ruined);
assert.ok(visible('Western Hill · ruins').getObjectByName('Illustrative rubble').count > 0);
assert.ok(visible('Western Hill · ruins').getObjectByName('Masonry core').count <
  group.children.find(child=>child.name==='Western Hill').getObjectByName('Masonry core').count);
for (const year of [-586,-445,-332,-151]) {
  setYear(year);
  assert.ok(group.children.filter(child=>child.visible).every(child=>child.userData.ruined || child.userData.remnant));
}
setYear(-150);
assert.ok(visible('First Wall') && visible(remnantName) && !visible('Western Hill · ruins'));
setYear(41);
assert.ok(Math.abs(coreHeight('Third Wall') - 1.45) < 1e-6);
assert.ok(!visible('Third Wall').getObjectByName('Wall crown'));
setYear(66);
assert.ok(coreHeight('Third Wall') > 5);
const third = visible('Third Wall');
const thirdCore = third.getObjectByName('Masonry core');
const thirdFace = third.getObjectByName('Masonry faces');
assert.ok(thirdCore.isInstancedMesh && thirdFace.isInstancedMesh);
assert.ok(thirdFace.count > thirdCore.count * 10);
third.updateMatrixWorld(true);
// Probe the inferred route along a slope and across a bend. The masonry core
// cannot leave holes between stones or adjacent subdivisions.
const points = wallsAt(66).find(route => route.name === 'Third Wall').sections[0];
const ray = new Raycaster();
for (let i = 1; i < 3; i++) {
  const [ax,az] = points[i-1], [bx,bz] = points[i];
  for (let k = 0; k <= 40; k++) {
    const t = k/40;
    ray.set(new Vector3(ax+(bx-ax)*t,50,az+(bz-az)*t),new Vector3(0,-1,0));
    assert.ok(ray.intersectObject(thirdCore).length, 'Gap in proposed wall');
  }
}
assert.equal(third.getObjectByName('Wall crown').count, thirdCore.count);
setYear(70);
assert.ok(!visible('Third Wall') && visible('Western remnant'));
setYear(450);
assert.ok(visible('Eudocia’s wall'));
setYear(1033);
assert.ok(!visible('Eudocia’s wall') && visible('Southern defenses'));
setYear(1202);
assert.ok(visible('Saladin’s outer wall') && visible('Southern tower'));
setYear(1218);
assert.ok(visible('Saladin’s outer wall'));
for (const year of [1219,1239,1244,1536]) {
  setYear(year);
  assert.ok(visible('Northern defenses · ruins'));
  assert.ok(visible('Damascus Gate · ruins'));
  assert.ok(!visible('Damascus Gate · partial repair'));
  assert.ok(group.children.filter(child=>child.visible).every(child=>child.userData.ruined || child.userData.remnant));
}
setYear(1241);
assert.ok(visible('Northern defenses · ruins') && visible('Damascus Gate · partial repair').userData.repaired);
assert.ok(!visible('Damascus Gate · ruins'));
setYear(1537);
assert.ok(visible('Ottoman rebuilding') && visible(remnantName) && !visible('Northern defenses · ruins'));
setYear(1541);
assert.ok(visible('Ottoman city walls'));
assert.ok(visible('Ottoman city walls').getObjectByName('Wall crown').count > visible('Ottoman city walls').getObjectByName('Masonry core').count);
setYear(1886);
assert.deepEqual(group.children.filter(child => child.visible).map(child=>child.name),[remnantName]);
setYear(2026);
assert.ok(visible(remnantName));
setYear(-1800);
assert.ok(visible('Gihon passage'));
setYear(-751);
assert.ok(visible('Gihon passage'));
setYear(-750);
assert.ok(!visible('Gihon passage') && visible('Eastern slope'));
// Exercise the browser-equivalent detail path using a minimal texture canvas.
globalThis.document = { createElement: () => ({getContext: () => ({
  fillRect() {}, getImageData: () => ({data: []}), putImageData() {},
})}) };
const detail = createDetailLevels();
const layered = createHistoricalWalls(() => 0, detail);
layered.setYear(-1800);
const gihon = layered.group.children.find(child => child.visible);
const texturedCore = gihon.getObjectByName('Masonry core').material;
assert.ok(texturedCore.map.isTexture);
// Four stone columns and eight courses per tile at the Bronze Age scale,
// regardless of the width and height of any individual wall segment.
assert.equal(texturedCore.map.repeat.x, 1/(2.5*4));
assert.equal(texturedCore.map.repeat.y, 1/8);
const shader = {vertexShader:'#include <uv_vertex>'};
texturedCore.onBeforeCompile(shader);
assert.ok(shader.vertexShader.includes('length(instanceMatrix[0].xyz)'));
assert.ok(shader.vertexShader.includes('MAP_UV * wallFaceMetres'));
assert.ok(!gihon.getObjectByName('Masonry detail'));
const camera = {position:new Vector3(45,10,535)};
detail.update(camera);
assert.ok(gihon.getObjectByName('Masonry detail').visible);
camera.position.set(0,1000,0);
detail.update(camera);
assert.ok(!gihon.getObjectByName('Masonry detail').visible);
assert.ok(gihon.getObjectByName('Masonry core').visible);
console.log('Historical routes change at era boundaries, including foundations, destruction and later mapped fabric.');
