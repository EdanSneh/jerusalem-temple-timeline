"""Regression test for stale nested imports on ordinary browser reloads."""
import json
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory

import serve


def revision(page):
    html = serve.preview(serve.ROOT / page).decode()
    urls = re.findall(r'(?:src|href)="(\./src/[^"]+)"', html)
    imports = json.loads(html.split('<script type="importmap">')[1].split('</script>')[0])['imports']
    assert imports['three'] == imports['./src/vendor/three.js']
    assert imports['./src/core/map-landmarks.js'].startswith('./src/core/map-landmarks.js?v=')
    versions = {url.partition('?v=')[2] for url in [*urls, *imports.values()]}
    assert len(versions) == 1 and '' not in versions
    return versions.pop()


with TemporaryDirectory() as directory:
    original = serve.ROOT
    serve.ROOT = Path(directory)
    for page in ('index.html', 'models.html'):
        (serve.ROOT / page).write_bytes((original / page).read_bytes())
    for name in ('src/vendor/three.js', 'src/core/map-landmarks.js', 'src/models/catalog/test.glb',
                 'research/historical-facts/test.json', 'src/core/ui.css'):
        asset = serve.ROOT / name
        asset.parent.mkdir(parents=True, exist_ok=True)
        asset.write_bytes(b'old')
    before = revision('index.html')
    assert before == revision('models.html')
    for path in serve.ROOT.rglob('*'):
        if not path.is_file() or path.suffix == '.html':
            continue
        stat = path.stat()
        path.write_bytes(b'new')
        os.utime(path, ns=(stat.st_atime_ns, stat.st_mtime_ns))
        after = revision('index.html')
        assert before != after == revision('models.html'), path
        before = after
print('Map and gallery revisions track same-size, same-timestamp edits')
