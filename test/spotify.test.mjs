import assert from 'node:assert/strict';
import test from 'node:test';
import { ORIGIN, TRACK_ID, browser, json, makeEnv, song, world, worker } from './helpers.mjs';
import { sha256 } from '../src/crypto.js';
import { purgeExpired } from '../src/session.js';

const back = (result) => `${ORIGIN}/nightride/?spotify=${result}`;
const rows = (env, table) => env.DB.raw.prepare(`SELECT * FROM ${table}`).all();
const setup = (t, over) => {
  const net = world(t);
  const env = makeEnv(over);
  return { net, env, user: browser(env) };
};

test('login, callback, now, refresh, disconnect', async (t) => {
  const { net, env, user } = setup(t);
  assert.deepEqual(await user.get('session'), { configured: true, connected: false, name: null, bridges: ['listenbrainz'] });

  const url = await user.login();
  assert.equal(url.origin + url.pathname, 'https://accounts.spotify.com/authorize');
  assert.equal(url.searchParams.get('scope'), 'user-read-currently-playing user-modify-playback-state');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('redirect_uri'), env.SPOTIFY_REDIRECT_URI);

  const res = await user.api(`spotify/callback?code=CODE&state=${url.searchParams.get('state')}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('Location'), back('connected'));
  const exchange = net.calls.find((c) => c.body?.get('code'));
  assert.equal(await sha256(exchange.body.get('code_verifier')), url.searchParams.get('code_challenge'));
  assert.equal(exchange.body.get('client_id'), 'client');
  assert.equal(exchange.headers.get('Authorization'), null);
  assert.deepEqual(await user.get('session'), { configured: true, connected: true, name: 'River', bridges: ['listenbrainz'] });

  const now = await user.get('now');
  assert.equal(now.connected && now.playing, true);
  const { progressMs, ...track } = now.track;
  assert.ok(progressMs >= 30_000 && progressMs < 33_000);
  assert.deepEqual(track, {
    id: TRACK_ID, title: 'Mr. Brightside', artists: ['The Killers'], album: 'Hot Fuss',
    url: `https://open.spotify.com/track/${TRACK_ID}`, art: 'https://i.scdn.co/image/mid', durationMs: 223_000,
  });
  assert.deepEqual(now.vibe.seen.genres, ['rock', 'alternative']);
  assert.equal(now.vibe.seen.year, 2003);
  assert.equal(now.vibe.seen.features.tempo, 148);
  assert.ok(now.retryAfter >= 3 && now.retryAfter <= 4);

  net.advance(3600_000);
  net.playing = (call) => {
    assert.equal(call.headers.get('Authorization'), 'Bearer ACCESS-2');
    return json(song());
  };
  assert.equal((await user.get('now')).playing, true);
  net.advance(3600_000);
  net.refresh = (call) => {
    assert.equal(call.body.get('refresh_token'), 'REFRESH-2', 'uses the rotated token');
    return json({ access_token: 'ACCESS-2', expires_in: 3600 });
  };
  assert.equal((await user.get('now')).playing, true);
  assert.equal((await user.get('session')).name, 'River');

  const res2 = await user.disconnect();
  assert.deepEqual(await res2.json(), { ok: true });
  assert.equal(rows(env, 'sessions').length, 0);
  assert.equal(user.jar.size, 0);
  assert.equal((await user.get('now')).connected, false);
  await user.settle();
});

test('nothing readable at rest, in responses or in logs', async (t) => {
  const { env, net, user } = setup(t);
  await user.connect();
  const id = user.jar.get('__Secure-nr_session').value;
  const body = JSON.stringify([await user.get('session'), await user.get('now')]);
  const stored = JSON.stringify([rows(env, 'sessions'), rows(env, 'oauth_states'), rows(env, 'track_vibes')]);
  for (const secret of ['ACCESS-1', 'REFRESH-1', 'River', 'private-id', 'Brightside', id]) {
    assert.ok(!stored.includes(secret), `${secret} stored in the clear`);
  }
  for (const secret of ['ACCESS-', 'REFRESH-', 'private-id', 'isrc', id]) assert.ok(!body.includes(secret));
  assert.ok(!/ACCESS|REFRESH|River|Brightside/.test(net.logs.join()));
  await user.settle();

  // Ciphertext moved to another session does not decrypt.
  const thief = browser(env);
  await thief.connect();
  const [a, b] = rows(env, 'sessions');
  env.DB.raw.prepare('UPDATE sessions SET tokens_enc = ? WHERE id_hash = ?').run(a.tokens_enc, b.id_hash);
  const states = await Promise.all([user, thief].map((u) => u.get('session')));
  assert.deepEqual(states.map((s) => s.connected).sort(), [false, true]);
  await thief.settle();
});

test('client secret goes into the Authorization header when set', async (t) => {
  const { net, user } = setup(t, { SPOTIFY_CLIENT_SECRET: 'shh' });
  await user.connect();
  const call = net.calls.find((c) => c.body);
  assert.equal(call.headers.get('Authorization'), `Basic ${btoa('client:shh')}`);
  assert.ok(call.body.get('code_verifier'));
});

test('state: wrong, foreign, replayed and expired', async (t) => {
  const { net, env, user } = setup(t);
  await user.login();
  assert.equal((await user.api(`spotify/callback?code=C&state=${'x'.repeat(43)}`)).headers.get('Location'), back('error'));

  const foreign = (await browser(env).login()).searchParams.get('state');
  await user.login();
  assert.equal((await user.api(`spotify/callback?code=C&state=${foreign}`)).headers.get('Location'), back('error'));

  const state = (await user.login()).searchParams.get('state');
  const cookie = user.jar.get('__Secure-nr_login');
  assert.equal((await user.api(`spotify/callback?code=C&state=${state}`)).headers.get('Location'), back('connected'));
  user.jar.set('__Secure-nr_login', cookie);
  assert.equal((await user.api(`spotify/callback?code=C&state=${state}`)).headers.get('Location'), back('error'));

  const late = (await user.login()).searchParams.get('state');
  net.advance(11 * 60_000);
  assert.equal((await user.api(`spotify/callback?code=C&state=${late}`)).headers.get('Location'), back('error'));
  assert.equal(net.count('/api/token'), 1);
});

test('denied, not on the user list, failed exchange', async (t) => {
  const { net, env, user } = setup(t);
  let state = (await user.login()).searchParams.get('state');
  assert.equal((await user.api(`spotify/callback?error=access_denied&state=${state}`)).headers.get('Location'), back('denied'));

  net.me = () => new Response('User not registered in the Developer Dashboard', { status: 403 });
  assert.equal((await user.connect()).headers.get('Location'), back('not_allowed'));

  net.exchange = () => json({ error: 'invalid_client', error_description: 'hidden detail' }, 400);
  assert.equal((await user.connect()).headers.get('Location'), back('error'));
  assert.equal(rows(env, 'sessions').length, 0);
  assert.ok(!net.logs.join().includes('hidden detail'));
});

test('a user removed from the list later is disconnected', async (t) => {
  const { net, env, user } = setup(t);
  await user.connect();
  net.playing = () => json({ error: { status: 403, message: 'User not registered in the Developer Dashboard' } }, 403);
  assert.equal((await user.get('now')).connected, false);
  assert.equal(rows(env, 'sessions').length, 0);
});

test('disconnect needs our origin and header', async (t) => {
  const { env, user } = setup(t);
  await user.connect();
  for (const headers of [
    {}, { Origin: ORIGIN }, { 'X-Night-Ride': '1' }, { Origin: 'https://evil.example', 'X-Night-Ride': '1' },
    { Origin: 'null', 'X-Night-Ride': '1' },
  ]) assert.equal((await user.disconnect(headers)).status, 403);
  assert.equal((await user.api('spotify/disconnect')).status, 405);
  assert.equal(rows(env, 'sessions').length, 1);
});

test('401 refreshes once, invalid_grant ends the session', async (t) => {
  const { net, env, user } = setup(t);
  await user.connect();
  net.playing = (call) => call.headers.get('Authorization').endsWith('ACCESS-1') ? json({}, 401) : json(song());
  assert.equal((await user.get('now')).playing, true);
  assert.equal(net.count('/api/token'), 2);

  net.advance(3600_000);
  net.refresh = () => json({ error: 'server_error' }, 503);
  assert.equal((await user.get('now')).connected, true, 'an outage keeps the session');

  net.advance(3600_000);
  net.refresh = () => json({ error: 'invalid_grant' }, 400);
  assert.equal((await user.get('now')).connected, false);
  assert.equal(rows(env, 'sessions').length, 0);
  assert.equal(user.jar.size, 0);
  await user.settle();
});

test('nothing playing, paused, ads, episodes, local files', async (t) => {
  const { net, user } = setup(t);
  await user.connect();
  const next = async (reply) => {
    net.advance(60_000);
    net.playing = () => reply;
    return user.get('now');
  };
  let now = await next(new Response(null, { status: 204 }));
  assert.deepEqual(now, { connected: true, playing: false, track: null, vibe: null, retryAfter: 3 });
  now = await next(json(song({ is_playing: false })));
  assert.equal(now.playing, false);
  assert.equal(now.track.progressMs, 30_000);
  assert.ok(now.retryAfter <= 3);
  now = await next(json(song({ item: null, currently_playing_type: 'ad' })));
  assert.deepEqual([now.playing, now.track, now.vibe], [true, null, null]);
  now = await next(json(song({ item: { type: 'episode', id: 'x', name: 'Talk' }, currently_playing_type: 'episode' })));
  assert.equal(now.track, null);
  now = await next(json(song({ progress_ms: 221_500 })));
  assert.ok(now.retryAfter <= 3, 'polls sooner near the end');

  await user.settle();
  const before = net.calls.length;
  const local = song();
  Object.assign(local.item, { id: null, is_local: true, name: 'demo tape' });
  now = await next(json(local));
  assert.match(now.track.id, /^local-/);
  assert.equal(now.track.url, null);
  assert.equal(net.calls.length, before + 1, 'local file names are not looked up');
  await user.settle();
});

test('a song that starts after a pause is noticed quickly', async (t) => {
  const { net, user } = setup(t);
  await user.connect();
  net.playing = () => new Response(null, { status: 204 });
  assert.equal((await user.get('now')).track, null);
  net.playing = () => json(song());
  net.advance(500);
  assert.equal((await user.get('now?fresh=1')).track, null, 'at most one request a second');
  net.advance(700);
  assert.equal((await user.get('now')).track, null, 'normal checks keep their pause');
  assert.equal((await user.get('now?fresh=1')).track.id, TRACK_ID, 'coming back to the page asks right away');
  await user.settle();

  net.playing = () => new Response(null, { status: 204 });
  net.advance(5000);
  await user.get('now');
  net.advance(4 * 60_000);
  assert.equal((await user.get('now')).retryAfter, 3);
  net.advance(4 * 60_000);
  assert.equal((await user.get('now')).retryAfter, 10, 'relaxes after a long silence');
});

test('429 pauses all sessions for Retry-After', async (t) => {
  const { net, env, user } = setup(t);
  await user.connect();
  const other = browser(env);
  await other.connect();
  net.playing = () => json({ error: { status: 429 } }, 429, { 'Retry-After': '120' });
  assert.equal((await user.get('now')).retryAfter, 120);
  assert.ok((await other.get('now')).retryAfter > 100);
  net.advance(60_000);
  await user.get('now');
  await user.get('now?fresh=1');
  assert.equal(net.count('currently-playing'), 1);
  net.advance(61_000);
  net.playing = () => json(song());
  assert.equal((await user.get('now')).playing, true);
  await user.settle();
});

test('several tabs cause one request and one refresh', async (t) => {
  const { net, user } = setup(t);
  await user.connect();
  net.advance(3600_000);
  net.playing = async () => { await new Promise((r) => setTimeout(r, 30)); return json(song()); };
  const all = await Promise.all(Array.from({ length: 5 }, () => user.get('now')));
  assert.ok(all.every((n) => n.connected));
  assert.equal(net.count('currently-playing'), 1);
  assert.equal(net.count('/api/token'), 2);
  net.advance(2000);
  const cached = await user.get('now');
  assert.ok(cached.track.progressMs >= 32_000, 'progress keeps moving in the cache');
  assert.equal(cached.vibe.seen.title, 'Mr. Brightside');
  assert.equal(net.count('currently-playing'), 1);
  await user.settle();
});

test('song lookups: slow sources finish later, results are cached', async (t) => {
  const { net, env, user } = setup(t);
  await user.connect();
  net.deezerTrack = async () => { await new Promise((r) => setTimeout(r, 2000)); return json({ id: 1, album: { id: 7 } }); };
  net.itunes = () => json({}, 403);
  net.musicbrainz = (call) => {
    assert.match(call.headers.get('User-Agent'), /^NightRide\//);
    return json({ recordings: [{ 'first-release-date': '2003-09-29', tags: [{ name: 'Indie Rock', count: 9 }, { name: 'joke', count: 1 }] }] });
  };
  const started = performance.now();
  const first = await user.get('now');
  assert.ok(performance.now() - started < 2000);
  assert.deepEqual(first.vibe.seen.genres, []);
  assert.equal(first.vibe.seen.features.energy, 0.9);
  await user.settle();

  net.advance(8000);
  const second = await user.get('now');
  assert.deepEqual(second.vibe.seen.genres, ['alternative', 'indie rock']);
  assert.equal(net.count('reccobeats'), 1);
  const [row] = rows(env, 'track_vibes');
  assert.equal(row.complete, 0, 'one source failed, so try again soon');
  assert.ok(row.expires_at - Date.now() < 11 * 60_000);
  for (const call of net.calls.filter((c) => !c.url.includes('spotify.com'))) {
    assert.ok(!/River|private-id|ACCESS/.test(call.url + [...call.headers]));
  }
  await user.settle();
});

test('sessions expire and get cleaned up', async (t) => {
  const { net, env, user } = setup(t);
  await user.connect();
  await user.login();
  net.advance(31 * 86400_000);
  assert.equal((await user.get('session')).connected, false);
  await purgeExpired(env);
  assert.equal(rows(env, 'sessions').length + rows(env, 'oauth_states').length, 0);
  await user.settle();
});

test('rate limits', async (t) => {
  const { net, user } = setup(t, {
    LOGIN_LIMIT: { limit: async () => ({ success: false }) },
    POLL_LIMIT: { limit: async () => ({ success: false }) },
  });
  assert.equal((await user.api('now')).status, 429);
  assert.equal((await user.api('spotify/login')).headers.get('Location'), back('error'));
  assert.equal(net.calls.length, 0);
});

test('not configured', async (t) => {
  world(t);
  for (const missing of ['SPOTIFY_CLIENT_ID', 'SESSION_KEY', 'DB']) {
    const user = browser(makeEnv({ [missing]: undefined }));
    assert.deepEqual(await user.get('session'), { configured: false, connected: false, name: null });
    for (const path of ['now', 'spotify/login', 'spotify/callback']) {
      const res = await user.api(path);
      assert.equal(res.status, 503);
      assert.deepEqual(await res.json(), { error: 'not_configured' });
      assert.equal(res.headers.get('Cache-Control'), 'no-store');
    }
    assert.equal((await user.disconnect()).status, 503);
  }
});

const DIRECTION = {
  about: 'x', mood: 'y', energy: 0.3, valence: 0.2, tags: ['lonely', 'urban', 'nonsense'], palette: 'cobalt-rain', avoid: ['volcano', 'school'],
  scenes: [
    { name: 'Schoolyard', layout: 'street', want: ['school', 'busstop', 'made-up', 'coral'], weather: ['drizzle'], sky: 'none' },
    { name: 'Night train', layout: 'valley', want: ['train', 'village'], weather: [], sky: 'moon' },
    { name: 'Nowhere', layout: 'moonbase-9', want: ['bench'], weather: [], sky: 'moon' },
  ],
};

test('reads the words once and directs the scenes', async (t) => {
  const { net, env, user } = setup(t);
  let finish; const asked = [];
  env.AI = { run: (model, input) => { asked.push(input); return new Promise((r) => { finish = () => r({ choices: [{ message: { content: JSON.stringify(DIRECTION) } }] }); }); } };
  await user.connect();
  const first = await user.get('now');
  assert.equal(first.pending, true);
  assert.equal(first.retryAfter, 1);
  while (!finish) await new Promise((r) => setTimeout(r, 5));
  finish();
  await user.settle();
  const now = await user.get('now');
  assert.equal(now.pending, undefined);
  assert.equal(now.vibe.focus, true);
  assert.deepEqual(now.vibe.want, ['school', 'busstop'], 'only pieces that exist and can stand there');
  assert.equal(now.vibe.scenes.length, 2);
  assert.deepEqual(now.vibe.avoid, ['volcano']);
  assert.equal(now.vibe.tags.nonsense, undefined);
  assert.match(asked[0].messages[1].content, /1 first line\n2 second line/);
  assert.deepEqual(now.vibe.scenes.map((s) => s.at), [0, 111.5], 'scenes that begin too close together are spread evenly');
  assert.doesNotMatch(JSON.stringify(asked), /River|private-id/);
  net.advance(60_000);
  await user.get('now');
  await user.settle();
  assert.equal(asked.length, 1);
});

test('scenes begin with the line they belong to', async () => {
  const { clean } = await import('../src/director.js');
  const rows = [[5, 'a'], [30, 'b'], [62, 'c'], [90, 'd']].map(([at, text]) => ({ at, text }));
  const scene = (line) => ({ line, name: 'x', layout: 'street', want: ['school'], weather: [], sky: 'moon' });
  assert.deepEqual(clean({ tags: [], scenes: [scene(1), scene(3), scene(4)] }, rows, 200).scenes.map((s) => s.at), [0, 61.4, 89.4]);
  assert.deepEqual(clean({ tags: [], scenes: [scene(1), scene(4), scene(2)] }, rows, 210).scenes.map((s) => s.at), [0, 70, 140], 'lines out of order');
});

test('songs still play when reading fails', async (t) => {
  const { net, env, user } = setup(t);
  env.AI = { run: async () => { throw new Error('out of allowance'); } };
  await user.connect();
  await user.get('now');
  await user.settle();
  const now = await user.get('now');
  assert.equal(now.pending, undefined);
  assert.equal(now.vibe.seen.title, 'Mr. Brightside');
  net.advance(20_000);
  await user.get('now');
  await user.settle();
  assert.equal(net.logs.filter((l) => l.startsWith('director')).length, 1, 'does not keep trying');
});

test('timed lyrics, only for the song that is playing', async (t) => {
  const { net, user, env } = setup(t);
  assert.equal((await browser(env).api('lyrics?id=x')).status, 401);
  await user.connect();
  await user.get('now');
  await user.settle();
  assert.deepEqual((await user.get(`lyrics?id=${TRACK_ID}`)).lines, [[10.5, 'first line'], [14, ''], [15.25, 'second line']]);
  await user.get(`lyrics?id=${TRACK_ID}`);
  assert.equal(net.count('lrclib.net'), 1);
  assert.equal((await user.get('lyrics?id=somethingelse')).lines, null);
  assert.equal(net.count('lrclib.net'), 1);
});

test('finds lyrics listed without the edition in the title', async (t) => {
  const { net, user } = setup(t);
  const plain = net.lrclib();
  net.lrclib = (call) => {
    const url = new URL(call.url);
    if (url.pathname.endsWith('/get')) return json({}, 404);
    return url.searchParams.get('track_name') === 'mr brightside' ? plain.clone().json().then((hit) => json([hit])) : json([]);
  };
  const played = song();
  played.item.name = 'Mr. Brightside - Hot Fuss EP Bonustrack';
  net.playing = () => json(played);
  await user.connect();
  await user.get('now');
  await user.settle();
  assert.equal((await user.get(`lyrics?id=${TRACK_ID}`)).lines.length, 3);
});

test('skips, pauses and resumes for our own page only', async (t) => {
  const { net, user } = setup(t);
  const headers = { Origin: 'https://marginss.com', 'X-Night-Ride': '1' };
  const press = async (action, h = headers) => user.api(`spotify/control?do=${action}`, { method: 'POST', headers: h });
  assert.equal((await press('next')).status, 401);
  await user.connect();
  const sent = [];
  net.command = (method, path, call) => { sent.push(`${method} ${path} ${call.headers.get('Authorization')}`); return new Response(null, { status: 204 }); };
  for (const action of ['next', 'previous', 'pause', 'resume']) assert.deepEqual(await (await press(action)).json(), { result: 'ok' });
  assert.deepEqual(sent.map((x) => x.split(' ').slice(0, 2).join(' ')), ['POST next', 'POST previous', 'PUT pause', 'PUT play']);
  assert.equal((await press('next', { Origin: 'https://evil.example', 'X-Night-Ride': '1' })).status, 403);
  assert.equal((await press('next', { Origin: 'https://marginss.com' })).status, 403);
  assert.equal((await press('volume')).status, 400);
  assert.equal((await user.api('spotify/control?do=next')).status, 405);
  assert.equal(sent.length, 4);

  net.advance(3600_000);
  assert.equal((await (await press('next')).json()).result, 'ok');
  assert.match(sent[4], /ACCESS-2/, 'renews the login first');
  const why = async (status, body) => { net.command = () => json(body, status); return (await (await press('next')).json()).result; };
  assert.equal(await why(404, { error: { reason: 'NO_ACTIVE_DEVICE' } }), 'device');
  assert.equal(await why(403, { error: { message: 'Premium required', reason: 'PREMIUM_REQUIRED' } }), 'premium');
  assert.equal(await why(403, { error: { message: 'Restriction violated' } }), 'restricted');
  assert.equal(await why(403, { error: { message: 'Insufficient client scope' } }), 'scope');
  net.command = () => json({}, 429, { 'Retry-After': '9' });
  assert.equal((await (await press('next')).json()).result, 'busy');
});

test('logins from before the keys are asked to connect again', async (t) => {
  const { net, user } = setup(t);
  net.exchange = () => json({ access_token: 'A', refresh_token: 'R', expires_in: 3600, scope: 'user-read-currently-playing' });
  await user.connect();
  const res = await user.api('spotify/control?do=next', { method: 'POST', headers: { Origin: 'https://marginss.com', 'X-Night-Ride': '1' } });
  assert.deepEqual(await res.json(), { result: 'scope' });
  assert.equal(net.count('/me/player/next'), 0);
});
