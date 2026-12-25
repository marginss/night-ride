import { resolveVibe } from './vibe/index.js';

const BUDGET = 1800; // how long a request may wait
const SLOW = 8000; // how long a single lookup may run in the background
const DAY = 86400_000;
const TTL_FULL = 90 * DAY;
const TTL_EMPTY = 7 * DAY; // every source answered, none knew a genre
const TTL_PARTIAL = 10 * 60_000;
const CLAIM = 30_000; // one lookup of a song at a time
const FEATURES = [
  'energy', 'valence', 'danceability', 'acousticness', 'instrumentalness',
  'liveness', 'speechiness', 'loudness', 'tempo', 'key', 'mode',
];
const USER_AGENT = 'NightRide/1.0 ( https://marginss.com/nightride )';

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function deadline(promise, ms) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

export function normalise(text) {
  return String(text || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// "Song (feat. X) - Remastered 2011" -> "song"
export function baseTitle(title) {
  const text = String(title || '')
    .replace(/\s[-–]\s.*\b(remaster(ed)?|version|edit|mix|live|mono|stereo|deluxe|bonus(track)?|from)\b.*$/i, '')
    .replace(/[([][^)\]]*\b(feat|ft|featuring|with|remaster(ed)?|version|edit|live|mono|stereo|bonus(track)?|from)\b[^)\]]*[)\]]/gi, '');
  return normalise(text) || normalise(title);
}

export function sameSong(track, title, artist) {
  if (!title || !artist || baseTitle(title) !== baseTitle(track.title)) return false;
  const theirs = ` ${normalise(artist)} `;
  return track.artists.some((name) => {
    const ours = ` ${normalise(name)} `;
    return ours.trim() !== '' && theirs.trim() !== '' && (theirs.includes(ours) || ours.includes(theirs));
  });
}

async function getJson(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(SLOW) });
  if (!res.ok) throw new Error(`lookup ${res.status}`);
  return res.json();
}

const yearOf = (date) => Number(/^(\d{4})/.exec(date || '')?.[1]) || null;
const quoted = (text) => `"${String(text).replace(/["\\]/g, ' ')}"`;

async function reccobeats(track) {
  if (track.id.startsWith('song-')) return {}; // not a Spotify id
  const data = await getJson(`https://api.reccobeats.com/v1/audio-features?ids=${encodeURIComponent(track.id)}`);
  const row = data?.content?.[0];
  if (!row) return {};
  const features = {};
  for (const name of FEATURES) if (Number.isFinite(row[name])) features[name] = row[name];
  return { features };
}

async function itunes(track) {
  const query = new URLSearchParams({ term: `${track.artists[0]} ${track.title}`, entity: 'song', limit: '5' });
  const data = await getJson(`https://itunes.apple.com/search?${query}`);
  const hit = data?.results?.find((r) => sameSong(track, r.trackName, r.artistName));
  return hit ? { genres: [hit.primaryGenreName], year: yearOf(hit.releaseDate) } : {};
}

// Deezer reports errors in a 200 body; 800 means "not found".
async function deezerGet(path) {
  const data = await getJson(`https://api.deezer.com${path}`);
  if (data?.error && data.error.code !== 800) throw new Error('lookup deezer');
  return data?.error ? null : data;
}

async function deezer(track) {
  // Tracker songs were already found on Deezer once.
  let song = track.deezer ? { album: { id: track.deezer } } : track.isrc ? await deezerGet(`/track/isrc:${encodeURIComponent(track.isrc)}`) : null;
  if (!song) {
    const q = `artist:${quoted(track.artists[0])} track:${quoted(track.title)}`;
    const found = await deezerGet(`/search?${new URLSearchParams({ q, limit: '5' })}`);
    song = found?.data?.find((r) => sameSong(track, r.title, r.artist?.name));
  }
  if (!song?.album?.id) return {};
  const album = await deezerGet(`/album/${Number(song.album.id)}`);
  return {
    genres: (album?.genres?.data || []).map((g) => g.name),
    year: yearOf(album?.release_date),
    features: song.bpm > 0 ? { tempo: song.bpm } : undefined,
  };
}

// MusicBrainz allows one request a second, so all isolates share a slot in D1.
async function musicbrainzSlot(env) {
  for (let i = 0; i < 4; i++) {
    const now = Date.now();
    const slot = await env.DB.prepare(
      `INSERT INTO app_state (key, value) VALUES ('musicbrainz_next', ?1)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE app_state.value <= ?2 RETURNING value`
    ).bind(now + 1200, now).first();
    if (slot) return true;
    await pause(1300);
  }
  return false;
}

async function musicbrainz(env, track) {
  if (!(await musicbrainzSlot(env))) return {};
  const base = 'https://musicbrainz.org/ws/2';
  const headers = { 'User-Agent': USER_AGENT, Accept: 'application/json' };
  let recordings;
  if (track.isrc) {
    // The isrc resource takes tags but rejects inc=genres.
    const data = await getJson(`${base}/isrc/${encodeURIComponent(track.isrc)}?inc=artist-credits+tags&fmt=json`, headers);
    recordings = data?.recordings;
  } else {
    const query = `artist:${quoted(track.artists[0])} AND recording:${quoted(track.title)}`;
    const data = await getJson(`${base}/recording?${new URLSearchParams({ query, fmt: 'json', limit: '3' })}`, headers);
    recordings = data?.recordings?.filter((r) => sameSong(track, r.title, r['artist-credit']?.[0]?.name));
  }
  const recording = recordings?.[0];
  if (!recording) return {};
  const tags = [...(recording.tags || []), ...(recording['artist-credit']?.[0]?.artist?.tags || [])];
  return {
    genres: tags.filter((t) => t.count >= 2).sort((a, b) => b.count - a.count).slice(0, 8).map((t) => t.name),
    year: yearOf(recording['first-release-date']),
  };
}

function merge(track, parts) {
  const genres = new Set();
  const years = [track.year];
  let features = {};
  for (const part of parts) {
    if (!part) continue;
    for (const name of part.genres || []) {
      const genre = String(name || '').toLowerCase().trim().slice(0, 60);
      if (genre) genres.add(genre);
    }
    years.push(part.year);
    // The first source with a value wins.
    features = { ...part.features, ...features };
  }
  // Reissues carry later dates, the earliest one is closest to the original.
  const known = years.filter((y) => y > 1850);
  return {
    genres: [...genres].slice(0, 16),
    features: Object.keys(features).length ? features : null,
    year: known.length ? Math.min(...known) : null,
  };
}

function saveFacts(env, id, facts, complete) {
  const useful = facts.genres.length && facts.features;
  const ttl = !complete ? TTL_PARTIAL : useful ? TTL_FULL : TTL_EMPTY;
  return env.DB.prepare(
    `INSERT INTO track_vibes (track_id, facts, complete, expires_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (track_id) DO UPDATE SET facts = excluded.facts, complete = excluded.complete, expires_at = excluded.expires_at`
  ).bind(id, JSON.stringify(facts), complete ? 1 : 0, Date.now() + ttl).run();
}

// Old facts are still good for an answer, so they are read too.
export const factsQuery = (env, id) => env.DB.prepare('SELECT facts, expires_at FROM track_vibes WHERE track_id = ?').bind(id);

// -> { facts, stale }
export function factsOf(row) {
  const facts = row ? JSON.parse(row.facts) : null;
  return { facts: facts?.genres ? facts : null, stale: !row || row.expires_at <= Date.now() };
}

export async function factsFor(env, ctx, track) {
  const { facts, stale } = factsOf(await factsQuery(env, track.id).first());
  return facts && !stale ? facts : lookupFacts(env, ctx, track);
}

// Brings missing or old facts up to date while the listener already has an answer.
export async function refreshFacts(env, ctx, track) {
  const now = Date.now();
  const mine = await env.DB.prepare(
    `INSERT INTO track_vibes (track_id, facts, complete, expires_at) VALUES (?1, '{}', 0, ?2 + ?3)
     ON CONFLICT (track_id) DO UPDATE SET expires_at = excluded.expires_at WHERE track_vibes.expires_at <= ?2 RETURNING track_id`
  ).bind(track.id, now, CLAIM).first();
  if (mine) await lookupFacts(env, ctx, track);
}

// Waits up to the budget, then lets the remaining lookups finish in the background.
export async function lookupFacts(env, ctx, track, budget = BUDGET) {
  const sources = [reccobeats, itunes, deezer];
  const parts = sources.map(() => null);
  let failed = false;
  const main = Promise.all(sources.map(async (source, i) => {
    try {
      parts[i] = await deadline(source(track), SLOW);
    } catch {
      failed = true;
    }
  }));

  let timer;
  const inTime = await Promise.race([
    main.then(() => true),
    new Promise((resolve) => { timer = setTimeout(resolve, budget, false); }),
  ]);
  clearTimeout(timer);

  const facts = merge(track, parts);
  const saved = saveFacts(env, track.id, facts, inTime && !failed);

  ctx.waitUntil((async () => {
    await Promise.all([saved, main]);
    if (!inTime) await saveFacts(env, track.id, merge(track, parts), !failed);
    // Often busy, so ask twice.
    const extra = await musicbrainz(env, track).catch(() => musicbrainz(env, track)).catch(() => null);
    if (extra?.genres?.length || extra?.year) {
      await saveFacts(env, track.id, merge(track, [...parts, extra]), !failed);
    }
  })().catch(() => console.warn('track lookup: could not save')));
  return facts;
}

export function vibeFor(track, facts) {
  try {
    return resolveVibe({
      title: track.title,
      artists: track.artists,
      album: track.album,
      genres: facts?.genres || [],
      features: facts?.features || null,
      year: facts?.year || track.year || null,
    }) || null;
  } catch {
    console.warn('vibe: resolver failed');
    return null;
  }
}
