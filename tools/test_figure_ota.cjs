const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

const dir = 'file:///documents/fire6-content/';
const key = 'figures/practical_photo01.jpg';
const hash = data => createHash('sha256').update(data).digest('hex');
const files = new Map();
const archive = 'content/questions/mock5.json';
const paper = fs.readFileSync(archive, 'utf8');
const bundled = { [archive]: { sha256: hash(paper), size: paper.length } };
let remoteKey = key;
let body = 'first image', status = 200, truncated = false;
const fileSystem = {
  documentDirectory: 'file:///documents/',
  getInfoAsync: async path => path === dir ? { exists: true } : { exists: files.has(path), size: files.get(path)?.length },
  readDirectoryAsync: async () => Array.from(files.keys(), path => path.slice(dir.length)),
  readAsStringAsync: async path => { if (!files.has(path)) throw new Error('missing file'); return files.get(path); },
  writeAsStringAsync: async (path, data) => { files.set(path, data); },
  downloadAsync: async (url, path) => { files.set(path, truncated ? body.slice(1) : body); return { status }; },
  deleteAsync: async path => { files.delete(path); },
};
const output = { exports: {} };
vm.runInNewContext(transformSync(fs.readFileSync('src/data/contentOta.ts', 'utf8'), { loader: 'ts', format: 'cjs' }).code, {
  module: output, exports: output.exports, AbortController, setTimeout, clearTimeout,
  require: name => {
    if (name === 'expo-file-system/legacy') return fileSystem;
    if (name.endsWith('_manifest.json')) return { files: bundled };
    if (name === './bundled.generated') return { BUNDLED: {} };
    throw new Error(name);
  },
  fetch: async () => ({ ok: true, text: async () => JSON.stringify({ files: { [remoteKey]: { sha256: hash(body), size: body.length } } }) }),
});
const { publishedFigureUrl, loadCache, syncContent } = output.exports;
const cached = async () => (await loadCache()).figures.practical_photo01;

(async () => {
  assert.equal(publishedFigureUrl('ch3_f35'), 'https://content.safa-lang.com/fire6/figures/ch3_f35.jpg');
  assert.equal(await cached(), undefined);
  assert.equal((await syncContent()).updated, 1);
  const original = await cached();
  assert.equal(files.get(original), body);
  const oldChapter = 'content/chapters/ch1.json';
  files.set(dir + encodeURIComponent(oldChapter), '{"body":"old chapter"}');
  const saved = JSON.parse(files.get(dir + '_shas.json'));
  files.set(dir + '_shas.json', JSON.stringify({ ...saved, [oldChapter]: hash('old chapter') }));
  assert.equal((await loadCache()).content[oldChapter].body, 'old chapter');
  // New app versions discard old text overrides while keeping downloaded figures available offline.
  files.set(dir + '_bundle.tag', 'previous-bundle');
  assert.equal((await loadCache()).content[oldChapter], undefined);
  assert.equal(await cached(), original);
  assert.equal((await syncContent()).updated, 0);
  assert.equal(await cached(), original);
  assert.equal((await loadCache()).content[oldChapter], undefined);
  // Existing installations may still have the old, unversioned path and a saved hash.
  const legacy = dir + encodeURIComponent(key);
  files.set(legacy, body);
  files.delete(original);
  assert.equal(await cached(), legacy);
  assert.equal((await syncContent()).updated, 0);
  body = 'replacement image';
  status = 503;
  assert.equal((await syncContent()).updated, 0);
  assert.equal(files.get(await cached()), 'first image');
  status = 200;
  truncated = true;
  assert.equal((await syncContent()).updated, 0);
  assert.equal(await cached(), legacy);
  truncated = false;
  const download = syncContent();
  assert.equal(syncContent(), download);
  assert.equal((await download).updated, 1);
  const replacement = await cached();
  assert.notEqual(replacement, legacy);
  assert.equal(files.get(replacement), body);
  assert.equal((await syncContent()).updated, 0);
  assert.equal(files.has(legacy), false);
  files.delete(replacement);
  assert.equal((await syncContent()).updated, 1);
  assert.equal(files.get(await cached()), body);
  const source = fs.readFileSync('src/data/bundled.generated.ts', 'utf8');
  for (let n = 1; n <= 8; n++) assert.equal(source.includes('questions/mock' + n + '.json'), n <= 4);
  remoteKey = archive;
  body = paper;
  await syncContent();
  const firstQuestion = JSON.parse(paper)[0].id;
  assert.equal((await loadCache()).content[archive][0].id, firstQuestion);
  files.set(dir + '_bundle.tag', 'old-app');
  assert.equal((await loadCache()).content[archive][0].id, firstQuestion);
  body = '[{}]';
  await syncContent();
  assert.equal((await loadCache()).content[archive][0].id, firstQuestion);
  body = paper.replace(firstQuestion, 'replacement-id');
  truncated = true;
  await syncContent();
  assert.equal((await loadCache()).content[archive][0].id, firstQuestion);
  truncated = false;
  await syncContent();
  assert.equal((await loadCache()).content[archive][0].id, 'replacement-id');
  remoteKey = 'content/questions/older-2025.json';
  await syncContent();
  assert.equal((await loadCache()).content[archive], undefined);
  assert.equal((await loadCache()).content[remoteKey][0].id, 'replacement-id');
  remoteKey = 'content/questions/201404.json';
  const fixture = { ...JSON.parse(paper)[0], id: 'past-201404-1', source: 'test fixture' };
  body = JSON.stringify([fixture]);
  await syncContent();
  assert.deepEqual(JSON.parse(JSON.stringify((await loadCache()).content[remoteKey])), [fixture]);
  for (const invalid of [{ source: '' }, { id: 'm1-1' }, { choices: [] }, { answer: 4 }]) {
    body = JSON.stringify([{ ...fixture, ...invalid }]);
    await syncContent();
    assert.deepEqual(JSON.parse(JSON.stringify((await loadCache()).content[remoteKey])), [fixture]);
  }
  console.log('PASS: legacy/offline figures, failed and truncated replacements, versioned updates and retry');
})().catch(error => { console.error(error); process.exitCode = 1; });
