import { API_HEADERS } from './security.js';
import { describeSong, findSong, lyricsAt, purgeExpired } from './songs.js';

const ROUTES = { song, lyrics };

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...API_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...extra } });
}

async function allowed(limiter, request, route) {
  if (!limiter) return true;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  return (await limiter.limit({ key: `${route}:${ip}` })).success;
}

const tooMany = () => json({ error: 'rate_limited' }, 429, { 'Retry-After': '30' });

// Browsers send no Origin when a page reads from its own site, but other sites cannot add the header.
const fromPage = (request, url) =>
  request.headers.get('X-Night-Ride') === '1' && [null, url.origin].includes(request.headers.get('Origin'));

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url), path = url.pathname.slice('/nightride/api/'.length);
  if (!Object.hasOwn(ROUTES, path)) return json({ error: 'not_found' }, 404);
  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  if (!fromPage(request, url)) return json({ error: 'forbidden' }, 403);
  const id = url.searchParams.get('id') || '';
  if (!/^[\w-]{11}$/.test(id)) return json({ error: 'bad_request' }, 400);
  try {
    if (!(await allowed(env.POLL_LIMIT, request, path))) return tooMany();
    return await ROUTES[path](request, env, ctx, id, url.searchParams);
  } catch {
    // The error itself could contain request data, so only name the route.
    console.error(`api: ${path} failed`);
    return json({ error: 'server_error' }, 500);
  }
}

// The song of a video. The page only names the video, never a title.
async function song(request, env, ctx, id, params) {
  // Now and then a visit also clears out what has expired.
  if (Math.random() < 0.02) ctx.waitUntil(purgeExpired(env).catch(() => {}));
  let may;
  const mayRead = () => (may ||= allowed(env.READ_LIMIT, request, 'read')); // counts once per request
  const found = await findSong(env, id, mayRead);
  if (found.busy) return found.busy === 'visitor' ? tooMany() : json({ error: 'busy' }, 503, { 'Retry-After': '15' });
  if (!found.song) return json({ track: null, vibe: null, retryAfter: 60 });
  return json(await describeSong(env, ctx, id, found.song, { ahead: params.has('ahead'), first: params.has('first'), mayRead }));
}

async function lyrics(request, env, ctx, id, params) {
  return json({ lines: await lyricsAt(env, id, Number(params.get('seconds'))) });
}
