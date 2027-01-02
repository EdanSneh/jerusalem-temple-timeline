import { modelPath } from '../src/models/catalog/path.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { createDetailLevels } from '../src/core/detail.js';
import { createAscension } from '../src/models/ascension-towers.js';
import { createGethsemane } from '../src/models/gethsemane-churches.js';
import { createCityLandmarks } from '../src/models/city-landmarks.js';
import { createCemetery } from '../src/models/mount-of-olives-cemetery.js';
import { createScopus } from '../src/models/mount-scopus.js';
import { createTempleMount } from '../src/models/temple-mount.js';
import { createTemple } from '../src/models/herodian-temple.js';
import { createModernJerusalem } from '../src/scenes/modern-jerusalem.js';
import { createWalker, eyeHeight } from '../src/core/camera/walker.js';
import { createPrayerCourts, prayerY, upperCourtY } from '../src/models/western-wall.js';
import { alignHerodianPoint, createHerodianFrame } from '../src/models/herodian-layout.js';
import { isOnTempleMount } from '../src/models/site-plan.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Scene, Raycaster, Vector3, Mesh, BoxGeometry, MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import index from '../src/models/catalog/index.json' with { type: 'json' };
import { createMapLandmarks } from '../src/core/map-landmarks.js';
import { createLandmarkTransition } from '../src/transitions/landmarks.js';
import { terrainHeight } from '../src/core/background.js';
import { chapters } from '../src/core/calendar.js';
import { romanStreets, routeLength } from '../src/data/roman-streets.js';
import { fitStudy } from '../src/core/foundations.js';

// Load real meshes without decoding the embedded PNGs in Node.
const loader = new GLTFLoader().register(() => ({
  name: 'geometry-only',
  loadTexture: () => Promise.resolve(null),
}));
async function load(id) {
  const bytes = await readFile(new URL('../src/models/catalog/' + modelPath(id, index.models[id]), import.meta.url));
  return loader.parseAsync(Uint8Array.from(bytes).buffer, '');
}
const map = await createMapLandmarks(new Scene(), { models: index.models, load });
const years = new Set([
  ...Object.values(chapters),
  ...map.sites.flatMap((s) => s.steps.map((step) => step.year)),
]);
const checked = new Set(),
  results = new Map();
let animations = 0;
for (const year of [...years].sort((a, b) => a - b)) {
  const commit = await map.prepare(year, () => false, true);
  const targets = commit();
  const rest = targets.map((t) => t.group.position.clone());
  if (targets.length) {
    const animation = createLandmarkTransition(targets);
    animation.animate(0.53);
    animation.reset();
    targets.forEach(({ group }, i) =>
      assert.ok(group.position.equals(rest[i]), group.name + ' skipped ' + year),
    );
    for (const t of [0, 0.53, 1.2, animation.duration]) animation.animate(t);
    targets.forEach(({ group, removeFrom }, i) => {
      if (!removeFrom) assert.ok(group.position.equals(rest[i]), group.name + ' end ' + year);
    });
    animation.reset();
    for (const [i, { group, removeFrom }] of targets.entries()) {
      assert.ok(group.position.equals(rest[i]), group.name + ' drift ' + year);
      assert.equal(group.parent, removeFrom ? null : map.root);
      animations++;
    }
  }
  for (const group of map.root.children) {
    if (checked.has(group) && group.name !== 'second-temple') continue;
    checked.add(group);
    const { pads, baseY, height } = group.userData;
    group.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(group);
    const supported =
      group.name === 'jaffa-clock' || (group.name === 'second-temple' && year >= -219 && year < -20);
    if (supported) {
      const anchor = map.root.getObjectByName(group.name === 'jaffa-clock' ? 'jaffa-gate' : 'temple-mount');
      anchor.updateMatrixWorld(true);
      const ray = new Raycaster(new Vector3(group.position.x, 500, group.position.z), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(anchor)[0];
      assert.ok(hit && Math.abs(group.position.y - hit.point.y) < 0.02, group.name + ' support ' + year);
    }
    assert.ok(Number.isFinite(height) && height > 0, group.name);
    assert.ok(Math.abs(bounds.max.y - group.position.y - height) < 0.002, group.name + ' top');
    if (group.userData.metricRoute) {
      assert.equal(pads.length, 0, 'Real streets must not acquire bounding-box foundations');
      assert.equal(group.userData.routeLength, routeLength(romanStreets[group.name].scenes[group.userData.name]));
      results.set(group.name, { id: group.name, year, routeLength: group.userData.routeLength });
      continue;
    }
    for (const { rect, low, floor } of pads) {
      const { minX, maxX, minZ, maxZ } = rect;
      for (let i = 0; i <= 4; i++)
        for (let j = 0; j <= 4; j++) {
          const y = terrainHeight(minX + ((maxX - minX) * i) / 4, minZ + ((maxZ - minZ) * j) / 4);
          assert.ok(y >= low - 0.001 && y <= floor, group.name + ' ' + year + ' ' + [low, y, floor]);
        }
      if (!supported) {
        const ray = new Raycaster(
          new Vector3((minX + maxX) / 2, low - 1, (minZ + maxZ) / 2),
          new Vector3(0, 1, 0),
        );
        const underside = ray.intersectObject(group)[0];
        assert.ok(underside && underside.point.y <= low, group.name + ' foundation ' + year);
      }
      const relief = floor - terrainHeight(minX, minZ);
      if (!results.has(group.name) || results.get(group.name).relief < relief)
        results.set(group.name, {
          id: group.name,
          year,
          relief: +relief.toFixed(1),
          height: +height.toFixed(1),
          baseY: +baseY.toFixed(1),
          y: +group.position.y.toFixed(1),
        });
    }
  }
}
if (process.argv.includes('--report'))
  console.table([...results.values()].sort((a, b) => b.relief - a.relief).slice(0, 25));
console.log(
  checked.size,
  'fitted variants,',
  results.size,
  'catalogue sites,',
  years.size,
  'dates,',
  animations,
  'entrances and exits',
);

// Real Roman roads keep their physical dimensions and orientations rather
// than stretching the catalogue study over a square ground foundation.
const roadsAt = async year => {
  (await map.prepare(year, () => false, false))();
  map.root.updateMatrixWorld(true);
  return ['western-cardo', 'eastern-cardo', 'decumanus'].map(id => map.root.getObjectByName(id));
};
const [westRoman, eastRoman, decumanus] = await roadsAt(135);
const [westSize, eastSize, decSize] = [westRoman, eastRoman, decumanus].map(g => new Box3().setFromObject(g).getSize(new Vector3()));
assert.ok(westSize.z > 500 && westSize.z > westSize.x * 4, 'Roman western Cardo is north-south');
assert.ok(eastSize.z > 730 && eastSize.z > eastSize.x * 2, 'Eastern Cardo follows the north-south valley');
assert.ok(decSize.x > 850 && decSize.x > decSize.z * 1.6, 'Decumanus is east-west');
function roadSurface(model, x, z) {
  const meshes = [];
  model.traverse(mesh => {
    if (mesh.isMesh && ['Flagstone carriageway', 'Portico and raised sidewalk'].includes(mesh.material.name)) meshes.push(mesh);
  });
  return new Raycaster(new Vector3(x, 500, z), new Vector3(0, -1, 0)).intersectObjects(meshes)[0]?.point.y;
}
function crossSection(model, a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const sample = offset => roadSurface(model, center[0] - dz / length * offset, center[1] + dx / length * offset);
  for (const side of [-1, 1]) {
    assert.ok(Number.isFinite(sample(side * (width / 2 - 0.2))), model.name + ' inner edge');
    assert.equal(sample(side * (width / 2 + 0.6)), undefined, model.name + ' outer edge');
  }
}
crossSection(westRoman, [-479, -227], [-473, -171], 22.5);
crossSection(eastRoman, [-225, 160], [-214, 220], 24);
crossSection(decumanus, [-654, 112], [-597, 108], 11);
const crossingEast = roadSurface(eastRoman, -236, 84);
const crossingDec = roadSurface(decumanus, -236, 81);
assert.ok(crossingDec - crossingEast > 6.8 && crossingDec - crossingEast < 12,
  'Causeway passes above, not across, the Eastern Cardo: ' + [crossingDec, crossingEast]);
for (const model of [westRoman, eastRoman, decumanus]) {
  const data = romanStreets[model.name];
  for (const [x, z] of data.scenes.representative.slice(1, -1)) {
    const y = roadSurface(model, x, z);
    assert.ok(Number.isFinite(y) && y >= terrainHeight(x, z) - 0.02,
      model.name + ' continuous road contact ' + [x, z, y]);
  }
}
const [westByzantine] = await roadsAt(543);
assert.equal(westByzantine.userData.name, 'byzantine');
assert.ok(westByzantine.userData.routeLength - westRoman.userData.routeLength > 390);
assert.ok(new Box3().setFromObject(westByzantine).max.z > 495);
await roadsAt(638).then(models => assert.ok(models.every(g => !g), 'Do not leave full Roman-width reconstruction visible in later period'));
// Optional yaw applies to fitted geometry independently of the metric roads.
const source = new Scene();
source.add(new Mesh(new BoxGeometry(2, 1, 10)));
const sampleSite = { id: 'dummy', x: -900, z: -900, heading: Math.PI / 2 };
const fitted = fitStudy(source, sampleSite, 'street', 135, 1, 1, new MeshStandardMaterial());
const rotated = fitted.pads[0].rect;
assert.ok(Math.abs(rotated.maxX - rotated.minX - 10) < 1e-5 && Math.abs(rotated.maxZ - rotated.minZ - 2) < 1e-5);
console.log('Roman and Byzantine road lengths, orientation, measured widths, grade separation and optional yaw passed');

// Jump across both construction dates. The roof and tower must move as one.
(await map.prepare(-18, () => false, false))();
const jump = createLandmarkTransition((await map.prepare(1910, () => false, false))());
const gate = map.root.getObjectByName('jaffa-gate');
const clock = map.root.getObjectByName('jaffa-clock');
const offset = clock.position.clone().sub(gate.position);
for (const t of [0, 0.4, 1.1, jump.duration]) {
  jump.animate(t);
  assert.ok(clock.position.clone().sub(gate.position).distanceTo(offset) < 1e-6);
}
jump.reset();

// Geometry-only stand-in for the canvas used by native masonry textures.
const context = {
  fillRect() {},
  beginPath() {},
  ellipse() {},
  fill() {},
  putImageData() {},
  getImageData: () => ({ data: [] }),
  createLinearGradient: () => ({ addColorStop() {} }),
};
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const builder = createModelBuilder(),
  detail = createDetailLevels();
const nativeLoader = {
  loadAsync: async url => loader.parseAsync((await readFile(new URL(url))).buffer, ''),
};
const { russian, augusta, prepareRussian, prepareAugusta } = createAscension(detail, nativeLoader);
await Promise.all([prepareRussian(), prepareRussian(), prepareAugusta()]);
assert.deepEqual(russian.children.map(model => model.name), ['representative', 'distant']);
const { magdalene, basilica, prepareMagdalene, prepareBasilica } = createGethsemane(detail, nativeLoader);
await Promise.all([prepareMagdalene(), prepareBasilica()]);
const { dormition, hurva, setHurvaYear, scopus, prepareDormition, prepareWaterTower, prepareHurva } = createCityLandmarks(builder, nativeLoader);
await Promise.all([prepareDormition(), prepareWaterTower(), prepareHurva()]);
const { cemetery, prepareCemetery } = createCemetery(detail, nativeLoader);
await prepareCemetery();
const { estate, prepareScopus } = createScopus(detail, nativeLoader);
await prepareScopus();
const { group: platform } = await createTempleMount(builder, detail, nativeLoader);
const plaza = await createPrayerCourts(nativeLoader);
const temple = await createTemple(nativeLoader);
const frame = createHerodianFrame();
frame.add(temple.enclosures);
const nativeSites = new Set();
function contact(id, model, x, z, level = terrainHeight(x, z)) {
  model.updateMatrixWorld(true);
  const hit = (dir) =>
    new Raycaster(new Vector3(x, -dir * 500, z), new Vector3(0, dir, 0)).intersectObject(model)[0]?.point.y;
  const bottom = hit(1),
    top = hit(-1);
  assert.ok(bottom <= level + 0.1 && top >= level - 0.1, id + ' ' + [x, z, bottom, level, top]);
  nativeSites.add(id);
}
const [near, far] = russian.children;
const camera = { position: near.position.clone() };
detail.update(camera);
assert.ok(near.visible && !far.visible);
camera.position.x += 500;
detail.update(camera);
assert.ok(!near.visible && far.visible);
for (const model of russian.children) contact('russian-ascension', model, 1075, -123);
contact('augusta-victoria', augusta, 1233, -1050);
contact('mary-magdalene', magdalene, 453, -126);
contact('all-nations', basilica, 353, -169);
contact('dormition', dormition, -606, 628);
const [originalHurva, rebuiltHurva] = hurva.children;
for (const year of [1917, 2010, 2026, 1935, 2011]) {
  setHurvaYear(year);
  assert.equal(originalHurva.visible, year < 2010);
  assert.equal(rebuiltHurva.visible, year >= 2010);
}
contact('hurva', originalHurva, -431, 265);
contact('hurva', rebuiltHurva, -431, 265);
const roof = new Box3().setFromObject(rebuiltHurva);
assert.ok(Math.abs(roof.max.y - rebuiltHurva.position.y - 24) < 0.2, 'Hurva dome height');
contact('scopus-water-tower', scopus, 980, -1563);
contact('hebrew-university', estate, 777, -1524);
contact('olives-cemetery', cemetery, 487, 154.2);
contact('western-plaza', plaza, -175, 125, prayerY);
// Follow the open aisle from the outer plaza and climb back to the landing.
const modern = await createModernJerusalem(builder, nativeLoader);
const walker = createWalker(modern);
function walk(x, z, yaw, frames, level) {
  let eye = walker.place(new Vector3(x, prayerY + eyeHeight + 0.05, z));
  const keys = new Set(['KeyW']);
  for (let i = 0; i < frames; i++) eye = walker.step(keys, yaw, 1 / 30);
  assert.ok(Math.abs(eye.y - eyeHeight - level) < 0.1, 'Unexpected level at ' + eye.toArray());
  return eye;
}
const atWall = walk(-207, 133, -1.397, 265, prayerY);
assert.ok(atWall.x > -141 && atWall.x < -139, 'Walk through the gate up to the masonry');
walk(-207, 140, 1.38, 59, upperCourtY);
walk(-200, 151, -1.75, 130, prayerY); // The bridge railing guards the excavation.
walker.free();

// A ray across the first Stoa column must meet the shaft immediately above
// the base collar, before reaching the next column.
const stoa = temple.enclosures.children.find(pivot => pivot.userData.landmark === 'royal-stoa');
frame.updateMatrixWorld(true);
for (const [z, height] of [[205, 10.5], [212.8, 15.4], [225.3, 15.4]]) {
  for (const y of [1.4 + 0.8, 1.4 + height - 0.8]) {
    const origin = new Vector3(...alignHerodianPoint([-127.6, y, z]));
    const target = new Vector3(...alignHerodianPoint([-126, y, z]));
    const ray = new Raycaster(origin, target.sub(origin).normalize(), 0, 1.6);
    assert.ok(ray.intersectObject(stoa).length, 'Stoa shaft meets collar at ' + [y, z]);
  }
}
contact('western-wall', platform, -138, 125);
contact('southern-wall', platform, 0, 193);
for (const x of [-129, -3, 123]) {
  const [east, , south] = alignHerodianPoint([x, 0, 219]);
  assert.ok(isOnTempleMount(east, south));
  contact('royal-stoa', frame, east, south, 0.057);
}
for (const { id } of map.sites) assert.ok(results.has(id) || nativeSites.has(id), id);
console.log(nativeSites.size, 'native sites sampled,', map.sites.length, 'site groups covered');
