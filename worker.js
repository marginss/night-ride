const BASE_PATH = '/nightride';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    if (pathname === BASE_PATH) {
      return Response.redirect(`${url.origin}${BASE_PATH}/${search}`, 308);
    }

    if (!pathname.startsWith(`${BASE_PATH}/`)) {
      return fetch(request);
    }

    let assetPath = pathname.slice(BASE_PATH.length);
    if (assetPath === '/' || assetPath === '') {
      assetPath = '/index.html';
    }

    const assetUrl = new URL(assetPath, url.origin);
    const assetRequest = new Request(assetUrl, request);
    const response = await env.ASSETS.fetch(assetRequest);

    if (!response.ok && response.status !== 206 && response.status !== 304) {
      return response;
    }

    const headers = new Headers(response.headers);
    const isImmutable =
      assetPath.startsWith('/assets/core/') ||
      assetPath.startsWith('/assets/scenes/');
    headers.set(
      'Cache-Control',
      isImmutable
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate'
    );
    headers.set('X-Content-Type-Options', 'nosniff');

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
