// The route is restricted to /fire6/app-update. Assets are served by the R2 custom domain.
export default {
  async fetch(request, env) {
    const headers = {
      'expo-protocol-version': '1',
      'expo-sfv-version': '0',
      'cache-control': 'private, no-store',
      vary: 'expo-platform, expo-runtime-version, expo-channel-name, expo-current-update-id',
    };
    const empty = status => new Response(null, { status, headers });
    if (new URL(request.url).pathname !== '/fire6/app-update') return empty(404);
    if (request.method !== 'GET') return empty(405);
    if (request.headers.get('expo-protocol-version') !== '1') return empty(400);
    if (request.headers.get('expo-expect-signature')) return empty(406);
    const runtime = request.headers.get('expo-runtime-version') ?? '';
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(runtime)) return empty(400);
    if (request.headers.get('expo-platform') !== 'ios' ||
        request.headers.get('expo-channel-name') !== 'production') return empty(404);
    const object = await env.CONTENT.get(`fire6/updates/ios/${runtime}/manifest.json`);
    if (!object) return empty(204); // This runtime can always launch its embedded screen.
    const manifest = await object.json();
    if (manifest.runtimeVersion !== runtime) return empty(503);
    if (request.headers.get('expo-current-update-id') === manifest.id) return empty(204);
    return Response.json(manifest, { headers: { ...headers, 'content-type': 'application/expo+json' } });
  },
};
