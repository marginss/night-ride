const AUTHORIZE = 'https://accounts.spotify.com/authorize';
const TOKEN = 'https://accounts.spotify.com/api/token';
const API = 'https://api.spotify.com/v1';
const TIMEOUT = 5000;

// Read the current song, skip or pause it, and see which song comes next. Nothing about playlists or library.
const CONTROL = 'user-modify-playback-state';
const QUEUE = 'user-read-playback-state';
const SCOPE = `user-read-currently-playing ${CONTROL} ${QUEUE}`;

export function authorizeUrl(env, state, challenge) {
  const url = new URL(AUTHORIZE);
  url.search = new URLSearchParams({
    client_id: env.SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: env.SPOTIFY_REDIRECT_URI,
    state,
    scope: SCOPE,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  }).toString();
  return url.toString();
}

export function retryAfterMs(res, fallback) {
  const seconds = Number(res.headers.get('Retry-After') || NaN);
  if (!Number.isFinite(seconds) || seconds < 0) return fallback;
  return Math.min(Math.max(seconds, 1), 86400) * 1000;
}

// -> {ok, tokens} | {ok: false, error, status, retryMs}
async function tokenRequest(env, params, withSecret) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  const { control, queue, ...fields } = params;
  const body = new URLSearchParams(fields);
  if (withSecret) {
    headers.Authorization = `Basic ${btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`)}`;
  } else {
    body.set('client_id', env.SPOTIFY_CLIENT_ID);
  }
  let res;
  let json;
  try {
    res = await fetch(TOKEN, { method: 'POST', headers, body, signal: AbortSignal.timeout(TIMEOUT) });
    json = await res.json().catch(() => ({}));
  } catch {
    return { ok: false, error: 'network', status: 0, retryMs: 15000 };
  }
  if (!res.ok || !json.access_token) {
    const known = ['invalid_grant', 'invalid_client', 'invalid_request', 'unauthorized_client'];
    const error = known.includes(json.error) ? json.error : 'token_error';
    // Error codes only, never response bodies.
    console.warn(`spotify token: ${res.status} ${error}`);
    return { ok: false, error, status: res.status, retryMs: retryAfterMs(res, 30000) };
  }
  // Older logins were made before the keys could control playback, or before the next song was read ahead.
  const may = (scope, before) => (json.scope ? json.scope.split(' ').includes(scope) : Boolean(before));
  return {
    ok: true,
    tokens: {
      access: json.access_token,
      refresh: json.refresh_token || params.refresh_token || null,
      expiresAt: Date.now() + (Number(json.expires_in) || 3600) * 1000,
      secret: withSecret,
      control: may(CONTROL, control),
      queue: may(QUEUE, queue),
    },
  };
}

// For public songs only, nobody is logged in here. It stays in memory, a new one costs a single request.
let app = null;
export async function appToken(env) {
  if (!env.SPOTIFY_CLIENT_SECRET) return null;
  if (app?.id === env.SPOTIFY_CLIENT_ID && app.expiresAt - Date.now() > 60_000) return app.access;
  const result = await tokenRequest(env, { grant_type: 'client_credentials' }, true);
  if (result.ok) app = { id: env.SPOTIFY_CLIENT_ID, access: result.tokens.access, expiresAt: result.tokens.expiresAt };
  return result.ok ? app.access : null;
}

export function exchangeCode(env, code, verifier) {
  return tokenRequest(
    env,
    { grant_type: 'authorization_code', code, redirect_uri: env.SPOTIFY_REDIRECT_URI, code_verifier: verifier },
    Boolean(env.SPOTIFY_CLIENT_SECRET)
  );
}

// A grant made without the secret has to be refreshed without it too.
export function refreshTokens(env, tokens) {
  if (!tokens.refresh) return { ok: false, error: 'invalid_grant', status: 400, retryMs: 0 };
  return tokenRequest(
    env,
    { grant_type: 'refresh_token', refresh_token: tokens.refresh, control: tokens.control, queue: tokens.queue },
    Boolean(tokens.secret && env.SPOTIFY_CLIENT_SECRET)
  );
}

const COMMANDS = { next: ['POST', 'next'], previous: ['POST', 'previous'], pause: ['PUT', 'pause'], resume: ['PUT', 'play'] };
export const isCommand = (action) => Object.hasOwn(COMMANDS, action);

// -> 'ok' or why it did not work: scope, premium, device, restricted, busy, error
export async function command(action, accessToken) {
  const [method, path] = COMMANDS[action];
  const res = await fetch(`${API}/me/player/${path}`, {
    method, headers: { Authorization: `Bearer ${accessToken}`, 'Content-Length': '0' }, signal: AbortSignal.timeout(TIMEOUT),
  });
  if (res.ok) return { result: 'ok' };
  if (res.status === 429) return { result: 'busy', retryMs: retryAfterMs(res, 30_000) };
  const text = await res.text().catch(() => '');
  if (/scope|permissions missing/i.test(text)) return { result: 'scope' };
  if (/premium/i.test(text)) return { result: 'premium' };
  if (res.status === 404) return { result: 'device' };
  // For example pausing what is already paused, or going back before the first song.
  return { result: res.status === 403 ? 'restricted' : 'error' };
}

export function apiGet(path, accessToken) {
  return fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(TIMEOUT),
  });
}
