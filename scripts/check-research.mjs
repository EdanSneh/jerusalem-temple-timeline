import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { parseArgs } from 'node:util';

const root = new URL('../', import.meta.url);
const { values: { base } } = parseArgs({
  options: { base: { type: 'string', default: 'HEAD' } },
});
const required = ['startYear', 'endYear', 'information', 'sources', 'links'];

function readList(path) {
  const items = JSON.parse(readFileSync(new URL(path, root), 'utf8'));
  assert.ok(Array.isArray(items) && items.length, `${path}: expected a nonempty JSON list`);
  return items;
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' });
}

function checkRegistry(name) {
  const path = `research/${name}`;
  const urls = readList(path);
  for (const [index, url] of urls.entries()) {
    assert.ok(typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:',
      `${path}: invalid URL at reference ${index + 1}`);
  }
  assert.equal(new Set(urls).size, urls.length, `${path}: duplicate URL`);
  if (git('ls-tree', base, '--', path)) {
    const previous = JSON.parse(git('show', `${base}:${path}`));
    assert.deepEqual(urls.slice(0, previous.length), previous,
      `${path}: existing entries from ${base} must stay in place unchanged`);
  }
  return urls.length;
}

const limits = { sources: checkRegistry('sources.json'), links: checkRegistry('image-links.json') };
const directory = 'research/historical-facts/';
const files = readdirSync(new URL(directory, root)).filter(file => file.endsWith('.json')).sort();
assert.ok(files.length, 'no century files');
const facts = new Set();
for (const file of files) {
  let previous = -Infinity;
  for (const [index, row] of readList(directory + file).entries()) {
    const where = `${file} entry ${index + 1}`;
    assert.ok(row && required.every(key => Object.hasOwn(row, key)) &&
      Object.keys(row).every(key => required.includes(key) || key === 'is_destruction'),
      `${where}: missing or unexpected fields`);
    if (Object.hasOwn(row, 'is_destruction')) {
      assert.equal(row.is_destruction, true, `${where}: is_destruction must be true or omitted`);
    }
    const { startYear: start, endYear: end, information } = row;
    assert.ok(Number.isSafeInteger(start) && Number.isSafeInteger(end) && start && end && start <= end,
      `${where}: invalid year range`);
    const century = String(Math.ceil(Math.abs(start) / 100)).padStart(2, '0');
    const expected = `${century}-${start < 0 ? 'bce' : 'ce'}.json`;
    assert.equal(file, expected, `${where}: belongs in ${expected}`);
    assert.ok(previous <= start, `${where}: out of order`);
    previous = start;
    assert.ok(typeof information === 'string' && information.trim(), `${where}: missing information`);
    for (const [key, limit] of Object.entries(limits)) {
      const refs = row[key];
      assert.ok(Array.isArray(refs) && refs.length && new Set(refs).size === refs.length &&
        refs.every(ref => Number.isInteger(ref) && ref >= 1 && ref <= limit),
        `${where}: invalid ${key} references`);
    }
    assert.ok(!row.sources.includes(35), `${where}: retired source 35 (see research/README.md)`);
    const text = information.trim().replace(/\s+/g, ' ').toLowerCase();
    assert.ok(!facts.has(text), `${where}: duplicate information`);
    facts.add(text);
  }
}
console.log(`${facts.size} facts across ${files.length} centuries, ${limits.sources} source slots, ${limits.links} image references`);
