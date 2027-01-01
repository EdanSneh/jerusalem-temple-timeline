import assert from 'node:assert/strict';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { createPreviewServer } from '../scripts/serve.mjs';

test('Map and gallery revisions track same-size, same-timestamp edits', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'jerusalem-preview-'));
  const server = createPreviewServer(directory);
  t.after(async () => {
    server.close();
    await rm(directory, { recursive: true, force: true });
  });
  for (const page of ['index.html', 'models.html']) {
    await copyFile(new URL('../' + page, import.meta.url), join(directory, page));
  }
  const assets = [
    'src/vendor/three.js',
    'src/core/map-landmarks.js',
    'src/models/catalog/test.glb',
    'research/historical-facts/test.json',
    'src/core/ui.css',
  ];
  for (const asset of assets) {
    const path = join(directory, asset);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, 'old');
  }
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  async function revision(page) {
    const response = await fetch(origin + page);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const html = await response.text();
    const urls = [...html.matchAll(/(?:src|href)="(\.\/src\/[^"]+)"/g)].map(match => match[1]);
    const { imports } = JSON.parse(html.split('<script type="importmap">')[1].split('</script>')[0]);
    assert.equal(imports.three, imports['./src/vendor/three.js']);
    assert.match(imports['./src/core/map-landmarks.js'], /^\.\/src\/core\/map-landmarks\.js\?v=/);
    const versions = new Set([...urls, ...Object.values(imports)].map(url => url.split('?v=')[1]));
    assert.equal(versions.size, 1);
    const [version] = versions;
    assert.match(version, /^[a-f0-9]{20}$/);
    return version;
  }

  let before = await revision('/');
  assert.equal(before, await revision('/index.html'));
  assert.equal(before, await revision('/models.html'));
  for (const asset of assets) {
    const path = join(directory, asset);
    const { atime, mtime } = await stat(path);
    await writeFile(path, 'new');
    await utimes(path, atime, mtime);
    const after = await revision('/');
    assert.notEqual(before, after, asset);
    assert.equal(after, await revision('/models.html'));
    before = after;
  }
  const module = await fetch(`${origin}/src/vendor/three.js?v=${before}`);
  assert.equal(module.headers.get('content-type'), 'text/javascript');
  assert.equal(await module.text(), 'new');
});
