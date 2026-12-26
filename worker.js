import { handleApi } from './src/api.js';
import { htmlHeaders } from './src/security.js';

const BASE_PATH = '/nightride';
const PAGES = new Set(['/privacy', '/tos']);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    if (pathname === BASE_PATH) {
      return Response.redirect(`${url.origin}${BASE_PATH}/${search}`, 308);
    }

    if (!pathname.startsWith(`${BASE_PATH}/`)) {
      return fetch(request);
    }

    if (pathname.startsWith(`${BASE_PATH}/api/`)) {
      return handleApi(request, env, ctx);
    }

    let assetPath = pathname.slice(BASE_PATH.length);
    if (assetPath === '/' || assetPath === '') {
      assetPath = '/index.html';
    }

    if (PAGES.has(assetPath)) assetPath += '.html';

    const assetUrl = new URL(assetPath, url.origin);
    const assetRequest = new Request(assetUrl, request);
    const response = await env.ASSETS.fetch(assetRequest);

    if (!response.ok && response.status !== 206 && response.status !== 304) {
      return response;
    }

    const headers = new Headers(response.headers);
    const isImmutable = assetPath.startsWith('/assets/core/');
    headers.set(
      'Cache-Control',
      isImmutable
        ? 'public, max-age=31536000, immutable'
        // The builder worker asks for the same modules again a moment after the page did.
        : assetPath.endsWith('.js') ? 'public, max-age=60, must-revalidate' : 'public, max-age=0, must-revalidate'
    );
    headers.set('X-Content-Type-Options', 'nosniff');

    if (assetPath.endsWith('.html')) {
      // HEAD, 304 and 206 have no full body, so read the page separately for its script hashes.
      const page = request.method === 'GET' && response.status === 200
        ? response.clone()
        : await env.ASSETS.fetch(new Request(assetUrl));
      for (const [name, value] of Object.entries(await htmlHeaders(await page.text()))) {
        headers.set(name, value);
      }
      // Left over in some browsers from when people logged in here.
      if (request.headers.get('Cookie')?.includes('__Secure-nr_session')) {
        headers.append('Set-Cookie', '__Secure-nr_session=; Path=/nightride; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
      }
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
