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
export const VIDEO = 'gGdGFtwCNBE';

// The part of the D1 API the worker uses, on top of node:sqlite.
export function fakeD1() {
  const db = new DatabaseSync(':memory:');
  for (const file of ['0001_spotify.sql', '0002_lyrics.sql', '0003_songs.sql', '0004_drop_logins.sql']) db.exec(fs.readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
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

// Mocked outside world. Replace single handlers per test.
export function world(t) {
  const calls = [];
  const mock = {
    calls,
    count: (part) => calls.filter((c) => c.url.includes(part)).length,
    video: () => json({ title: 'The Killers - Mr. Brightside (Official Music Video)', author_name: 'TheKillersVEVO' }),
    itunes: () => json({ results: [
      { artistName: 'Karaoke Crew', trackName: 'Mr. Brightside', primaryGenreName: 'Karaoke', releaseDate: '1999-01-01' },
      { artistName: 'The Killers', trackName: 'Mr. Brightside', primaryGenreName: 'Rock', releaseDate: '2003-09-23' },
    ] }),
    deezerTrack: () => json({ id: 1, bpm: 148.2, album: { id: 7 } }),
    deezerAlbum: () => json({ genres: { data: [{ name: 'Alternative' }] }, release_date: '2007-09-17' }),
    lrclib: () => json({ trackName: 'Mr. Brightside', artistName: 'The Killers', duration: 223, plainLyrics: 'la la', syncedLyrics: '[00:10.50] first line\n[00:14.00]\n[00:15.25] second line' }),
    musicbrainz: () => json({ recordings: [] }),
    deezerSearch: () => json({ data: [{ id: 1, title: 'Mr. Brightside', artist: { name: 'The Killers' }, duration: 223 }] }),
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const call = { url, headers: new Headers(init.headers) };
    calls.push(call);
    const { host, pathname } = new URL(url);
    if (host === 'www.youtube.com' && pathname === '/oembed') return mock.video(call);
    if (host === 'itunes.apple.com') return mock.itunes(call);
    if (host === 'api.deezer.com') return pathname.startsWith('/album/') ? mock.deezerAlbum(call) : pathname === '/search' ? mock.deezerSearch(call) : mock.deezerTrack(call);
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

// The page asking its own server.
export function browser(env) {
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p) };
  const api = (path, { headers = { 'X-Night-Ride': '1' }, method } = {}) => worker.fetch(new Request(`${ORIGIN}/nightride/api/${path}`, { headers, method }), env, ctx);
  return { api, get: async (path) => (await api(path)).json(), settle: async () => { while (pending.length) await pending.shift(); } };
}

export const setup = (t, over) => {
  const net = world(t), env = { DB: fakeD1(), ...over };
  return { net, env, user: browser(env) };
};
