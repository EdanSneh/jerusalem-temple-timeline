import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.svg': 'image/svg+xml',
};

async function preview(directory, page) {
  // Hash the whole graph so a reload sees edits even when timestamps are preserved.
  const digest = createHash('sha256');
  const imports = {};
  for (const folder of ['src', 'research/historical-facts']) {
    const entries = await readdir(join(directory, folder), { recursive: true, withFileTypes: true });
    const paths = entries.filter(entry => entry.isFile()).map(entry =>
      relative(directory, join(entry.parentPath, entry.name)).split(sep).join('/'));
    for (const path of paths.sort()) {
      const name = './' + path;
      const bytes = await readFile(join(directory, path));
      digest.update(name).update(createHash('sha256').update(bytes).digest());
      if (name.endsWith('.js')) imports[name] = name;
    }
  }
  const revision = '?v=' + digest.digest('hex').slice(0, 20);
  const html = await readFile(join(directory, page), 'utf8');
  return html.replace(/(<script type="importmap">)([\s\S]*?)<\/script>/, (_, tag, mapping) => {
    for (const [key, url] of Object.entries(JSON.parse(mapping).imports)) {
      const base = url.split('?')[0];
      imports[key] = Object.hasOwn(imports, base) ? base : url;
    }
    for (const [key, url] of Object.entries(imports)) {
      if (url.startsWith('./src/')) imports[key] = url + revision;
    }
    const data = JSON.stringify({ imports }).replaceAll('<', '\\u003c');
    return tag + data + '</script>';
  }).replace(/((?:src|href)="\.\/src\/[^"?]+\.(?:js|css))(?:\?[^"]*)?"/g, '$1' + revision + '"');
}

export function createPreviewServer(directory = root) {
  directory = resolve(directory);
  return createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405).end();
      return;
    }
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const path = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
      const page = path === 'index.html' || path === 'models.html';
      const type = types[extname(path)];
      if (!page && (!type || !/^(src|research)\//.test(path) || path.split(/[\\/]/).includes('..'))) {
        response.writeHead(404).end();
        return;
      }
      const content = page ? await preview(directory, path) : await readFile(join(directory, path));
      response.writeHead(200, {
        'Content-Type': type,
        'Content-Length': Buffer.byteLength(content),
        'Cache-Control': 'no-store',
      });
      response.end(content);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 8000);
  const server = createPreviewServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`Preview at http://127.0.0.1:${server.address().port}/`);
  });
}
