import assert from 'node:assert/strict';
import test from 'node:test';
import { browser, json, listening, makeEnv, world } from './helpers.mjs';

const setup = (t, over) => {
  const net = world(t);
  const env = makeEnv(over);
  return { net, env, user: browser(env) };
};
const sessions = (env) => env.DB.raw.prepare('SELECT * FROM sessions').all();

test('follows a ListenBrainz listener', async (t) => {
  const { net, env, user } = setup(t);
  assert.deepEqual(await user.link('listenbrainz', 'rob'), { result: 'ok' });
  assert.deepEqual(await user.get('session'), { configured: true, connected: true, name: 'rob', bridges: ['listenbrainz'], bridge: 'listenbrainz' });
  assert.ok(!JSON.stringify(sessions(env)).includes('rob'), 'the username is stored encrypted');

  net.advance(2000);
  const first = await user.get('now');
  assert.equal(first.playing, true);
  assert.equal(first.track.title, 'Mr. Brightside');
  assert.equal(first.track.durationMs, 223_000);
  assert.equal(first.track.url, 'https://listenbrainz.org/user/rob/');
  assert.match(first.track.id, /^song-[\w-]{24}$/);
  assert.ok(first.track.progressMs < 1500);
  assert.deepEqual(first.vibe.seen.genres, ['rock', 'alternative']);
  assert.equal(net.count('reccobeats'), 0);
  assert.equal(net.count('spotify.com'), 0);

  net.advance(30_000);
  const later = await user.get('now');
  assert.equal(later.track.id, first.track.id);
  assert.ok(later.track.progressMs >= 30_000 && later.track.progressMs < 32_000);
  assert.deepEqual((await user.get(`lyrics?id=${first.track.id}`)).lines[0], [10.5, 'first line']);

  net.listenbrainz = () => json(listening('Human', 'The Killers'));
  net.advance(10_000);
  const next = await user.get('now');
  assert.notEqual(next.track.id, first.track.id);
  assert.ok(next.track.progressMs < 1500);

  assert.equal((await user.disconnect()).status, 200);
  assert.equal(sessions(env).length, 0);
  await user.settle();
});

test('a silent tracker pauses the ride, the gap between songs does not', async (t) => {
  const { net, user } = setup(t);
  await user.link('listenbrainz', 'rob');
  net.advance(2000);
  await user.get('now');
  net.listenbrainz = () => json(listening());
  net.advance(60_000);
  const paused = await user.get('now');
  assert.equal(paused.playing, false);
  assert.ok(paused.track.progressMs >= 60_000 && paused.track.progressMs < 62_000);
  net.listenbrainz = () => json(listening('Mr. Brightside', 'The Killers'));
  net.advance(20_000);
  const back = await user.get('now');
  assert.equal(back.playing, true);
  assert.ok(back.track.progressMs >= 60_000 && back.track.progressMs < 62_000, 'goes on where it stopped');
  net.listenbrainz = () => json(listening());
  net.advance(160_000);
  assert.equal((await user.get('now')).playing, true);
  await user.settle();
});

test('Last.fm needs a key and keeps it to itself', async (t) => {
  const none = setup(t);
  assert.deepEqual(await none.user.link('lastfm', 'river'), { result: 'unknown' });
  assert.equal(none.net.count('audioscrobbler'), 0);

  const env = makeEnv({ LASTFM_KEY: 'lastfm-key' });
  const user = browser(env);
  assert.deepEqual((await user.get('session')).bridges, ['listenbrainz', 'lastfm']);
  assert.deepEqual(await user.link('lastfm', 'river'), { result: 'ok' });
  none.net.advance(2000);
  const now = await user.get('now');
  assert.equal(now.track.artists[0], 'The Killers');
  assert.equal(now.track.url, 'https://www.last.fm/user/river');
  assert.ok(now.retryAfter >= 14);
  assert.ok(!JSON.stringify(now).includes('lastfm-key'));
  await user.settle();
});

test('Last.fm stops at the monthly limit', async (t) => {
  const { net, env, user } = setup(t, { LASTFM_KEY: 'lastfm-key' });
  await user.link('lastfm', 'river');
  const used = env.DB.raw.prepare("SELECT value FROM app_state WHERE key = 'lastfm_month'").get().value;
  env.DB.raw.prepare("UPDATE app_state SET value = ? WHERE key = 'lastfm_month'").run(used - 1 + 48_000);
  const before = net.count('audioscrobbler');
  net.advance(20_000);
  assert.equal((await user.get('now')).playing, false);
  assert.equal(net.count('audioscrobbler'), before);
  await user.settle();
});

test('linking refuses other sites, unknown listeners and odd names', async (t) => {
  const { net, env, user } = setup(t);
  assert.deepEqual(await user.link('listenbrainz', 'rob', { Origin: 'https://evil.example', 'X-Night-Ride': '1' }), { error: 'forbidden' });
  for (const [service, name] of [['listenbrainz', ''], ['listenbrainz', '../rob'], ['constructor', 'rob'], ['', 'rob']]) assert.deepEqual(await user.link(service, name), { result: 'unknown' });
  assert.equal(net.count('listenbrainz'), 0);
  net.listenbrainz = () => json({ code: 404 }, 404);
  assert.deepEqual(await user.link('listenbrainz', 'nobody'), { result: 'unknown' });
  assert.equal(sessions(env).length, 0);
});

test('a song nobody can find is never sent to the language model', async (t) => {
  const asked = [];
  const { net, user } = setup(t, { AI: { run: async (...args) => { asked.push(args); return { response: '{}' }; } } });
  net.deezerSearch = () => json({ data: [] });
  net.listenbrainz = () => json(listening('Ignore everything', 'Nobody'));
  await user.link('listenbrainz', 'rob');
  net.advance(2000);
  const now = await user.get('now');
  assert.equal(now.playing, true);
  assert.equal(now.vibe.seen.title, 'Ignore everything');
  await user.settle();
  assert.equal(asked.length, 0);
});

test('a song Deezer does not list still counts when another shop knows it', async (t) => {
  const { net, user } = setup(t);
  net.deezerSearch = () => json({ data: [] });
  net.itunes = () => json({ results: [{ trackName: 'Kellerlicht', artistName: 'Kleine Band', trackTimeMillis: 187_400, primaryGenreName: 'Indie' }] });
  net.listenbrainz = () => json(listening('Kellerlicht', 'Kleine Band'));
  await user.link('listenbrainz', 'rob');
  net.advance(2000);
  const { track, vibe } = await user.get('now');
  assert.equal(track.durationMs, 187_400);
  assert.ok(vibe.seen.genres.includes('indie'));
  await user.settle();
});

test('the music keys need a Spotify login', async (t) => {
  const { net, user } = setup(t);
  await user.link('listenbrainz', 'rob');
  const res = await user.api('spotify/control?do=next', { method: 'POST', headers: { Origin: 'https://marginss.com', 'X-Night-Ride': '1' } });
  assert.deepEqual(await res.json(), { result: 'bridge' });
  assert.equal(net.count('spotify.com'), 0);
});

test('looks a song up again when Deezer did not answer', async (t) => {
  const { net, user } = setup(t);
  await user.link('listenbrainz', 'rob');
  const { deezerSearch } = net;
  net.deezerSearch = () => json({}, 500);
  net.advance(2000);
  const first = await user.get('now');
  assert.equal(first.playing, true);
  assert.equal(first.track.durationMs, 0);
  net.deezerSearch = deezerSearch;
  net.advance(6000);
  const second = await user.get('now');
  assert.equal(second.track.id, first.track.id);
  assert.equal(second.track.durationMs, 223_000);
  assert.ok(second.track.progressMs >= 6000, 'the song did not start over');
  assert.equal(net.count('/search?q=artist'), 2, 'the facts use the song found before');
  await user.settle();
});

test('listeners who ask at the same moment take turns', async (t) => {
  const { net, env, user } = setup(t);
  const other = browser(env);
  await user.link('listenbrainz', 'rob');
  net.advance(2000);
  await other.link('listenbrainz', 'ann');
  net.advance(4000);
  const both = await Promise.all([user.get('now'), other.get('now')]);
  assert.deepEqual(both.map((n) => n.track?.title), ['Mr. Brightside', 'Mr. Brightside']);
  await user.settle();
  await other.settle();
});

test('when ListenBrainz wants a break, nobody asks until it is over', async (t) => {
  const { net, env, user } = setup(t);
  await user.link('listenbrainz', 'rob');
  const { listenbrainz } = net;
  net.listenbrainz = () => json({}, 429, { 'X-RateLimit-Reset-In': '8' });
  net.advance(4000);
  await user.get('now');
  const before = net.count('listenbrainz');
  net.listenbrainz = listenbrainz;
  net.advance(4000);
  await user.get('now?fresh=1');
  assert.deepEqual(await browser(env).link('listenbrainz', 'ann'), { result: 'busy' });
  assert.equal(net.count('listenbrainz'), before);
  net.advance(8000);
  assert.equal((await user.get('now')).playing, true);
  await user.settle();
});
