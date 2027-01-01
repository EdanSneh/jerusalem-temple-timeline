import { descriptions } from '../src/data/site-descriptions.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Scene } from 'three';
import { pick, references } from '../src/core/inspection.js';

const scene = new Scene();
const camera = new PerspectiveCamera();
const center = { x: 0, y: 0 };
const compound = new Group();
compound.userData.landmark = 'temple-mount';
const shrine = new Group();
shrine.userData.landmark = 'dome-of-the-rock';
compound.add(shrine);
scene.add(compound);
const building = new Mesh(new BoxGeometry());
building.position.z = -6;
shrine.add(building);
const front = new Mesh(new BoxGeometry().toNonIndexed());
front.position.z = -3;
scene.add(front);
scene.updateMatrixWorld();
assert.equal(pick(scene, camera, center), undefined, 'A foreground surface blocks selection');
front.visible = false;
assert.equal(pick(scene, camera, center), shrine);
compound.visible = false;
assert.equal(pick(scene, camera, center), undefined);
front.visible = true;
front.geometry.userData.buildings = [{ id: 1, start: 0, end: 12 }, { id: 2, start: 12, end: 36 }];
assert.equal(pick(scene, camera, center).id, 2);

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const { models } = json('src/models/catalog/index.json');
assert.deepEqual(Object.keys(descriptions).sort(), Object.keys(models).sort());
const cache = new Map();
for (const [id, model] of Object.entries(models)) {
  const { name, description } = descriptions[id];
  assert.ok(name.trim() && description.trim() && name !== description, id);
  const refs = references(model, 'representative');
  assert.ok(refs.length, id);
  for (const ref of refs) {
    const [century, index] = ref.split(':');
    if (!cache.has(century)) cache.set(century, json('research/historical-facts/' + century + '.json'));
    const row = cache.get(century)[Number(index) - 1];
    assert.ok(row.information && Number.isFinite(row.startYear) && Number.isFinite(row.endYear), ref);
  }
}
console.log('Inspection occlusion, nested groups, footprints and all catalogue fact references passed');
