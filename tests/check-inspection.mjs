import { descriptions } from '../src/data/site-descriptions.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Scene } from 'three';
import { calendar } from '../src/core/calendar.js';
import { eventSites, galleryLink, keyboardTarget, pick, references } from '../src/core/inspection.js';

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
assert.equal(pick(scene, camera, center), undefined, 'Ignore old footprint metadata');

// A parked pointer over a house must not hide a centered landmark.
compound.visible = true;
shrine.userData.landmark = 'holy-sepulchre';
assert.equal(keyboardTarget(scene, camera, null), undefined, 'Respect foreground occlusion');
front.position.x = 1;
scene.updateMatrixWorld();
const offset = { x: 0.7, y: 0 };
assert.equal(pick(scene, camera, offset), undefined, 'Unnamed houses have no card');
assert.equal(keyboardTarget(scene, camera, offset), shrine);
assert.equal(keyboardTarget(scene, camera, null), shrine);
compound.visible = false;
assert.equal(keyboardTarget(scene, camera, offset), undefined);
compound.visible = true;
delete front.geometry.userData.buildings;
front.userData.landmark = 'hurva';
assert.equal(keyboardTarget(scene, camera, offset), front, 'A pointed landmark wins');

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const { models } = json('src/models/catalog/index.json');
assert.deepEqual(Object.keys(descriptions).sort(), Object.keys(models).sort());
const sites = calendar(models);
const years = new Set(sites.flatMap(site => site.steps.map(step => step.year)));
const reachable = new Set();
for (const year of years) {
  const ids = eventSites(sites, year);
  assert.equal(new Set(ids).size, ids.length);
  for (const site of sites.filter(site => site.steps.some(step => step.year === year))) {
    assert.ok(ids.includes(site.id), site.id + ' missing from ' + year);
    reachable.add(site.id);
    const phase = site.at(year);
    const model = models[site.id];
    const link = galleryLink(site.id, model, phase);
    if (phase && (Object.hasOwn(model.scenes, phase) || model.mapScenes?.includes(phase))) {
      assert.equal(link, './models.html#' + site.id + '/' + phase);
    } else if (phase) {
      assert.ok(model.losses.some(loss => ['before', 'after'].some(side =>
        loss[side] === phase && link === './models.html#' + site.id + '/' + side + '/' + loss.fact)), link);
    }
  }
}
assert.equal(reachable.size, Object.keys(models).length);
for (const [year, primary] of [
  [-18, 'second-temple'], [326, 'holy-sepulchre'], [691, 'dome-of-the-rock'], [715, 'al-aqsa'],
  [1888, 'mary-magdalene'], [1924, 'all-nations'], [1967, 'western-plaza'], [2010, 'hurva'],
]) assert.equal(eventSites(sites, year)[0], primary);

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
