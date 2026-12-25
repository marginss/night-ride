// The browser's half of following a tracker: when it asks ListenBrainz, and when it asks our server.
import assert from 'node:assert/strict';
import test from 'node:test';
import { json, listening } from './helpers.mjs';

const page = { hidden: false, addEventListener() {} };
Object.assign(globalThis, { document: page, window: page });
const { SpotifyLink } = await import('../public/spotify.js');

function setup(t, over = {}) {
  const real = { fetch: globalThis.fetch, now: performance.now, clock: 100_000 };
  const it = { title: 'One', told: 'One', status: 200, left: '25', heard: 0, asked: [], pending: false, ...over };
  performance.now = () => real.clock;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.listenbrainz.org')) {
      it.heard++;
      real.clock += 600;
      return json(listening(it.title, 'Band'), it.status, { 'X-RateLimit-Remaining': it.left, 'X-RateLimit-Reset-In': '7' });
    }
    it.asked.push(String(url));
    real.clock += 60;
    const track = it.told && { id: `song-${it.told}`, title: it.told, artists: ['Band'], durationMs: 200_000, progressMs: 0 };
    return json({ connected: true, playing: Boolean(track), track, vibe: {}, retryAfter: 5, ...(it.pending ? { pending: true } : {}) });
  };
  const link = new SpotifyLink(() => {}, () => {});
  Object.assign(link, { connected: true, bridge: 'listenbrainz', name: 'rob', heard: null, told: null, turned: null });
  link.schedule = (ms) => { it.wait = ms; };
  it.link = link;
  it.pass = (ms) => { real.clock += ms; };
  // Lets the given time go by, asking whenever the page would.
  it.run = async (ms) => { for (const end = real.clock + ms; real.clock < end;) { await link.poll(); real.clock += Math.max(50, link.direct ? Math.min(it.wait, Math.max(50, link.next - real.clock)) : it.wait); } };
  it.now = () => real.clock;
  t.after(() => { globalThis.fetch = real.fetch; performance.now = real.now; });
  return it;
}

test('asks ListenBrainz every two seconds and the server only about a new song', async (t) => {
  const it = setup(t);
  await it.run(20_000);
  assert.ok(it.heard >= 9 && it.heard <= 11, `${it.heard} questions in 20 seconds`);
  assert.equal(it.asked.length, 1);
  it.title = it.told = 'Two';
  await it.run(2500);
  assert.equal(it.asked.length, 2);
  assert.match(it.asked[1], /fresh=1/);
  assert.equal(it.link.now.track.title, 'Two');
  await it.run(20_000);
  assert.equal(it.asked.length, 2);
});

test('a song counts from between the last two answers', async (t) => {
  const it = setup(t);
  await it.run(6000);
  it.title = it.told = 'Two';
  await it.run(2500);
  const late = it.now() - it.link.at;
  assert.ok(late > 1000 && late < 5000, `counted from ${late} ms ago`);
  assert.equal(it.link.at, it.link.turned.at);
});

test('keeps asking a server that is behind, but not too often', async (t) => {
  const it = setup(t);
  await it.run(4000);
  it.title = 'Two';
  await it.run(12_000);
  assert.ok(it.asked.length >= 3 && it.asked.length <= 6, `${it.asked.length} questions`);
  it.told = 'Two';
  await it.run(16_000);
  assert.equal(it.link.now.track.title, 'Two');
});

test('hears a skip while the server still reads the song before', async (t) => {
  const it = setup(t);
  await it.run(4000);
  it.title = it.told = 'Two';
  it.pending = true;
  await it.run(3000);
  it.title = 'Three';
  const { length } = it.asked;
  await it.run(3500);
  assert.ok(it.asked.slice(length).some((url) => url.includes('fresh=1')));
});

test('leaves ListenBrainz alone when it asks for a break', async (t) => {
  const it = setup(t);
  await it.run(4000);
  it.status = 429;
  const { heard } = it, { length } = it.asked;
  await it.run(6500);
  assert.equal(it.heard, heard + 1);
  assert.ok(it.asked.length > length, 'the server follows the song meanwhile');
  it.status = 200;
  await it.run(12_000);
  assert.ok(it.heard > heard + 1);
});

test('slows down when few requests are left or nothing plays', async (t) => {
  const it = setup(t, { left: '5' });
  await it.run(20_000);
  assert.ok(it.heard <= 4, `${it.heard} questions`);
  it.left = '25';
  it.title = it.told = '';
  await it.run(200_000);
  const { heard } = it;
  await it.run(60_000);
  assert.ok(it.heard - heard <= 7, `${it.heard - heard} questions a minute`);
});
