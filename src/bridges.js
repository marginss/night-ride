// Listening trackers that say what someone is playing, whatever player they use. Only the public username is needed.
import { sha256 } from './crypto.js';
import { baseTitle, normalise, sameSong } from './enrich.js';

const TIMEOUT = 6000;
const LOOKUP = 2500; // the song has to wait for this one
const HEADERS = { 'User-Agent': 'NightRide/1.0 ( https://marginss.com/nightride )', Accept: 'application/json' };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clip = (text) => String(text || '').trim().slice(0, 300);

class Busy extends Error {}
class Unknown extends Error {}

async function get(url, timeout = TIMEOUT) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeout) });
  if (res.status === 429) throw Object.assign(new Busy(), { rest: Math.min(60, Number(res.headers.get('x-ratelimit-reset-in')) || 10) * 1000 });
  return res;
}

// Each service has a request limit for the whole app, so everyone takes turns. This books the next free one and waits for it.
const PATIENCE = 1500;
async function turn(env, key, gap) {
  const now = Date.now();
  const row = await env.DB.prepare(
    `INSERT INTO app_state (key, value) VALUES (?1, ?2 + ?3)
     ON CONFLICT (key) DO UPDATE SET value = MAX(app_state.value, ?2) + ?3 WHERE app_state.value <= ?2 + ?4 RETURNING value`
  ).bind(key, now, gap, PATIENCE).first();
  if (!row) throw new Busy();
  const wait = row.value - gap - now;
  if (wait > 0) await pause(wait);
}

// The service wants a break: nobody gets a turn until it is over.
const rest = (env, key, ms) => env.DB.prepare('UPDATE app_state SET value = MAX(value, ?) WHERE key = ?').bind(Date.now() + PATIENCE + ms, key).run();

const LASTFM_PER_MONTH = 48_000; // their limit is 50,000

async function lastfmQuota(env) {
  const date = new Date(Date.now());
  const month = date.getUTCFullYear() * 12 + date.getUTCMonth();
  const row = await env.DB.prepare(
    `INSERT INTO app_state (key, value) VALUES ('lastfm_month', ?1 * 1000000 + 1)
     ON CONFLICT (key) DO UPDATE SET value = CASE WHEN app_state.value / 1000000 = ?1 THEN app_state.value + 1 ELSE ?1 * 1000000 + 1 END
     RETURNING value`
  ).bind(month).first();
  if (row.value % 1000000 > LASTFM_PER_MONTH) throw new Busy();
}

const SERVICES = {
  listenbrainz: {
    name: 'ListenBrainz',
    every: 5000,
    enabled: () => true,
    valid: (user) => user.length <= 64 && !/[\p{Cc}/\\?#]/u.test(user),
    page: (user) => `https://listenbrainz.org/user/${encodeURIComponent(user)}/`,
    async playing(env, user) {
      await turn(env, 'listenbrainz_next', 400); // they allow 30 in 10 seconds
      const res = await get(`https://api.listenbrainz.org/1/user/${encodeURIComponent(user)}/playing-now`).catch(async (err) => {
        if (err.rest) await rest(env, 'listenbrainz_next', err.rest);
        throw err;
      });
      if (res.status === 404) throw new Unknown();
      if (!res.ok) throw new Error('listenbrainz');
      const meta = (await res.json())?.payload?.listens?.[0]?.track_metadata;
      if (!meta?.track_name || !meta.artist_name) return null;
      const info = meta.additional_info || {};
      const artists = Array.isArray(info.artist_names) && info.artist_names.length ? info.artist_names : [meta.artist_name];
      return { title: meta.track_name, artists, album: meta.release_name, durationMs: Number(info.duration_ms) || Number(info.duration) * 1000 || 0 };
    },
  },
  lastfm: {
    name: 'Last.fm',
    every: 15_000,
    enabled: (env) => Boolean(env.LASTFM_KEY),
    valid: (user) => /^[A-Za-z][\w-]{1,14}$/.test(user),
    page: (user) => `https://www.last.fm/user/${encodeURIComponent(user)}`,
    async playing(env, user) {
      await turn(env, 'lastfm_next', 550);
      await lastfmQuota(env);
      const query = new URLSearchParams({ method: 'user.getrecenttracks', user, limit: '1', format: 'json', api_key: env.LASTFM_KEY });
      const res = await get(`https://ws.audioscrobbler.com/2.0/?${query}`);
      const data = await res.json().catch(() => ({}));
      if (data.error === 6) throw new Unknown();
      if (data.error === 17) throw new Unknown(); // the listener hides recent tracks
      if (data.error === 29) throw new Busy();
      if (!res.ok || data.error) throw new Error('lastfm');
      const track = [data.recenttracks?.track || []].flat()[0];
      if (track?.['@attr']?.nowplaying !== 'true' || !track.name || !track.artist?.['#text']) return null;
      return { title: track.name, artists: [track.artist['#text']], album: track.album?.['#text'], durationMs: 0 };
    },
  },
};

export const available = (env) => Object.keys(SERVICES).filter((id) => SERVICES[id].enabled(env));
export const every = (id) => SERVICES[id]?.every || 15_000;

// Is there such a listener? -> 'ok' | 'unknown' | 'busy' | 'error'
export async function checkListener(env, id, user) {
  const service = Object.hasOwn(SERVICES, id) ? SERVICES[id] : null;
  if (!service?.enabled(env) || !service.valid(user)) return 'unknown';
  for (let tries = 0; ; tries++) {
    try {
      await service.playing(env, user);
      return 'ok';
    } catch (err) {
      if (err instanceof Unknown) return 'unknown';
      if (!(err instanceof Busy)) return 'error';
      if (tries > 2) return 'busy';
      await pause(700);
    }
  }
}

// Shops and libraries that can prove a song exists and know its length.
const search = (url, query) => get(`${url}?${new URLSearchParams(query)}`, LOOKUP).then((res) => (res.ok ? res.json() : null)).catch(() => null);
const SHOPS = {
  strict: async (artist, title) => fromDeezer(await search('https://api.deezer.com/search', { q: `artist:${quoted(artist)} track:${quoted(title)}`, limit: '5' })),
  loose: async (artist, title) => fromDeezer(await search('https://api.deezer.com/search', { q: `${artist} ${title}`, limit: '10' })),
  itunes: async (artist, title) => fromItunes(await search('https://itunes.apple.com/search', { term: `${artist} ${title}`, entity: 'song', limit: '10' })),
  words: async (artist, title) => (await search('https://lrclib.net/api/search', { track_name: title, artist_name: artist }))?.map?.((hit) => ({ title: hit.trackName, artist: hit.artistName, seconds: hit.duration })),
};
const quoted = (text) => `"${String(text).replace(/["\\]/g, ' ')}"`;
const fromItunes = (data) => data?.results?.map((hit) => ({ title: hit.trackName, artist: hit.artistName, seconds: hit.trackTimeMillis / 1000 }));
const fromDeezer = (data) => (Array.isArray(data?.data) ? data.data.map((hit) => ({ title: hit.title, artist: hit.artist?.name, seconds: hit.duration, album: hit.album?.id })) : undefined);

// These services know the name of a song but rarely its length. Being listed also proves that the song exists.
// Several songs are several guesses at the same one, the likeliest first.
// -> the hit with its guess and all lengths it is listed with, null if nobody lists it, undefined if there was no answer
export async function lookUp(...songs) {
  const ask = (song, shop) => SHOPS[shop](song.artists[0], song.title);
  const best = (song, hits) => {
    const gap = (hit) => (song.durationMs ? Math.abs(hit.seconds * 1000 - song.durationMs) : 0);
    const same = (hits || []).filter((hit) => sameSong(song, hit.title, hit.artist) && hit.seconds > 0).sort((a, b) => gap(a) - gap(b));
    return same[0] && { ...same[0], song, lengths: [...new Set(same.map((hit) => Math.round(hit.seconds)))] };
  };
  let silent = false;
  // The strict search comes first for every guess. Open libraries also list songs with title and artist mixed up.
  for (const song of songs) {
    const hits = await ask(song, 'strict'), hit = best(song, hits);
    if (hit) return hit;
    silent ||= !hits;
  }
  // Small artists are often missing in one place and listed in another.
  for (const song of songs) {
    const others = await Promise.all(['loose', 'itunes', 'words'].map((shop) => ask(song, shop)));
    for (const hits of others) { const hit = best(song, hits); if (hit) return hit; }
    silent ||= !others.every(Boolean);
  }
  return silent ? undefined : null;
}

// The id comes from the names alone, so nobody can file words under another song.
export const songId = async (artist, title) => `song-${(await sha256(`${normalise(artist)}|${baseTitle(title)}|${normalise(title)}`)).slice(0, 24).replace(/_/g, '-')}`;

// Who sings this? Many songs share a title, so two shops have to name the same single artist.
export async function lookUpTitle(title) {
  const shops = await Promise.all([
    search('https://api.deezer.com/search', { q: `track:${quoted(title)}`, limit: '50' }).then(fromDeezer),
    search('https://itunes.apple.com/search', { term: title, entity: 'song', attribute: 'songTerm', limit: '50' }).then(fromItunes),
  ]);
  if (!shops.every(Boolean)) return undefined;
  const [deezer, itunes] = shops.map((hits) => hits.filter((hit) => hit.artist && hit.seconds > 0 && normalise(hit.title) === normalise(title)));
  const artists = new Set([...deezer, ...itunes].map((hit) => normalise(hit.artist)));
  return deezer.length && itunes.length && artists.size === 1 ? deezer[0] : null;
}

const nameOf = (song) => `${normalise(song.artists[0])}|${normalise(song.title)}`;

// What the listener is playing now, on top of what we knew a moment ago.
export async function listen(env, { bridge, user }, before) {
  const service = SERVICES[bridge];
  if (!service?.enabled(env)) throw new Unknown();
  const now = Date.now();
  const raw = await service.playing(env, user);
  const last = before?.track;
  if (!raw) {
    const played = last && before.playing ? now - before.at : 0;
    // Between two songs the service is silent for a moment. That is not a pause.
    const gap = last?.durationMs && played > last.durationMs - 15_000 && played < last.durationMs + 20_000;
    if (gap) return { ...before, seen: now };
    return { bridge, at: now, seen: now, playing: false, track: last || null, progressMs: before?.playing ? played : before?.progressMs || 0, quietSince: (!before?.playing && before?.quietSince) || now };
  }
  const song = { title: clip(raw.title), artists: raw.artists.map(clip).filter(Boolean).slice(0, 10), album: clip(raw.album), durationMs: raw.durationMs };
  const name = nameOf(song);
  const again = last?.key === name;
  if (again && !last.unsure) {
    if (!before.playing) return { bridge, at: now - before.progressMs, seen: now, playing: true, track: last, progressMs: 0 };
    // Still the same song long after its end: it is on repeat.
    const repeat = last.durationMs && now - before.at > last.durationMs + 5000;
    return { ...before, at: repeat ? before.at + last.durationMs : before.at, seen: now };
  }
  const hit = await lookUp(song);
  const track = {
    id: await songId(song.artists[0], song.title),
    key: name,
    title: song.title,
    artists: song.artists,
    album: song.album,
    url: service.page(user),
    art: null,
    durationMs: hit ? Math.round(hit.seconds * 1000) : Math.min(Math.max(song.durationMs, 0), 3600_000),
    local: !hit,
    unsure: hit === undefined, // ask once more at the next check
    deezer: Number(hit?.album) || null,
    isrc: null,
    year: null,
  };
  return { bridge, at: again && before.playing ? before.at : now, seen: now, playing: true, track, progressMs: 0 };
}

export const isBusy = (err) => err instanceof Busy;
export const isUnknown = (err) => err instanceof Unknown;
