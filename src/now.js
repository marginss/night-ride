import { every, isBusy, isUnknown, listen } from './bridges.js';
import { randomToken, sha256 } from './crypto.js';
import { applyDirection, direct, directionOf, directionQuery, roomAhead } from './director.js';
import { factsOf, factsQuery, lookupFacts, refreshFacts, vibeFor } from './enrich.js';
import { lyricsFor } from './lyrics.js';
import { idleExpiry, openNow, openTokens, sealNow, sealTokens } from './session.js';
import { apiGet, command, refreshTokens, retryAfterMs } from './spotify.js';

// Longer than every request made while holding the lock.
const LOCK = 30_000;
const WATCH = 1500; // a request waits this long for the first scene to be written
const AHEAD = 12_000; // into a song, when its own scenes are done, the next one gets read
const GONE = { connected: false, playing: false, track: null, vibe: null, retryAfter: 60 };

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clip = (text) => String(text || '').slice(0, 300);

export async function toTrack(item) {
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
  return {
    ...reply,
    ...(state?.pending && snapshot.playing ? { pending: true, retryAfter: 1 } : {}),
    ...(state?.more && snapshot.playing ? { more: true, retryAfter: 1 } : {}),
    playing: snapshot.playing,
    track: { id, title, artists, album, url, art, durationMs, progressMs },
    vibe: applyDirection(vibeFor(track, facts), state?.direction),
  };
}

async function fromCache(env, row, retryMs) {
  const snapshot = await openNow(env, row.id_hash, row.now_enc);
  const track = snapshot?.track;
  if (!track || track.local) return answer(snapshot, null, retryMs, null);
  const started = Date.now();
  const { facts, state } = await watch(env, track.id, await known(env, track.id), started + (snapshot.playing ? Math.min(WATCH, retryMs) : 0));
  return answer(snapshot, facts, Math.max(1000, retryMs - (Date.now() - started)), state);
}

// Waits a moment for the first scene of a song that is being read.
async function watch(env, id, seen, until) {
  while (seen.state.pending && Date.now() + 250 < until) {
    await pause(250);
    seen = await known(env, id);
  }
  return seen;
}

// Everything stored about a song, in one trip together with what else there is to do.
async function known(env, id, ...first) {
  const results = await env.DB.batch([...first, factsQuery(env, id), directionQuery(env, id)]);
  const [facts, direction] = results.slice(-2).map((r) => r.results[0] || null);
  return { ...factsOf(facts), state: directionOf(direction) };
}

// Gets a song that is about to play ready: facts, words and scenes.
async function readAhead(env, ctx, access) {
  if (!env.AI || !(await roomAhead(env))) return;
  const res = await apiGet('/me/player/queue', access);
  if (res.status === 429) await setBackoff(env, Date.now() + retryAfterMs(res, 30_000));
  if (!res.ok) return;
  const next = await toTrack((await res.json())?.queue?.[0]);
  if (!next || next.local) return;
  const { facts, stale, state } = await known(env, next.id);
  if (!state.known) await direct(env, ctx, next, stale ? null : facts);
  else if (stale) await refreshFacts(env, ctx, next);
}

export async function backoffUntil(env) {
  const row = await env.DB.prepare("SELECT value FROM app_state WHERE key = 'spotify_backoff'").first();
  return row?.value || 0;
}

// Spotify limits the whole app, so a 429 pauses every session.
export function setBackoff(env, until) {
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
  const early = last && row.next_poll_at <= seen + pollDelay(last) + 100 ? seen + (last.bridge ? 1500 : 1000) : row.next_poll_at;
  const bridge = (await openTokens(env, row.id_hash, row.tokens_enc))?.bridge;
  const wait = Math.max(early, bridge ? 0 : row.backoff || 0) - Date.now();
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
  // Once per song, a while after it began: early enough to be ready, late enough to skip through a list.
  const { track } = snapshot, same = track && before?.track?.id === track.id;
  snapshot.since = (same && before.since) || at;
  snapshot.ahead = Boolean(same && before.ahead);
  if (tokens.queue && snapshot.playing && same && !snapshot.ahead && at - snapshot.since >= AHEAD) {
    snapshot.ahead = true;
    ctx.waitUntil(readAhead(env, ctx, tokens.access).catch(() => console.warn('now: could not read ahead')));
  }
  return settle(env, ctx, row, lock, snapshot);
}

// Stores what is playing and looks up the song.
async function settle(env, ctx, row, lock, snapshot) {
  const idHash = row.id_hash;
  const at = snapshot.seen || snapshot.at;
  const nextPoll = at + pollDelay(snapshot);
  const store = env.DB.prepare(
    `UPDATE sessions SET now_enc = ?, next_poll_at = ?, idle_expires_at = ?, lock_until = 0
     WHERE id_hash = ? AND lock_id = ?`
  ).bind(await sealNow(env, idHash, snapshot), nextPoll, idleExpiry(at), idHash, lock);

  const { track } = snapshot;
  if (!track || track.local) {
    await store.run();
    return answer(snapshot, null, nextPoll - Date.now(), null);
  }
  const { facts, state } = await study(env, ctx, track, await known(env, track.id, store));
  return answer(snapshot, facts, nextPoll - Date.now(), state);
}

// Starts whatever is still missing about a song: its scenes, or genre and sound.
async function study(env, ctx, track, { facts, stale, state }, read = true) {
  try {
    if (!state.known && env.AI && read) state = await direct(env, ctx, track, stale ? null : facts);
    else if (stale) {
      // Known scenes need no facts, and old facts beat waiting. Otherwise genre and sound have to pick the scenes.
      if (facts || state.direction) ctx.waitUntil(refreshFacts(env, ctx, track).catch(() => console.warn('now: could not refresh facts')));
      else if (!state.pending) facts = await lookupFacts(env, ctx, track);
    }
  } catch {
    console.warn('now: track lookup failed');
  }
  return { facts, state };
}

// The same answer for a song that plays in the browser itself, which knows best when it began.
// ahead: it comes next, so it must not use up what is kept for songs that are playing. mayRead: has this visitor any new songs left?
export async function playedHere(env, ctx, track, { ahead, mayRead }) {
  const snapshot = { bridge: 'player', at: Date.now(), playing: true, progressMs: 0, track };
  if (track.local) return answer(snapshot, null, 60_000, null);
  let seen = await known(env, track.id);
  const unread = env.AI && !seen.state.known;
  const read = !unread || ((!ahead || await roomAhead(env)) && await mayRead());
  if (!seen.state.pending) seen = { ...seen, ...await study(env, ctx, track, seen, read) };
  if (unread && !read) return answer(snapshot, seen.facts, ahead ? 60_000 : 20_000, seen.state);
  const { facts, state } = ahead ? seen : await watch(env, track.id, seen, Date.now() + WATCH);
  return answer(snapshot, facts, 60_000, state);
}
