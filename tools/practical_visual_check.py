"""Validate the one-image-per-identification-group rule across both question banks."""
from base64 import b64decode
from hashlib import sha256
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET
import re


def remember(used, key, owner):
    previous = used.setdefault(key, owner)
    if previous != owner:
        raise ValueError(f'鑑別の図版が重複: {previous} / {owner}')


def check_visuals(root, groups):
    used = {}
    raster_cache = {}
    figure_dir = root / 'assets' / 'figures'
    for owner, practical in groups:
        image = practical['image']
        xml = ET.fromstring(image)
        assert xml.tag.endswith('}svg'), owner
        normalized = ET.canonicalize(image, strip_text=True, rewrite_prefixes=True)
        remember(used, ('svg', sha256(normalized.encode()).digest()), owner)
        sources = set()
        asset = practical.get('imageAsset')
        crop = practical.get('imageCrop')
        if crop is not None:
            fields = ['x','y','width','height','sourceWidth','sourceHeight']
            assert asset and all(type(crop.get(k)) is int for k in fields), owner
            x,y,w,h,sw,sh = (crop[k] for k in fields)
            assert min(x,y) >= 0 and min(w,h) > 0 and x+w <= sw and y+h <= sh, owner
        if asset:
            assert re.fullmatch(r'[a-zA-Z0-9_-]+', asset), owner
            key = asset if re.fullmatch(r'ch[1-6]_f[0-9]+', asset) else 'practical_' + asset
            sources.add(key + '.jpg')
        for element in xml.iter():
            if element.tag.rsplit('}', 1)[-1] != 'image':
                continue
            uri = element.get('href') or element.get('{http://www.w3.org/1999/xlink}href')
            if not uri:
                raise ValueError(f'{owner}: missing image href')
            if uri.startswith('data:'):
                remember(used, ('raster', sha256(b64decode(uri.split(',',1)[1], validate=True)).digest()), owner)
            else:
                sources.add(Path(unquote(urlsplit(uri).path)).name)
        for filename in sources:
            if filename not in raster_cache:
                raster_cache[filename] = sha256((figure_dir / filename).read_bytes()).digest()
            remember(used, ('raster', raster_cache[filename]), owner)
