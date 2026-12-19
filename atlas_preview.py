"""Serve the atlas over a few requests without a build step or generated site files."""
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import gzip
import re

# Only the two adjacent groups of local styles and classic scripts in atlas.html
# are safe to join. Keep activity.js at the root, where it resolves relative URLs.
STYLES = r'<link rel="stylesheet" href="([\w.-]+\.css)\?v=[0-9a-f]+">'
SCRIPTS = r'<script src="([\w./-]+\.js)\?v=[0-9a-f]+"></script>'
PRELOAD = ('atlas', 'territory_gis', 'reading/event-links', 'reading/index', 'annual')
DATA = frozenset('/data/'+key+'.json' for key in PRELOAD)
ROUTES = DATA | frozenset(('/atlas.html', '/atlas-pack.js', '/atlas-pack.css'))


def version(data):
    return sha256(data).hexdigest()[:16]


def stamp(filename):
    info = filename.stat()
    return (info.st_mtime_ns, info.st_size)


@lru_cache(maxsize=2)
def template(file, modified):
    page = file.read_text(encoding='utf-8')
    groups = []
    for pattern, suffix in ((STYLES, 'css'), (SCRIPTS, 'js')):
        matches = tuple(re.finditer(pattern, page))
        if not matches or any(page[a.end():b.start()].strip() for a,b in zip(matches, matches[1:])):
            raise ValueError('Non-contiguous '+suffix+' group')
        paths = tuple(file.parent / m[1] for m in matches)
        if any('..' in p.parts for p in paths):
            raise ValueError('Expected local assets')
        fragment = page[matches[0].start():matches[-1].end()]
        groups.append((suffix, fragment, paths))
    return page, tuple(groups)


@lru_cache(maxsize=12)
def combine(suffix, files, modified):
    sep = b'\n;\n' if suffix == 'js' else b'\n'
    data = sep.join(f.read_bytes() for f in files)
    return version(data), data


def resource(root, url):
    if url in DATA:
        catalog = Path(root) / url[1:]
        return combine('json', (catalog,), (stamp(catalog),))
    file = Path(root) / 'atlas.html'
    page, groups = template(file, stamp(file))
    for suffix, fragment, files in groups:
        if url != '/atlas.html' and not url.endswith('.'+suffix):
            continue
        tag, data = combine(suffix, files, tuple(map(stamp, files)))
        if url != '/atlas.html':
            return tag, data
        href = f'atlas-pack.{suffix}?v={tag}'
        link = (f'<script src="{href}"></script>' if suffix == 'js' else
                f'<link rel="stylesheet" href="{href}">')
        page = page.replace(fragment, link)
    # Fetch the five shared catalogues while the scripts are still arriving.
    hints = ''.join(f'<link rel="preload" href="data/{key}.json" as="fetch" crossorigin>\n' for key in PRELOAD)
    data = page.replace('</head>', hints+'</head>').encode('utf-8')
    return version(data), data


@lru_cache(maxsize=12)
def compressed(data):
    return gzip.compress(data, compresslevel=4, mtime=0)
