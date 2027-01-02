import { createWalker } from '../src/core/camera/walker.js';
import assert from 'node:assert/strict';
import { LinearMipmapLinearFilter, Raycaster, Vector3 } from 'three';
import { createCityscape, flatRoofUV, pitchedRoofUV } from '../src/models/cityscape.js';
import { createCityLandmarks } from '../src/models/city-landmarks.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readFile } from 'node:fs/promises';
import { plaqueSpecs } from '../src/models/jaffa-signs.js';
import { gates } from '../src/models/old-city-sites.js';
import { modernTerrainHeight, terrainHeight } from '../src/core/background.js';
import { cityHeight } from '../src/models/site-plan.js';
import { streets } from '../src/models/street-signs.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { calendar, stageAt } from '../src/core/calendar.js';
import index from '../src/models/catalog/index.json' with { type: 'json' };

const lines = [];
const context = {
  fillRect() {},
  fillText(text) {
    lines.push(text);
  },
  putImageData() {},
  getImageData: () => ({ data: [] }),
  createLinearGradient: () => ({ addColorStop() {} }),
};
globalThis.document = { createElement: () => ({ getContext: () => context }) };
// A quad's triangles agree on shared UVs regardless of triangle winding.
const aRoof = [12, 15, 8], bRoof = [18.4, 15, 8], cRoof = [18.4, 15, 14.4], dRoof = [12, 15, 14.4];
const uvA = flatRoofUV([aRoof, bRoof, cRoof]), uvB = flatRoofUV([aRoof, cRoof, dRoof]);
assert.deepEqual(uvA.slice(0, 2), uvB.slice(0, 2));
assert.deepEqual(uvA.slice(4, 6), uvB.slice(2, 4));
assert.ok(Math.abs(uvA[2] - uvA[0] - 2) < 1e-10, 'Flat UV scale is measured in world metres');
// A pitched tile is aligned to the physical eave and scaled along the slope.
const aEave = [0, 8, 0], bEave = [7.2, 8, 0], peak = [3.6, 11, 4];
const uv = pitchedRoofUV([aEave, bEave, peak], aEave, bEave, peak);
assert.deepEqual(uv.slice(0, 2), [0, 0]);
assert.ok(Math.abs(uv[2] - 3) < 1e-10 && Math.abs(uv[3]) < 1e-10);
assert.ok(Math.abs(uv[4] - 1.5) < 1e-10 && Math.abs(uv[5] - 5 / 2.4) < 1e-10);
assert.deepEqual(pitchedRoofUV([aEave, peak, bEave], aEave, bEave, peak), [...uv.slice(0, 2), ...uv.slice(4, 6), ...uv.slice(2, 4)]);
const clearings = calendar(index.models).filter((s) => s.at(2026) && s.span < 100);
const detail = createDetailLevels(), cellPreviews = [];
const testedDetail = {
  ...detail,
  add(parent, anchor, variants) {
    if (variants[0][0] === 190) cellPreviews.push({ anchor, build: variants[0][1] });
    detail.add(parent, anchor, variants);
  },
};
const steps = createCityscape(createModelBuilder(), testedDetail, clearings);
let result;
do {
  result = steps.next();
} while (!result.done);
const { group, setModern } = result.value;
// Inspect real near-cell mesh buffers, not just the projection helpers.
// Roofs must occupy their own batches and use metric coordinates.
const roofMeshes = new Map();
for (const { build } of cellPreviews.sort((a, b) =>
  Math.hypot(a.anchor[0] + 260, a.anchor[2] - 160) - Math.hypot(b.anchor[0] + 260, b.anchor[2] - 160))) {
  const cell = build();
  cell.traverse(o => {
    if (o.isMesh && ['Flat roof paving', 'Pitched roof tiles'].includes(o.material.name))
      roofMeshes.set(o.material.name, o);
  });
  if (roofMeshes.size === 2) break;
}
assert.equal(roofMeshes.size, 2, 'Expected near-cell flat and pitched roof meshes');
const flatMesh = roofMeshes.get('Flat roof paving');
assert.equal(flatMesh.material.map.name, 'ground');
for (let i = 0; i < flatMesh.geometry.attributes.position.count; i++) {
  const { position, uv } = flatMesh.geometry.attributes;
  assert.ok(Math.abs(uv.getX(i) - position.getX(i) / 3.2) < 0.001);
  assert.ok(Math.abs(uv.getY(i) - position.getZ(i) / 3.2) < 0.001);
}
const slopedMesh = roofMeshes.get('Pitched roof tiles');
assert.equal(slopedMesh.material.map.name, 'roof-tile');
for (let i = 0; i < slopedMesh.geometry.attributes.position.count; i += 3) {
  const { position, uv } = slopedMesh.geometry.attributes;
  const vertices = [i, i + 1, i + 2];
  const eave = vertices.filter(j => Math.abs(uv.getY(j)) < 0.0001);
  assert.equal(eave.length, 2);
  const [a, b] = eave;
  const width = Math.hypot(position.getX(b) - position.getX(a), position.getZ(b) - position.getZ(a));
  assert.ok(Math.abs(Math.abs(uv.getX(b) - uv.getX(a)) * 2.4 - width) < 0.001);
}

group.visible = true;
group.updateMatrixWorld(true);
assert.deepEqual(
  lines.filter(text => !Object.values(plaqueSpecs).some(spec => spec.lines.includes(text))),
  streets.flatMap((s) => s.slice(0, 3)),
);
for (const year of [2010, 2011, 2018, 2025, 2026, 1917, 2026]) {
  setModern(['streets', 'modern'].includes(stageAt(year)));
  const names = [];
  group.traverseVisible((o) => names.push(o.name));
  for (const [, , name, anchors] of streets)
    assert.equal(names.filter((n) => n === name).length, year >= 2011 ? anchors.length : 0, name);
  assert.equal(names.includes('Modern carriageways and paving'), year >= 2011);
  assert.equal(names.includes('Southern Wall archaeological garden shade pavilion'), year >= 2011);
  for (const id of [...Object.keys(gates), 'holy-sepulchre', 'al-kas'])
    assert.equal(names.includes(id), year >= 2011, id);
}
const streetscape = group.getObjectByName('Modern carriageways and paving');
const streetTops = streetscape.children.filter(mesh => mesh.name !== 'curb');
const down = new Vector3(0, -1, 0);
function pavingAt(x, z, expected) {
  const hits = new Raycaster(new Vector3(x, 200, z), down).intersectObjects(streetTops);
  assert.equal(hits.length, expected === null ? 0 : 1, `Paving layers at ${x}, ${z}`);
  if (!hits.length) return;
  if (expected) assert.equal(hits[0].object.name, expected, `Surface at ${x}, ${z}`);
  assert.ok(hits[0].point.y > modernTerrainHeight(x, z), 'Paving has clearance over the terrain');
  return hits[0].point.y;
}
pavingAt(-594.01, -471.19); // Previously two almost coplanar path triangles.
pavingAt(-535.01, -479); // Route and plaza used to cross one another here.
pavingAt(-550, -461, 'court');
pavingAt(-739.2, 112.9, 'setts');
pavingAt(-591, -465.4, 'paint');
pavingAt(-162.7, 320.9, 'asphalt');
pavingAt(-56, -33, null); // Temple Mount deck owns this surface.
pavingAt(-240, 155, null); // Upper Western Wall court owns this surface.

for (const [center, lane] of [
  [[-611.2, -464.31], [[-620.3, -464.25], [-610.9, -475.4], [-599.3, -464.5], [-610.4, -452]]],
  [[435, 423], [[445, 422.6], [435, 433.2], [424.42, 424.1], [435, 413.1]]],
]) {
  pavingAt(...center, 'island');
  for (const point of lane) pavingAt(...point, 'asphalt');
}
const west = pavingAt(424.42, 424.1, 'asphalt');
const east = pavingAt(445, 422.6, 'asphalt');
assert.ok(Math.abs(east - west) < 2, 'Jericho circulating lane follows the graded junction');
assert.ok(Math.abs(terrainHeight(445, 422.6) - terrainHeight(424.42, 424.1)) > 15, 'Earlier hillside remains steep');
assert.equal(streetscape.getObjectByName('setts').material.map.minFilter, LinearMipmapLinearFilter);
assert.ok(streetscape.getObjectByName('setts').material.map.anisotropy >= 8);
const walker = createWalker(group);
const meshes = [];
group.traverseVisible((o) => {
  if (o.isMesh) meshes.push(o);
});
for (const [id, [x, z, a, , depth]] of Object.entries(gates)) {
  const at = (side, v) => [
    x + v * Math.sin(a) + side * Math.cos(a),
    z + v * Math.cos(a) - side * Math.sin(a),
  ];
  function test(side, from, to) {
    const [u, v] = at(side, from),
      [p, q] = at(side, to);
    const origin = new Vector3(u, cityHeight(u, v) + 1.7, v);
    const delta = new Vector3(p, cityHeight(p, q) + 1.7, q).sub(origin);
    const length = delta.length();
    const hit = new Raycaster(origin, delta.normalize(), 0, length).intersectObjects(meshes)[0];
    assert.ok(!hit, id + ' blocked at offset ' + side);
  }
  for (const side of [-0.65, 0, 0.65]) test(side, 2, id === 'jaffa-gate' ? -5 : -depth - 0.2);
  const [u, v] = at(0, 2);
  let eye = walker.place(new Vector3(u, cityHeight(u, v) + 2.1, v));
  const distance = id === 'jaffa-gate' ? 7 : depth + 3;
  const keys = new Set(['KeyW']);
  for (let i = 0; i < Math.ceil((distance * 60) / 9); i++) eye = walker.step(keys, a, 1 / 60);
  const progress = (u - eye.x) * Math.sin(a) + (v - eye.z) * Math.cos(a);
  assert.ok(progress > distance - 1.5, id + ' passage obstructed');
  assert.ok(Math.abs(eye.y - cityHeight(eye.x, eye.z) - 1.9) < 0.65, id + ' lost floor');
  if (id === 'jaffa-gate') {
    for (let i = 0; i < 48; i++) eye = walker.step(keys, a + Math.PI / 2, 1 / 60);
    assert.ok((eye.x - x) * Math.cos(a) - (eye.z - z) * Math.sin(a) < -6, 'Jaffa side exit');
  }
}
const { hurva, prepareHurva } = createCityLandmarks(createModelBuilder(), {
  loadAsync: async url => new GLTFLoader().register(() => ({ name: 'geometry-only', loadTexture: () => Promise.resolve(null) })).parseAsync(Uint8Array.from(await readFile(new URL(url))).buffer, ''),
});
await prepareHurva();
const synagogue = hurva.children[1];
group.add(synagogue);
group.updateMatrixWorld(true);
const approach = synagogue.localToWorld(new Vector3(22, -1.95, 9.08));
let eye = walker.place(approach);
for (let i = 0; i < 70; i++) eye = walker.step(new Set(['KeyW']), Math.PI / 2 + synagogue.rotation.y, 1 / 60);
const landing = synagogue.worldToLocal(eye);
assert.ok(landing.x < 13.3 && landing.y > 1.7 && landing.y < 2, 'Hurva terrace stair ascent');
walker.free();
console.log('2011–2026 roads, paving seams, roundabouts, gate crossings, mapped signs and visibility passed');
