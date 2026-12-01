import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const url = 'https://content.safa-lang.com/fire6/app-update';
const headers = {
  'expo-protocol-version': '1', 'expo-platform': 'ios',
  'expo-runtime-version': '2.0.0', 'expo-channel-name': 'production',
};
const manifest = { id: '3259e761-8521-4086-95c7-e3423e8e4be0', runtimeVersion: '2.0.0' };
const request = overrides => new Request(url, { headers: { ...headers, ...overrides } });
const store = value => ({ CONTENT: { async get(key) {
  assert.equal(key, 'fire6/updates/ios/2.0.0/manifest.json');
  return value && { json: async () => value };
} } });

test('first build, published update, installed update and runtime mismatch', async () => {
  const empty = await worker.fetch(request({}), store(null));
  assert.equal(empty.status, 204);
  assert.equal(empty.headers.get('expo-protocol-version'), '1');
  const active = await worker.fetch(request({}), store(manifest));
  assert.equal(active.headers.get('content-type'), 'application/expo+json');
  assert.deepEqual(await active.json(), manifest);
  assert.equal((await worker.fetch(request({ 'expo-current-update-id': manifest.id }), store(manifest))).status, 204);
  assert.equal((await worker.fetch(request({}), store({ ...manifest, runtimeVersion: '1.1.0' }))).status, 503);
});

test('only serves this app, platform, channel and protocol', async () => {
  for (const [overrides, status] of [
    [{ 'expo-platform': 'android' }, 404], [{ 'expo-channel-name': 'preview' }, 404],
    [{ 'expo-runtime-version': '../escape' }, 400], [{ 'expo-protocol-version': '0' }, 400],
    [{ 'expo-expect-signature': 'keyid="other"' }, 406],
  ]) assert.equal((await worker.fetch(request(overrides), {})).status, status);
  assert.equal((await worker.fetch(new Request(url + '/unknown'), {})).status, 404);
  assert.equal((await worker.fetch(new Request(url, { method: 'POST' }), {})).status, 405);
});
