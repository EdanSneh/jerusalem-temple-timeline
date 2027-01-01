import { createWalker } from '../src/core/walker.js';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { createCityscape } from '../src/models/cityscape.js';
import { rebuiltHurva } from '../src/models/hurva.js';
import { gates } from '../src/models/old-city-sites.js';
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
const clearings = calendar(index.models).filter((s) => s.at(2026) && s.span < 100);
const steps = createCityscape(createModelBuilder(), createDetailLevels(), clearings);
let result;
do {
  result = steps.next();
} while (!result.done);
const { group, setModern } = result.value;
group.visible = true;
group.updateMatrixWorld(true);
assert.deepEqual(
  lines,
  streets.flatMap((s) => s.slice(0, 3)),
);
for (const year of [2010, 2011, 2018, 2025, 2026, 1917, 2026]) {
  setModern(['streets', 'modern'].includes(stageAt(year)));
  const names = [];
  group.traverseVisible((o) => names.push(o.name));
  for (const [, , name, anchors] of streets)
    assert.equal(names.filter((n) => n === name).length, year >= 2011 ? anchors.length : 0, name);
  for (const id of [...Object.keys(gates), 'holy-sepulchre', 'al-kas'])
    assert.equal(names.includes(id), year >= 2011, id);
}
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
const synagogue = rebuiltHurva(createModelBuilder());
group.add(synagogue);
group.updateMatrixWorld(true);
const approach = synagogue.localToWorld(new Vector3(22, -1.95, 9.08));
let eye = walker.place(approach);
for (let i = 0; i < 70; i++) eye = walker.step(new Set(['KeyW']), Math.PI / 2 + synagogue.rotation.y, 1 / 60);
const landing = synagogue.worldToLocal(eye);
assert.ok(landing.x < 13.3 && landing.y > 1.7 && landing.y < 2, 'Hurva terrace stair ascent');
walker.free();
console.log('2011–2026 gate clearances, mapped signs and historical visibility passed');
