import { modelPath } from '../src/models/catalog/path.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3 } from 'three';
import { PNG } from 'pngjs';

// Decode embedded PNG blobs for Three.js in Node.
globalThis.self ??= globalThis;
globalThis.createImageBitmap ??= async (blob) => {
  // GLTFExporter pads buffer views to four-byte boundaries after PNG's IEND chunk.
  const bytes = Buffer.from(await blob.arrayBuffer());
  let end = bytes.length;
  while (end > bytes.length - 3 && bytes[end - 1] === 0) end--;
  return PNG.sync.read(bytes.subarray(0, end));
};
import { validateBytes } from 'gltf-validator';

const actors = new URL('../src/models/actors/', import.meta.url);
const catalog = new URL('../src/models/catalog/', import.meta.url);
const research = new URL('../research/historical-facts/', import.meta.url);
const read = async (dir, file) => JSON.parse(await readFile(new URL(file, dir)));
const { researchSHA256, models } = await read(catalog, 'index.json');
const facts = new Map();
for (const file of (await readdir(research)).filter((f) => f.endsWith('.json')).sort()) {
  (await read(research, file)).forEach((row, i) => facts.set(file.slice(0, -5) + ':' + (i + 1), row));
}
assert.equal(
  createHash('sha256')
    .update(JSON.stringify([...facts.values()]))
    .digest('hex'),
  researchSHA256,
  'Research changed. Review century/row references before updating the digest.',
);
assert.deepEqual(
  (await readdir(catalog, { recursive: true })).filter((f) => f.endsWith('.glb')).sort(),
  Object.keys(models)
    .map((id) => modelPath(id, models[id]))
    .sort(),
);
const seen = new Set(),
  loader = new GLTFLoader();
let scenes = 0,
  losses = 0;
for (const [id, model] of Object.entries(models)) {
  const bytes = await readFile(new URL(modelPath(id, model), catalog));
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id + JSON.stringify(issues.messages.slice(0, 3)));
  const gltf = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    '',
  );
  const names = new Set(Object.keys(model.scenes));
  if (model.distant) names.add(model.distant);
  for (const name of model.mapScenes ?? []) names.add(name);
  for (const { before, after } of model.losses ?? []) {
    assert.ok(before && (after === null || after) && before !== after, id);
    names.add(before);
    if (after) names.add(after);
  }
  assert.deepEqual(
    gltf.scenes.map((scene) => scene.name),
    [...names],
    id,
  );
  assert.equal(gltf.scene.name, 'representative');
  const signatures = new Set();
  for (const scene of gltf.scenes) {
    scenes++;
    assert.equal(scene.userData.landmark, id);
    const bounds = new Box3().setFromObject(scene);
    assert.ok(!bounds.isEmpty() && [...bounds.min, ...bounds.max].every(Number.isFinite), id);
    const parts = [];
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (scene.userData.reconstruction) {
        assert.ok(o.material.color && o.geometry.attributes.normal, id + ' missing surface');
      } else {
        assert.ok(o.material.map?.image?.width && o.geometry.attributes.uv, id + ' missing texture');
      }
      parts.push([
        o.matrixWorld.elements,
        o.material.color.getHex(),
        o.geometry.type,
        o.geometry.attributes.position.count,
        o.count,
      ]);
    });
    if (id === 'al-aqsa') {
      const finishes = new Set();
      scene.traverse(o => {
        if (!o.isMesh || !o.material.name.startsWith('qibli-')) return;
        assert.ok(o.material.map?.image?.width === 128 && o.geometry.attributes.uv, 'Qibli finish must be embedded and UV-mapped');
        finishes.add(o.material.name);
      });
      if (scene.name === 'qibli') assert.deepEqual([...finishes].sort(), [
        'qibli-lattice', 'qibli-lead-dome', 'qibli-limestone', 'qibli-roof',
      ]);
      else assert.equal(finishes.size, 0, 'Qibli finishes must not alter historical variants');
    }
    const signature = JSON.stringify(parts);
    assert.ok(parts.length && !signatures.has(signature), id + ' repeats ' + scene.name);
    signatures.add(signature);
    const refs = model.scenes[scene.name];
    if (!refs) continue;
    assert.ok(refs.length, id);
    for (const key of refs) {
      assert.ok(facts.has(key) && !seen.has(key), id + ' ' + key);
      seen.add(key);
    }
  }
  const flagged = Object.values(model.scenes)
    .flat()
    .filter((ref) => facts.get(ref).is_destruction === true);
  assert.deepEqual(
    (model.losses ?? []).map((loss) => loss.fact).sort(),
    flagged.sort(),
    id + ' event flag mismatch',
  );
  for (const loss of model.losses ?? []) {
    losses++;
    assert.ok(loss.scope && Object.values(model.scenes).flat().includes(loss.fact), id);
    assert.ok('destructionYear' in loss !== 'destructionYearRange' in loss, id);
    const years = loss.destructionYearRange ?? [loss.destructionYear];
    assert.ok(
      years.every((y) => Number.isInteger(y) && y !== 0),
      id,
    );
    if (loss.destructionYearRange) assert.ok(years.length === 2 && years[0] < years[1], id);
  }
}
assert.equal(seen.size, facts.size);
console.log(
  seen.size,
  'records,',
  Object.keys(models).length,
  'GLBs,',
  scenes,
  'scenes,',
  losses,
  'loss records',
);

for (const [role, expected] of [['workers', 5], ['romans', 1]]) {
  const bytes = await readFile(new URL(role + '.glb', actors));
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0, role);
  const { scenes } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  assert.equal(scenes.length, expected, role);
  for (const scene of scenes) {
    const parts = new Set(scene.children.map(mesh => mesh.userData.part));
    for (const part of ['torso', 'head', 'hat', 'skirt', 'leftLeg', 'rightLeg', 'leftArm', 'rightArm', 'cargo', 'strap']) {
      assert.ok(parts.has(part), role + ': ' + part);
    }
    if (role === 'romans') assert.ok(parts.has('spear') && parts.has('spearPoint'));
  }
}
