import { open, randomToken, seal, sha256 } from './crypto.js';
import { available, checkListener } from './bridges.js';
import { control, currentLyrics, currentSong, playedHere } from './now.js';
import { API_HEADERS } from './security.js';
import {
  LOGIN_COOKIE, LOGIN_TTL, clearLoginCookie, clearSessionCookie, createSession, deleteSession, findSession,
  loginCookie, openTokens, purgeExpired, readCookie, SESSION_COOKIE, sessionCookie,
} from './session.js';
import { findSong, lyricsAt, pickOf } from './songs.js';
import { apiGet, authorizeUrl, exchangeCode, isCommand } from './spotify.js';

const ROUTES = {
  session: ['GET', session],
  now: ['GET', now],
  song: ['GET', song],
  lyrics: ['GET', lyrics],
  link: ['POST', link],
  'spotify/login': ['GET', login],
  'spotify/callback': ['GET', callback],
  'spotify/control': ['POST', steer],
  'spotify/disconnect': ['POST', disconnect],
};

export const isConfigured = (env) =>
  Boolean(env.DB && env.SPOTIFY_CLIENT_ID && env.SPOTIFY_REDIRECT_URI && (env.SESSION_KEY || '').length >= 32);

function json(body, status = 200, cookies = [], extra = {}) {
  const headers = new Headers({ ...API_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...extra });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(JSON.stringify(body), { status, headers });
}

function redirect(location, cookies = []) {
  const headers = new Headers({ ...API_HEADERS, Location: location });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

// The way back is always our own page, whatever the request says.
function home(env, result, cookies = []) {
  return redirect(new URL(`/nightride/?spotify=${result}`, env.SPOTIFY_REDIRECT_URI).toString(), cookies);
}

async function allowed(limiter, request, route) {
  if (!limiter) return true;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  return (await limiter.limit({ key: `${route}:${ip}` })).success;
}

export async function handleApi(request, env, ctx) {
  const path = new URL(request.url).pathname.slice('/nightride/api/'.length);
  if (path !== 'session' && !isConfigured(env)) return json({ error: 'not_configured' }, 503);
  const route = Object.hasOwn(ROUTES, path) ? ROUTES[path] : null;
  if (!route) return json({ error: 'not_found' }, 404);
  const [method, handler] = route;
  if (request.method !== method) return json({ error: 'method_not_allowed' }, 405, [], { Allow: method });
  try {
    return await handler(request, env, ctx);
  } catch {
    // The error itself could contain request data, so only name the route.
    console.error(`api: ${path} failed`);
    if (path === 'spotify/login' || path === 'spotify/callback') return home(env, 'error', [clearLoginCookie()]);
    return json({ error: 'server_error' }, 500);
  }
}

const tooMany = () => json({ error: 'rate_limited' }, 429, [], { 'Retry-After': '30' });

async function session(request, env) {
  if (!isConfigured(env)) return json({ configured: false, connected: false, name: null });
  const off = { configured: true, connected: false, name: null, bridges: available(env) };
  if (!readCookie(request, SESSION_COOKIE)) return json(off);
  if (!(await allowed(env.POLL_LIMIT, request, 'session'))) return tooMany();
  const row = await findSession(env, request);
  const tokens = row && await openTokens(env, row.id_hash, row.tokens_enc);
  if (!tokens) return json(off, 200, [clearSessionCookie()]);
  return json({ ...off, connected: true, name: tokens.name || tokens.user || null, ...(tokens.bridge ? { bridge: tokens.bridge } : {}) });
}

async function login(request, env, ctx) {
  if (!(await allowed(env.LOGIN_LIMIT, request, 'login'))) return home(env, 'error');
  const state = randomToken();
  const browser = randomToken();
  const verifier = randomToken(48);
  const stateHash = await sha256(state);
  await env.DB.prepare('INSERT INTO oauth_states (state_hash, browser_hash, verifier_enc, expires_at) VALUES (?, ?, ?, ?)')
    .bind(stateHash, await sha256(browser), await seal(env.SESSION_KEY, `login:${stateHash}`, verifier), Date.now() + LOGIN_TTL)
    .run();
  ctx.waitUntil(purgeExpired(env).catch(() => {}));
  return redirect(authorizeUrl(env, state, await sha256(verifier)), [loginCookie(browser)]);
}

async function callback(request, env) {
  const done = (result, ...cookies) => home(env, result, [clearLoginCookie(), ...cookies]);
  if (!(await allowed(env.LOGIN_LIMIT, request, 'callback'))) return done('error');

  const params = new URL(request.url).searchParams;
  const state = params.get('state') || '';
  const browser = readCookie(request, LOGIN_COOKIE);
  if (!browser || !/^[\w-]{43}$/.test(state)) return done('error');

  // Deleting the row while reading it makes the state single-use.
  const stateHash = await sha256(state);
  const row = await env.DB.prepare(
    'DELETE FROM oauth_states WHERE state_hash = ? AND browser_hash = ? AND expires_at > ? RETURNING verifier_enc'
  ).bind(stateHash, await sha256(browser), Date.now()).first();
  const verifier = row && await open(env.SESSION_KEY, `login:${stateHash}`, row.verifier_enc);
  if (!verifier) return done('error');

  if (params.has('error')) return done(params.get('error') === 'access_denied' ? 'denied' : 'error');
  const code = params.get('code') || '';
  if (!code || code.length > 2048) return done('error');

  const result = await exchangeCode(env, code, verifier);
  if (!result.ok || !result.tokens.refresh) return done('error');

  // Spotify lets anyone log in, but answers 403 for people missing from the app's user list.
  let name = null;
  const me = await apiGet('/me', result.tokens.access).catch(() => null);
  if (me?.status === 403) {
    const premium = /premium/i.test(await me.text()); // the app owner's plan lapsed
    await deleteSession(env, request);
    return done(premium ? 'error' : 'not_allowed', clearSessionCookie());
  }
  if (me?.status === 401) return done('error');
  if (me?.ok) name = String((await me.json().catch(() => ({}))).display_name || '').slice(0, 100) || null;

  await deleteSession(env, request);
  const id = await createSession(env, { ...result.tokens, name });
  return done('connected', sessionCookie(id));
}

// Only our own page may change anything.
const fromHere = (request, env) =>
  request.headers.get('Origin') === new URL(env.SPOTIFY_REDIRECT_URI).origin && request.headers.get('X-Night-Ride') === '1';

// Browsers send no Origin when a page reads from its own site, but other sites cannot add the header.
const fromPage = (request, env) =>
  request.headers.get('X-Night-Ride') === '1' && [null, new URL(env.SPOTIFY_REDIRECT_URI).origin].includes(request.headers.get('Origin'));

// A song that plays in the visitor's own browser. Only its id comes from there, everything else is looked up.
async function song(request, env, ctx) {
  if (!fromPage(request, env)) return json({ error: 'forbidden' }, 403);
  const params = new URL(request.url).searchParams, pick = pickOf(params);
  if (!pick) return json({ error: 'bad_request' }, 400);
  if (!(await allowed(env.POLL_LIMIT, request, 'song'))) return tooMany();
  if (Math.random() < 0.02) ctx.waitUntil(purgeExpired(env).catch(() => {}));
  let may;
  const mayRead = () => (may ||= allowed(env.READ_LIMIT, request, 'read')); // counts once per request
  const found = await findSong(env, pick, mayRead);
  if (found.busy) return found.busy === 'visitor' ? tooMany() : json({ error: 'busy' }, 503, [], { 'Retry-After': '15' });
  if (!found.track) return json({ connected: true, playing: true, track: null, vibe: null, retryAfter: 60 });
  return json(await playedHere(env, ctx, found.track, { ahead: params.has('ahead'), mayRead }));
}

// Follows a listener on Last.fm or ListenBrainz instead of a Spotify login.
async function link(request, env, ctx) {
  if (!fromHere(request, env)) return json({ error: 'forbidden' }, 403);
  if (!(await allowed(env.LOGIN_LIMIT, request, 'link'))) return tooMany();
  const params = new URL(request.url).searchParams;
  const bridge = params.get('with') || '';
  const user = (params.get('user') || '').trim().slice(0, 100);
  const result = user ? await checkListener(env, bridge, user) : 'unknown';
  if (result !== 'ok') return json({ result });
  ctx.waitUntil(purgeExpired(env).catch(() => {}));
  await deleteSession(env, request);
  const id = await createSession(env, { bridge, user });
  return json({ result: 'ok' }, 200, [sessionCookie(id)]);
}

async function steer(request, env, ctx) {
  if (!fromHere(request, env)) return json({ error: 'forbidden' }, 403);
  const action = new URL(request.url).searchParams.get('do');
  if (!isCommand(action)) return json({ error: 'bad_request' }, 400);
  if (!(await allowed(env.POLL_LIMIT, request, 'control'))) return tooMany();
  const row = await findSession(env, request);
  if (!row) return json({ result: 'signed_out' }, 401, [clearSessionCookie()]);
  return json({ result: await control(env, ctx, row, action) });
}

async function disconnect(request, env) {
  if (!fromHere(request, env)) return json({ error: 'forbidden' }, 403);
  await deleteSession(env, request);
  return json({ ok: true }, 200, [clearSessionCookie()]);
}

async function now(request, env, ctx) {
  if (!(await allowed(env.POLL_LIMIT, request, 'now'))) return tooMany();
  // Now and then a listener's visit also clears out what has expired.
  if (Math.random() < 0.02) ctx.waitUntil(purgeExpired(env).catch(() => {}));
  const row = await findSession(env, request);
  const body = row
    ? await currentSong(env, ctx, row, new URL(request.url).searchParams.has('fresh'))
    : { connected: false, playing: false, track: null, vibe: null, retryAfter: 60 };
  const stale = !body.connected && readCookie(request, SESSION_COOKIE);
  return json(body, 200, stale ? [clearSessionCookie()] : []);
}

async function lyrics(request, env) {
  if (!(await allowed(env.POLL_LIMIT, request, 'lyrics'))) return tooMany();
  const params = new URL(request.url).searchParams;
  if (params.has('from')) {
    if (!fromPage(request, env)) return json({ error: 'forbidden' }, 403);
    const pick = pickOf(params);
    return pick ? json({ lines: await lyricsAt(env, pick, Number(params.get('seconds'))) }) : json({ error: 'bad_request' }, 400);
  }
  const row = await findSession(env, request);
  if (!row) return json({ error: 'not_connected' }, 401);
  const found = await currentLyrics(env, row, params.get('id'));
  return json({ lines: found?.lines?.length ? found.lines : null });
}
