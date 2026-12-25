import { every, isBusy, isUnknown, listen } from './bridges.js';
import { randomToken, sha256 } from './crypto.js';
import { applyDirection, direct, directionFor } from './director.js';
import { cachedFacts, lookupFacts, vibeFor } from './enrich.js';
import { lyricsFor } from './lyrics.js';
import { idleExpiry, openNow, openTokens, sealNow, sealTokens } from './session.js';
import { apiGet, command, refreshTokens, retryAfterMs } from './spotify.js';

// Longer than every request made while holding the lock.
const LOCK = 30_000;
const GONE = { connected: false, playing: false, track: null, vibe: null, retryAfter: 60 };

const clip = (text) => String(text || '').slice(0, 300);

async function toTrack(item) {
  if (!item || item.type !== 'track' || !item.name) return null;
  const known = !item.is_local && /^[A-Za-z0-9]{10,40}$/.test(item.id || '');
  const images = (item.album?.images || []).filter((i) => /^https:\/\/i\.scdn\.co\//.test(i?.url || ''));
  const art = images.filter((i) => i.width >= 160).sort((a, b) => a.width - b.width)[0] || images[0];
  const artists = (item.artists || []).map((a) => clip(a?.name)).filter(Boolean).slice(0, 10);
  return {
    id: known ? item.id : `local-${(await sha256(`${artists}|${item.name}`)).slice(0, 16)}`,
    title: clip(item.name),
    artists,
    album: clip(item.album?.name),
    url: known ? `https://open.spotify.com/track/${item.id}` : null,
    art: art?.url || null,
    durationMs: Number(item.duration_ms) || 0,
    // Not sent to the browser:
    local: !known,
    isrc: /^[A-Za-z0-9]{12}$/.test(item.external_ids?.isrc || '') ? item.external_ids.isrc.toUpperCase() : null,
    year: Number(String(item.album?.release_date || '').slice(0, 4)) || null,
  };
}

function pollDelay(snapshot) {
  if (snapshot.bridge) {
    const rest = every(snapshot.bridge);
    if (!snapshot.playing) return snapshot.seen - (snapshot.quietSince || snapshot.seen) < 5 * 60_000 ? rest : rest * 4;
    const left = snapshot.track?.durationMs ? snapshot.at + snapshot.track.durationMs - snapshot.seen : 0;
    return left > 0 ? Math.max(4000, Math.min(rest, left + 1500)) : rest;
  }
  // Quick while someone is listening or about to press play, relaxed after a long silence.
  if (!snapshot.playing) return snapshot.at - (snapshot.quietSince || snapshot.at) < 5 * 60_000 ? 3000 : 10_000;
  if (!snapshot.track) return 4000;
  const left = snapshot.track.durationMs - snapshot.progressMs;
  return Math.min(4000, Math.max(1500, left + 700));
}

function answer(snapshot, facts, retryMs, state) {
  const reply = {
    connected: true,
    playing: false,
    track: null,
    vibe: null,
    retryAfter: Math.max(1, Math.ceil(retryMs / 1000)),
  };
  if (!snapshot) return reply;
  const elapsed = snapshot.playing ? Date.now() - snapshot.at : 0;
  const { track } = snapshot;
  if (!track) return { ...reply, playing: snapshot.playing && elapsed < 60_000 };
  // During a long back-off the song has ended and we do not know what came next.
  if (!snapshot.bridge && snapshot.progressMs + elapsed > track.durationMs + 15_000) return reply;
  const { id, title, artists, album, url, art, durationMs } = track;
  const progressMs = Math.min(durationMs || Infinity, Math.max(0, snapshot.progressMs + elapsed));
  const vibe = facts || track.local ? vibeFor(track, facts) : null;
  const read = state;
  return {
    ...reply,
    ...(read?.pending && snapshot.playing ? { pending: true, retryAfter: 1 } : {}),
    playing: snapshot.playing,
    track: { id, title, artists, album, url, art, durationMs, progressMs },
    vibe: applyDirection(vibe, read?.direction),
  };
}

async function fromCache(env, row, retryMs) {
  const snapshot = await openNow(env, row.id_hash, row.now_enc);
  const track = snapshot?.track;
  const facts = track && !track.local ? await cachedFacts(env, track.id) : null;
  const state = facts ? await directionFor(env, track.id) : null;
  return answer(snapshot, facts, retryMs, state);
}

async function backoffUntil(env) {
  const row = await env.DB.prepare("SELECT value FROM app_state WHERE key = 'spotify_backoff'").first();
  return row?.value || 0;
}

// Spotify limits the whole app, so a 429 pauses every session.
function setBackoff(env, until) {
  return env.DB.prepare(
    `INSERT INTO app_state (key, value) VALUES ('spotify_backoff', ?)
     ON CONFLICT (key) DO UPDATE SET value = MAX(app_state.value, excluded.value)`
  ).bind(until).run();
}

const release = (env, idHash, lock, delay) => env.DB.prepare(
  'UPDATE sessions SET lock_until = 0, next_poll_at = ? WHERE id_hash = ? AND lock_id = ?'
).bind(Date.now() + delay, idHash, lock).run();

const drop = (env, idHash, tokensEnc) => env.DB.prepare(
  'DELETE FROM sessions WHERE id_hash = ? AND tokens_enc = ?'
).bind(idHash, tokensEnc).run();

// Skips, pauses or resumes on whatever device the listener is using.
export async function control(env, ctx, row, action) {
  let tokens = await openTokens(env, row.id_hash, row.tokens_enc);
  if (tokens?.bridge) return 'bridge';
  if (tokens && tokens.expiresAt - Date.now() < 30_000) {
    // Checking the song renews the login.
    await env.DB.prepare('UPDATE sessions SET next_poll_at = 0 WHERE id_hash = ?').bind(row.id_hash).run();
    await currentSong(env, ctx, { ...row, next_poll_at: 0 });
    const again = await env.DB.prepare('SELECT tokens_enc FROM sessions WHERE id_hash = ?').bind(row.id_hash).first();
    tokens = again && await openTokens(env, row.id_hash, again.tokens_enc);
  }
  if (!tokens) return 'signed_out';
  if (!tokens.control) return 'scope';
  if (await backoffUntil(env) > Date.now()) return 'busy';
  const { result, retryMs } = await command(action, tokens.access);
  if (result === 'busy') await setBackoff(env, Date.now() + retryMs);
  return result;
}

// The words of the song this session is playing, never of any other.
export async function currentLyrics(env, row, id) {
  const track = (await openNow(env, row.id_hash, row.now_enc))?.track;
  if (!track || track.local || track.id !== id) return null;
  return lyricsFor(env, track);
}

export async function currentSong(env, ctx, row, fresh = false) {
  const last = fresh ? await openNow(env, row.id_hash, row.now_enc) : null;
  // Someone just came back to the page: skip the normal pause, but never a back-off after an error.
  const seen = last?.seen || last?.at;
  const early = last && row.next_poll_at <= seen + pollDelay(last) + 100 ? seen + (last.bridge ? 3000 : 1000) : row.next_poll_at;
  const bridge = (await openTokens(env, row.id_hash, row.tokens_enc))?.bridge;
  const wait = Math.max(early, bridge ? 0 : await backoffUntil(env)) - Date.now();
  if (wait > 0) return fromCache(env, row, wait);

  // One request per session talks to Spotify, the others get the cached answer.
  const lock = randomToken(12);
  const now = Date.now();
  const mine = await env.DB.prepare(
    `UPDATE sessions SET lock_id = ?, lock_until = ?
     WHERE id_hash = ? AND lock_until <= ? AND next_poll_at = ? RETURNING id_hash, tokens_enc, now_enc`
  ).bind(lock, now + LOCK, row.id_hash, now, row.next_poll_at).first();
  if (!mine) return fromCache(env, row, 2000);

  const work = poll(env, ctx, mine, lock).catch(async () => {
    console.warn('now: poll failed');
    await release(env, mine.id_hash, lock, 15_000);
    return fromCache(env, mine, 15_000);
  });
  // Finish even if the tab closes, or a rotated refresh token could get lost.
  ctx.waitUntil(work.catch(() => {}));
  return work;
}

async function poll(env, ctx, row, lock) {
  const idHash = row.id_hash;
  let tokensEnc = row.tokens_enc;
  let tokens = await openTokens(env, idHash, tokensEnc);
  if (!tokens) {
    await drop(env, idHash, tokensEnc);
    return GONE;
  }

  const later = async (delay) => {
    await release(env, idHash, lock, delay);
    return fromCache(env, row, delay);
  };

  if (tokens.bridge) {
    try {
      const snapshot = await listen(env, tokens, await openNow(env, idHash, row.now_enc));
      return await settle(env, ctx, row, lock, snapshot);
    } catch (err) {
      if (isUnknown(err)) {
        await drop(env, idHash, tokensEnc);
        return GONE;
      }
      return later(isBusy(err) ? 2500 : 15_000);
    }
  }

  // Returns an answer when polling has to stop, otherwise nothing.
  const refresh = async () => {
    const result = await refreshTokens(env, tokens);
    if (result.ok) {
      const { name } = tokens;
      tokens = { ...result.tokens, name };
      const before = tokensEnc;
      tokensEnc = await sealTokens(env, idHash, tokens);
      await env.DB.prepare('UPDATE sessions SET tokens_enc = ? WHERE id_hash = ? AND tokens_enc = ?')
        .bind(tokensEnc, idHash, before).run();
      return null;
    }
    if (result.error === 'invalid_grant') {
      await drop(env, idHash, tokensEnc);
      return GONE;
    }
    if (result.status === 429) await setBackoff(env, Date.now() + result.retryMs);
    return later(result.retryMs);
  };

  let refreshed = false;
  if (tokens.expiresAt - Date.now() < 60_000) {
    const stop = await refresh();
    if (stop) return stop;
    refreshed = true;
  }

  let res = await apiGet('/me/player/currently-playing', tokens.access);
  if (res.status === 401 && !refreshed) {
    const stop = await refresh();
    if (stop) return stop;
    res = await apiGet('/me/player/currently-playing', tokens.access);
  }
  if (res.status === 401) {
    await drop(env, idHash, tokensEnc);
    return GONE;
  }
  if (res.status === 403) {
    // Not on the app's user list (any more). Other 403s can be temporary.
    if (/not (be )?registered/i.test(await res.text())) {
      await drop(env, idHash, tokensEnc);
      return GONE;
    }
    return later(60_000);
  }
  if (res.status === 429) {
    const delay = retryAfterMs(res, 30_000);
    await setBackoff(env, Date.now() + delay);
    return later(delay);
  }
  if (res.status !== 204 && !res.ok) return later(15_000);

  const data = res.status === 204 ? null : await res.json();
  const at = Date.now();
  const snapshot = {
    at,
    playing: Boolean(data?.is_playing),
    kind: data?.currently_playing_type || null,
    track: await toTrack(data?.item),
    progressMs: Math.max(0, Number(data?.progress_ms) || 0),
  };
  const before = await openNow(env, idHash, row.now_enc);
  if (!snapshot.playing) snapshot.quietSince = (before && !before.playing && before.quietSince) || at;
  return settle(env, ctx, row, lock, snapshot);
}

// Stores what is playing and looks up the song.
async function settle(env, ctx, row, lock, snapshot) {
  const idHash = row.id_hash;
  const at = snapshot.seen || snapshot.at;
  const nextPoll = at + pollDelay(snapshot);
  await env.DB.prepare(
    `UPDATE sessions SET now_enc = ?, next_poll_at = ?, idle_expires_at = ?, lock_until = 0
     WHERE id_hash = ? AND lock_id = ?`
  ).bind(await sealNow(env, idHash, snapshot), nextPoll, idleExpiry(at), idHash, lock).run();

  const { track } = snapshot;
  let facts = null;
  let state = null;
  if (track && !track.local) {
    try {
      facts = await cachedFacts(env, track.id) || await lookupFacts(env, ctx, track);
      state = await direct(env, ctx, track, facts, vibeFor(track, facts));
    } catch {
      console.warn('now: track lookup failed');
    }
  }
  return answer(snapshot, facts, nextPoll - Date.now(), state);
}
