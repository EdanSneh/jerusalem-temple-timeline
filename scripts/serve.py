"""Serve the viewer on loopback. A normal reload picks up edits, even within one second."""
import argparse
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def preview(page):
    # Version the whole graph together, including lazy imports and non-JS data.
    # Hash bytes because branch switches and file copies can preserve mtimes.
    digest = sha256()
    modules = {}
    for folder in (ROOT / 'src', ROOT / 'research/historical-facts'):
        for path in sorted(folder.rglob('*')):
            if path.is_file():
                name = './' + path.relative_to(ROOT).as_posix()
                digest.update(name.encode())
                digest.update(sha256(path.read_bytes()).digest())
                if path.suffix == '.js':
                    modules[name] = name
    revision = '?v=' + digest.hexdigest()[:20]
    before, body = page.read_text().split('<script type="importmap">', 1)
    mapping, after = body.split('</script>', 1)
    for key, url in json.loads(mapping)['imports'].items():
        base = url.split('?')[0]
        modules[key] = base if base in modules else url
    imports = {key: url + revision if url.startswith('./src/') else url
               for key, url in modules.items()}
    data = json.dumps({'imports': imports}).replace('<', r'\u003c')
    html = before + '<script type="importmap">' + data + '</script>' + after
    return re.sub(r'((?:src|href)="\./src/[^"?]+\.(?:js|css))(?:\?[^"]*)?"',
                  lambda m: m[1] + revision + '"', html).encode()


class Viewer(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path == ROOT:
            path = ROOT / 'index.html'
        if path in (ROOT / 'index.html', ROOT / 'models.html'):
            content = preview(path)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(content)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            return BytesIO(content)
        return super().send_head()


if __name__ == '__main__':
    from functools import partial

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('port', type=int, nargs='?', default=8000)
    port = parser.parse_args().port
    with ThreadingHTTPServer(('127.0.0.1', port), partial(Viewer, directory=str(ROOT))) as server:
        print(f'Preview at http://127.0.0.1:{port}/', flush=True)
        server.serve_forever()
