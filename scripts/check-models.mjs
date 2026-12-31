import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3 } from 'three';
import { validateBytes } from 'gltf-validator';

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
  (await readdir(catalog)).filter((f) => f.endsWith('.glb')).sort(),
  Object.keys(models)
    .map((id) => id + '.glb')
    .sort(),
);
const seen = new Set(),
  loader = new GLTFLoader();
let scenes = 0,
  losses = 0;
for (const [id, model] of Object.entries(models)) {
  const bytes = await readFile(new URL(id + '.glb', catalog));
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id + JSON.stringify(issues.messages.slice(0, 3)));
  const gltf = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    '',
  );
  assert.deepEqual(
    gltf.scenes.map((scene) => scene.name),
    Object.keys(model.scenes),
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
      parts.push([o.matrixWorld.elements, o.material.color.getHex(), o.geometry.uuid]);
    });
    const signature = JSON.stringify(parts);
    assert.ok(parts.length && !signatures.has(signature), id + ' repeats ' + scene.name);
    signatures.add(signature);
    const refs = model.scenes[scene.name];
    assert.ok(refs.length, id);
    for (const key of refs) {
      assert.ok(facts.has(key) && !seen.has(key), id + ' ' + key);
      seen.add(key);
    }
  }
  const expectedLosses = Object.values(model.scenes).flat().flatMap((fact) => {
    const row = facts.get(fact);
    if (!('destructionYear' in row || 'destructionYearRange' in row)) return [];
    const { destructionYear, destructionYearRange, destructionScope, destructionQualification } = row;
    const date = destructionYearRange ? { destructionYearRange } : { destructionYear };
    const loss = { fact, ...date, scope: destructionScope };
    if (destructionQualification) loss.qualification = destructionQualification;
    return [loss];
  });
  const byFact = (a, b) => a.fact.localeCompare(b.fact);
  assert.deepEqual([...(model.losses ?? [])].sort(byFact), expectedLosses.sort(byFact), id + ' loss mismatch');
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
