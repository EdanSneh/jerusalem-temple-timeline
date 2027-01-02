import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { periods, periodAt, flagsAt } from '../src/core/periods.js';
import { Group } from 'three';
import {
  bindYearSlider,
  calendar,
  ordinal,
  yearAt,
  startYear,
  endYear,
  stageAt,
} from '../src/core/calendar.js';
import { createLandmarkTransition } from '../src/transitions/landmarks.js';

const { models } = JSON.parse(await readFile(new URL('../src/models/catalog/index.json', import.meta.url)));
const sites = calendar(models);
assert.deepEqual(sites.map((site) => site.id).sort(), Object.keys(models).sort());
for (const { id, x, z, span, steps, at } of sites) {
  const names = new Set([...Object.keys(models[id].scenes), ...(models[id].mapScenes ?? [])]);
  for (const loss of models[id].losses ?? []) {
    names.add(loss.before);
    names.add(loss.after);
  }
  assert.ok(Math.abs(x) < 2700 && Math.abs(z) < 2650 && span > 0, id);
  assert.ok(
    steps.some((s) => at(s.year)),
    id,
  );
  for (const { year, name } of steps) {
    assert.ok(Number.isInteger(year) && year && year >= startYear && year <= endYear, id);
    assert.ok(name === null || names.has(name), id + ' ' + name);
  }
}

const slider = {},
  previews = [],
  commits = [];
bindYearSlider(
  slider,
  (y) => previews.push(y),
  (y) => commits.push(y),
);
for (let i = slider.min; i <= slider.max; i++) {
  slider.valueAsNumber = i;
  slider.oninput();
  assert.notEqual(previews.at(-1), 0);
  assert.equal(ordinal(yearAt(i)), i);
}
assert.equal(previews.length, 3826);
assert.equal(new Set(periods.map(p => p.color)).size, periods.length);
assert.deepEqual(periods.flatMap(period => {
  assert.notEqual(period.start, 0);
  assert.equal(periodAt(period.start), period);
  assert.equal(periodAt(period.end), period);
  return Array.from({ length: ordinal(period.end) - ordinal(period.start) + 1 },
    (_, i) => yearAt(ordinal(period.start) + i));
}), previews);
assert.equal(periodAt(-18).dates, '37 BCE–5 CE');
assert.equal(periodAt(-1), periodAt(1));
assert.equal(periodAt(1098).dates, '1098 CE');
assert.deepEqual(flagsAt(1843), []);
assert.deepEqual(flagsAt(1844), ['Ottoman']);
assert.deepEqual(flagsAt(1917), ['United Kingdom']);
assert.deepEqual(flagsAt(1948), ['Israel', 'Jordan']);
assert.deepEqual(flagsAt(1967), ['Israel']);
assert.equal(previews[1799], -1);
assert.equal(previews[1800], 1);
assert.deepEqual(commits, []);
slider.onchange();
assert.deepEqual(commits, [2026]);
assert.equal(stageAt(69), 'temple');
assert.equal(stageAt(70), 'destruction');
const at = (id, year) => sites.find((s) => s.id === id).at(year);
assert.equal(at('first-temple', -586), null);
assert.equal(at('jaffa-clock', 1921), 'representative');
assert.equal(at('jaffa-clock', 1922), null);
assert.equal(at('mughrabi-quarter', 1967), null);
assert.equal(at('hurva', 1948), 'ruins');
assert.equal(at('hurva', 1977), 'memorial-arch');
assert.equal(at('hurva', 2010), 'representative');
const added = sites.filter((s) => s.at(2026) && !s.at(-18));
const targets = added.map(({ span }) => ({ group: new Group(), depth: span }));
const parent = new Group(),
  removed = new Group();
const animation = createLandmarkTransition([...targets, { group: removed, depth: 10, removeFrom: parent }]);
animation.animate(0);
assert.ok(targets.every((t) => t.group.position.y === -t.depth));
animation.animate(0.7);
assert.ok(targets.every((t) => Math.abs(t.group.position.x) + Math.abs(t.group.position.z) > 0));
assert.equal(removed.parent, parent);
animation.reset();
assert.equal(removed.parent, null);
assert.ok(targets.every((t) => t.group.position.length() === 0));
console.log(
  previews.length,
  'years, one release,',
  sites.length,
  'sites,',
  added.length,
  'new sites on the test jump',
);
