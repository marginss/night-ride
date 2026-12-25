import { open, randomToken, seal, sha256 } from './crypto.js';

export const SESSION_COOKIE = '__Secure-nr_session';
export const LOGIN_COOKIE = '__Secure-nr_login';
const DAY = 86400_000;
const ABSOLUTE = 90 * DAY;
const IDLE = 30 * DAY;
export const LOGIN_TTL = 10 * 60_000;

export function readCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) {
      const value = part.slice(at + 1).trim();
      return /^[\w-]{43}$/.test(value) ? value : null;
    }
  }
  return null;
}

function cookie(name, value, path, maxAge) {
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export const sessionCookie = (id) => cookie(SESSION_COOKIE, id, '/nightride', ABSOLUTE / 1000);
export const clearSessionCookie = () => cookie(SESSION_COOKIE, '', '/nightride', 0);
export const loginCookie = (id) => cookie(LOGIN_COOKIE, id, '/nightride/api/spotify', LOGIN_TTL / 1000);
export const clearLoginCookie = () => cookie(LOGIN_COOKIE, '', '/nightride/api/spotify', 0);

export const idleExpiry = (now) => now + IDLE;
export const sealTokens = (env, idHash, tokens) => seal(env.SESSION_KEY, `session:${idHash}`, tokens);
export const openTokens = (env, idHash, sealed) => open(env.SESSION_KEY, `session:${idHash}`, sealed);
export const sealNow = (env, idHash, value) => seal(env.SESSION_KEY, `now:${idHash}`, value);
export const openNow = (env, idHash, sealed) => open(env.SESSION_KEY, `now:${idHash}`, sealed);

export async function createSession(env, tokens) {
  const id = randomToken();
  const idHash = await sha256(id);
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO sessions (id_hash, tokens_enc, created_at, expires_at, idle_expires_at) VALUES (?, ?, ?, ?, ?)'
  ).bind(idHash, await sealTokens(env, idHash, tokens), now, now + ABSOLUTE, idleExpiry(now)).run();
  return id;
}

export async function findSession(env, request) {
  const id = readCookie(request, SESSION_COOKIE);
  if (!id) return null;
  const now = Date.now();
  // Spotify's back-off comes along, every request needs it.
  return env.DB.prepare(`SELECT *, (SELECT value FROM app_state WHERE key = 'spotify_backoff') AS backoff
    FROM sessions WHERE id_hash = ? AND expires_at > ? AND idle_expires_at > ?`)
    .bind(await sha256(id), now, now).first();
}

export async function deleteSession(env, request) {
  const id = readCookie(request, SESSION_COOKIE);
  if (id) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(id)).run();
}

export async function purgeExpired(env) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ? OR idle_expires_at <= ?').bind(now, now),
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(now),
    env.DB.prepare('DELETE FROM track_vibes WHERE expires_at <= ?').bind(now),
    env.DB.prepare('DELETE FROM lyrics WHERE expires_at <= ?').bind(now),
    env.DB.prepare('DELETE FROM directions WHERE expires_at <= ?').bind(now),
    env.DB.prepare('DELETE FROM songs WHERE expires_at <= ?').bind(now),
  ]);
}
