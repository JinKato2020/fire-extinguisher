"""Prepare and verify an iOS screen update for the app's own R2 distribution."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
import shutil
import time
from urllib.request import Request, urlopen
import uuid

BASE = 'https://content.safa-lang.com/fire6'
ENDPOINT = BASE + '/app-update'
STAGE = Path('tmp/r2-screen')


def prepare(export, stage, config):
    runtime = config['runtimeVersion']
    if config['updates']['url'] != ENDPOINT or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}', runtime):
        raise ValueError('Unexpected screen update endpoint or runtime')
    ios = json.loads((export / 'metadata.json').read_bytes())['fileMetadata']['ios']
    objects = stage / 'objects'
    objects.mkdir(parents=True, exist_ok=True)

    def asset(relative, ext, mime):
        path = (export / relative.replace('\\', '/')).resolve()
        if not path.is_relative_to(export.resolve()) or not re.fullmatch(r'[A-Za-z0-9]+', ext):
            raise ValueError(f'Invalid export asset: {relative}')
        data = path.read_bytes()
        digest = hashlib.sha256(data)
        name = digest.hexdigest() + '.' + ext
        shutil.copyfile(path, objects / name)
        return {
            'key': hashlib.md5(data, usedforsecurity=False).hexdigest(),
            'hash': base64.urlsafe_b64encode(digest.digest()).decode().rstrip('='),
            'fileExtension': '.' + ext, 'contentType': mime,
            'url': f'{BASE}/updates/objects/{name}',
        }

    manifest = {
        'id': str(uuid.uuid4()),
        'createdAt': datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z'),
        'runtimeVersion': runtime, 'launchAsset': asset(ios['bundle'], 'bundle', 'application/javascript'),
        'assets': [asset(a['path'], a['ext'], mimetypes.guess_type('asset.' + a['ext'])[0] or 'application/octet-stream')
                   for a in ios['assets']],
        'metadata': {}, 'extra': {'expoClient': config, 'gitCommit': os.environ.get('GITHUB_SHA', '')},
    }
    (stage / 'manifest.json').write_bytes(json.dumps(manifest, ensure_ascii=False).encode())
    return manifest


def request(runtime, url, update_id=None):
    headers = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache', 'Accept': 'application/expo+json',
               'expo-protocol-version': '1', 'expo-platform': 'ios', 'expo-runtime-version': runtime,
               'expo-channel-name': 'production'}
    if update_id:
        headers['expo-current-update-id'] = update_id
    return urlopen(Request(url, headers=headers), timeout=45)


def check_endpoint(runtime, expected=None):
    with request(runtime, ENDPOINT, expected) as res:
        if res.headers.get('expo-protocol-version') != '1' or res.headers.get('expo-sfv-version') != '0':
            raise ValueError('The Cloudflare screen-update route is missing its protocol headers')
        if res.status == 204:
            return None
        if res.status != 200 or res.headers.get_content_type() != 'application/expo+json':
            raise ValueError(f'Unexpected manifest response: {res.status}')
        manifest = json.load(res)
        if manifest['runtimeVersion'] != runtime:
            raise ValueError('The endpoint returned a different runtime')
        return manifest


def verify(stage):
    local = json.loads((stage / 'manifest.json').read_bytes())
    runtime = local['runtimeVersion']
    if check_endpoint(runtime) != local or check_endpoint(runtime, local['id']) is not None:
        raise ValueError('The live manifest does not match this release')

    def verify_asset(asset):
        with request(runtime, asset['url']) as res:
            actual = base64.urlsafe_b64encode(hashlib.sha256(res.read()).digest()).decode().rstrip('=')
        if actual != asset['hash']:
            raise ValueError(f'Download mismatch: {asset["key"]}')

    with ThreadPoolExecutor(max_workers=5) as workers:
        list(workers.map(verify_asset, [local['launchAsset'], *local['assets']]))
    print(f'Verified production iOS update {local["id"]} for runtime {runtime}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['prepare', 'check-endpoint', 'verify'])
    command = parser.parse_args().action
    if command == 'prepare':
        config = json.loads(Path('tmp/expo-public.json').read_text(encoding='utf-8-sig'))
        manifest = prepare(Path('dist'), STAGE, config)
        print(f'Prepared {manifest["id"]} with {len(manifest["assets"])} assets')
    elif command == 'check-endpoint':
        check_endpoint(json.loads(Path('app.json').read_bytes())['expo']['runtimeVersion'])
    else:
        for attempt in range(3):
            try:
                verify(STAGE)
                break
            except (OSError, ValueError):
                if attempt == 2:
                    raise
                time.sleep(2 ** attempt)
