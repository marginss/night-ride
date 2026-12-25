import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

// A fixed resolver keeps these tests independent of the real vibe rules.
const STUB = `export const resolveVibe = (song) => ({ seen: song });`;
registerHooks({
  resolve(specifier, context, next) {
    return specifier === './vibe/index.js' ? { url: 'stub:vibe', shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    return url === 'stub:vibe' ? { format: 'module', source: STUB, shortCircuit: true } : next(url, context);
  },
});

export const ORIGIN = 'https://marginss.com';
export const TRACK_ID = '3n3Ppam7vgaVa1iaRUc9Lp';

// The part of the D1 API the worker uses, on top of node:sqlite.
export function fakeD1() {
  const db = new DatabaseSync(':memory:');
  for (const file of ['0001_spotify.sql', '0002_lyrics.sql', '0003_songs.sql']) db.exec(fs.readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ success: true, meta: { changes: db.prepare(sql).run(...args).changes } }),
  });
  return { raw: db, prepare: (sql) => statement(sql), batch: (list) => Promise.all(list.map((s) => s.all())) };
}

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

export function song(over = {}) {
  return {
    is_playing: true,
    progress_ms: 30_000,
    currently_playing_type: 'track',
    item: {
      type: 'track', id: TRACK_ID, name: 'Mr. Brightside', is_local: false, duration_ms: 223_000,
      artists: [{ name: 'The Killers' }],
      external_ids: { isrc: 'USIR20400274' },
      album: {
        name: 'Hot Fuss', release_date: '2004-06-07',
        images: [{ url: 'https://i.scdn.co/image/big', width: 640 }, { url: 'https://i.scdn.co/image/mid', width: 300 }, { url: 'https://i.scdn.co/image/tiny', width: 64 }],
      },
    },
    ...over,
  };
}

// What ListenBrainz says about a listener.
export const listening = (title, artist) => ({
  payload: { count: title ? 1 : 0, playing_now: true, listens: title ? [{ track_metadata: { track_name: title, artist_name: artist, release_name: 'Hot Fuss', additional_info: {} } }] : [] },
});

// Mocked outside world. Replace single handlers per test.
export function world(t) {
  const calls = [];
  const mock = {
    calls,
    count: (part) => calls.filter((c) => c.url.includes(part)).length,
    exchange: () => json({ access_token: 'ACCESS-1', refresh_token: 'REFRESH-1', expires_in: 3600, scope: 'user-read-currently-playing user-modify-playback-state user-read-playback-state' }),
    refresh: () => json({ access_token: 'ACCESS-2', refresh_token: 'REFRESH-2', expires_in: 3600 }),
    me: () => json({ id: 'private-id', display_name: 'River' }),
    playing: () => json(song()),
    queue: () => json({ queue: [] }),
    command: () => new Response(null, { status: 204 }),
    app: () => json({ access_token: 'APP-1', expires_in: 3600 }),
    track: () => json(song().item),
    video: () => json({ title: 'The Killers - Mr. Brightside (Official Music Video)', author_name: 'TheKillersVEVO' }),
    embed: () => json({ title: 'Mr. Brightside' }),
    reccoTrack: () => json({ content: [] }),
    recco: () => json({ content: [{ energy: 0.9, valence: 0.2, tempo: 148, isrc: 'x' }] }),
    itunes: () => json({ results: [
      { artistName: 'Karaoke Crew', trackName: 'Mr. Brightside', primaryGenreName: 'Karaoke', releaseDate: '1999-01-01' },
      { artistName: 'The Killers', trackName: 'Mr. Brightside', primaryGenreName: 'Rock', releaseDate: '2003-09-23' },
    ] }),
    deezerTrack: () => json({ id: 1, bpm: 148.2, album: { id: 7 } }),
    deezerAlbum: () => json({ genres: { data: [{ name: 'Alternative' }] }, release_date: '2007-09-17' }),
    lrclib: () => json({ trackName: 'Mr. Brightside', artistName: 'The Killers', duration: 223, plainLyrics: 'la la', syncedLyrics: '[00:10.50] first line\n[00:14.00]\n[00:15.25] second line' }),
    musicbrainz: () => json({ recordings: [] }),
    deezerSearch: () => json({ data: [{ title: 'Mr. Brightside', artist: { name: 'The Killers' }, duration: 223, album: { id: 7 } }] }),
    listenbrainz: () => json(listening('Mr. Brightside', 'The Killers')),
    lastfm: () => json({ recenttracks: { track: [{ name: 'Mr. Brightside', artist: { '#text': 'The Killers' }, album: { '#text': 'Hot Fuss' }, '@attr': { nowplaying: 'true' } }] } }),
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const call = { url, headers: new Headers(init.headers), body: init.body ? new URLSearchParams(init.body) : null };
    calls.push(call);
    if (url === 'https://accounts.spotify.com/api/token') {
      const grant = call.body.get('grant_type');
      return grant === 'refresh_token' ? mock.refresh(call) : grant === 'client_credentials' ? mock.app(call) : mock.exchange(call);
    }
    if (url === 'https://api.spotify.com/v1/me') return mock.me(call);
    if (url === 'https://api.spotify.com/v1/me/player/currently-playing') return mock.playing(call);
    if (url === 'https://api.spotify.com/v1/me/player/queue') return mock.queue(call);
    if (url.startsWith('https://api.spotify.com/v1/me/player/')) return mock.command(init.method, url.split('/').pop(), call);
    if (url.startsWith('https://api.spotify.com/v1/tracks/')) return mock.track(call);
    const { host, pathname } = new URL(url);
    if (host === 'www.youtube.com' && pathname === '/oembed') return mock.video(call);
    if (host === 'open.spotify.com' && pathname === '/oembed') return mock.embed(call);
    if (host === 'api.reccobeats.com') return pathname === '/v1/track' ? mock.reccoTrack(call) : mock.recco(call);
    if (host === 'itunes.apple.com') return mock.itunes(call);
    if (host === 'api.deezer.com') return pathname.startsWith('/album/') ? mock.deezerAlbum(call) : pathname === '/search' ? mock.deezerSearch(call) : mock.deezerTrack(call);
    if (host === 'api.listenbrainz.org') return mock.listenbrainz(call);
    if (host === 'ws.audioscrobbler.com') return mock.lastfm(call);
    if (host === 'lrclib.net') return mock.lrclib(call);
    if (host === 'musicbrainz.org') return mock.musicbrainz(call);
    throw new Error(`unexpected request to ${host}`);
  };
  const realNow = Date.now;
  let shift = 0;
  Date.now = () => realNow() + shift;
  mock.advance = (ms) => { shift += ms; };
  mock.logs = [];
  const { warn, error } = console;
  console.warn = console.error = (...args) => mock.logs.push(args.join(' '));
  t.after(() => {
    globalThis.fetch = realFetch;
    Date.now = realNow;
    Object.assign(console, { warn, error });
  });
  return mock;
}

export const { default: worker } = await import('../worker.js');

// A browser with a cookie jar that knows about cookie paths.
export function browser(env) {
  const jar = new Map();
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p) };
  const send = async (path, init = {}) => {
    const headers = new Headers(init.headers);
    const cookies = [...jar].filter(([, c]) => path.startsWith(c.path)).map(([name, c]) => `${name}=${c.value}`);
    if (cookies.length) headers.set('Cookie', cookies.join('; '));
    const res = await worker.fetch(new Request(ORIGIN + path, { ...init, headers }), env, ctx);
    for (const line of res.headers.getSetCookie()) {
      const [, name, value, cookiePath, age] = /^([^=]+)=([^;]*); Path=([^;]+); Max-Age=(\d+); HttpOnly; Secure; SameSite=Lax$/.exec(line);
      if (age === '0') jar.delete(name);
      else jar.set(name, { value, path: cookiePath });
    }
    return res;
  };
  const api = (path, init) => send(`/nightride/api/${path}`, init);
  return {
    jar,
    send,
    api,
    settle: async () => { while (pending.length) await pending.shift(); },
    get: async (path) => (await api(path)).json(),
    login: async () => new URL((await api('spotify/login')).headers.get('Location')),
    async connect() {
      const state = (await this.login()).searchParams.get('state');
      return api(`spotify/callback?code=CODE&state=${state}`);
    },
    link: async (service, name, headers = { Origin: ORIGIN, 'X-Night-Ride': '1' }) => (await api(`link?${new URLSearchParams({ with: service, user: name })}`, { method: 'POST', headers })).json(),
    disconnect: (headers = { Origin: ORIGIN, 'X-Night-Ride': '1' }) => api('spotify/disconnect', { method: 'POST', headers }),
  };
}

export function makeEnv(over = {}) {
  return {
    DB: fakeD1(),
    SPOTIFY_CLIENT_ID: 'client',
    SESSION_KEY: 'test-only-key-test-only-key-test-only-key',
    SPOTIFY_REDIRECT_URI: `${ORIGIN}/nightride/api/spotify/callback`,
    ...over,
  };
}
