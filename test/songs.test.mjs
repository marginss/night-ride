// What the server finds out about a song: facts, words and scenes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { VIDEO, json, setup } from './helpers.mjs';

const SONG = `song?id=${VIDEO}`;
const rows = (env, table) => env.DB.raw.prepare(`SELECT * FROM ${table}`).all();

test('song lookups: slow sources finish later, results are cached', async (t) => {
  const { net, env, user } = setup(t);
  net.deezerTrack = async () => { await new Promise((r) => setTimeout(r, 2000)); return json({ id: 1, album: { id: 7 } }); };
  net.itunes = () => json({}, 403);
  net.musicbrainz = (call) => {
    assert.match(call.headers.get('User-Agent'), /^NightRide\//);
    return json({ recordings: [{ title: 'Mr. Brightside', 'artist-credit': [{ name: 'The Killers' }], 'first-release-date': '2003-09-29', tags: [{ name: 'Indie Rock', count: 9 }, { name: 'joke', count: 1 }] }] });
  };
  const started = performance.now();
  const first = await user.get(SONG);
  assert.ok(performance.now() - started < 2000);
  assert.deepEqual(first.vibe.seen.genres, []);
  await user.settle();

  net.advance(8000);
  const second = await user.get(SONG);
  assert.deepEqual(second.vibe.seen.genres, ['alternative', 'indie rock']);
  assert.equal(net.count('/track/1'), 1);
  const [row] = rows(env, 'track_vibes');
  assert.equal(row.complete, 0, 'one source failed, so try again soon');
  assert.ok(row.expires_at - Date.now() < 11 * 60_000);
  for (const call of net.calls) assert.ok(!/night-ride|cookie|cf-/i.test([...call.headers].join()), 'nothing about the visitor is passed on');
  await user.settle();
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
  const first = await user.get(SONG);
  assert.equal(first.pending, true);
  assert.equal(first.retryAfter, 1);
  while (!finish) await new Promise((r) => setTimeout(r, 5));
  finish();
  await user.settle();
  const now = await user.get(SONG);
  assert.equal(now.pending, undefined);
  assert.equal(now.vibe.focus, true);
  assert.deepEqual(now.vibe.want, ['school', 'busstop'], 'only pieces that exist and can stand there');
  assert.equal(now.vibe.scenes.length, 2);
  assert.deepEqual(now.vibe.avoid, ['volcano']);
  assert.equal(now.vibe.tags.nonsense, undefined);
  assert.match(asked[0].messages[1].content, /1 first line\n2 second line/);
  assert.deepEqual(now.vibe.scenes.map((s) => s.at), [0, 111.5], 'scenes that begin too close together are spread evenly');
  net.advance(60_000);
  await user.get(SONG);
  await user.settle();
  assert.equal(asked.length, 1);
});

test('scenes begin with the line they belong to', async () => {
  const { clean } = await import('../src/script.js');
  const rows = [[5, 'a'], [30, 'b'], [62, 'c'], [90, 'd']].map(([at, text]) => ({ at, text }));
  const scene = (line) => ({ line, name: 'x', layout: 'street', want: ['school'], weather: [], sky: 'moon' });
  assert.deepEqual(clean({ tags: [], scenes: [scene(1), scene(3), scene(4)] }, rows, 200).scenes.map((s) => s.at), [0, 61.4, 89.4]);
  assert.deepEqual(clean({ tags: [], scenes: [scene(1), scene(4), scene(2)] }, rows, 210).scenes.map((s) => s.at), [0, 70, 140], 'lines out of order');
});

test('songs still play when reading fails', async (t) => {
  const { net, env, user } = setup(t);
  env.AI = { run: async () => { throw new Error('out of allowance'); } };
  await user.get(SONG);
  await user.settle();
  const now = await user.get(SONG);
  assert.equal(now.pending, undefined);
  assert.equal(now.vibe.seen.title, 'Mr. Brightside');
  net.advance(20_000);
  await user.get(SONG);
  await user.settle();
  assert.equal(net.logs.filter((l) => l.startsWith('director')).length, 1, 'does not keep trying');
});

test('finds lyrics listed without the edition in the title', async (t) => {
  const { net, user } = setup(t);
  const plain = net.lrclib();
  net.lrclib = (call) => {
    const url = new URL(call.url);
    if (url.pathname.endsWith('/get')) return json({}, 404);
    return url.searchParams.get('track_name') === 'mr brightside' ? plain.clone().json().then((hit) => json([hit])) : json([]);
  };
  const title = 'Mr. Brightside - Hot Fuss EP Bonustrack';
  net.video = () => json({ title, author_name: 'The Killers - Topic' });
  net.deezerSearch = () => json({ data: [{ id: 1, title, artist: { name: 'The Killers' }, duration: 223 }] });
  await user.get(SONG);
  await user.settle();
  assert.equal((await user.get(`lyrics?id=${VIDEO}&seconds=223`)).lines.length, 3);
});

const HEAD = '{"tags":["lonely","urban"],"palette":"cobalt-rain","energy":0.3,"valence":0.2,"scenes":[';
const SCENE = (name, layout, want) => JSON.stringify({ line: 1, name, layout, want, weather: [], sky: 'moon' });
const SCENES = [SCENE('Schoolyard {"]}', 'street', ['school', 'busstop']), SCENE('Night train', 'valley', ['train', 'village']), SCENE('Late "bus"', 'street', ['busstop']), SCENE('Home', 'suburbia', ['bench', 'village'])];
// A streamed answer that is written by hand, in awkward pieces.
function writing() {
  let out;
  const stream = new ReadableStream({ start: (c) => { out = c; } }), bytes = new TextEncoder();
  const say = (text) => {
    for (let i = 0; i < text.length; i += 7) {
      const line = `data: ${JSON.stringify({ choices: [{ delta: { content: text.slice(i, i + 7) } }] })}\n\n`;
      out.enqueue(bytes.encode(line.slice(0, 20)));
      out.enqueue(bytes.encode(line.slice(20)));
    }
  };
  return { stream, say, end: () => { out.enqueue(bytes.encode('data: [DONE]\n\n')); out.close(); } };
}
const until = async (check) => { for (let i = 0; i < 400 && !(await check()); i++) await new Promise((r) => setTimeout(r, 5)); };
const stored = (env) => JSON.parse(rows(env, 'directions')[0]?.direction || 'null');

test('the first question of a page gets the title without waiting for scenes', async (t) => {
  const { env, user } = setup(t), answer = writing();
  env.AI = { run: async () => answer.stream };
  await user.get(SONG);
  const started = performance.now(), first = await user.get(`${SONG}&first=1`);
  assert.ok(performance.now() - started < 1000);
  assert.equal(first.pending, true);
  assert.equal(first.track.title, 'Mr. Brightside');
  answer.end();
  await user.settle();
});

test('shows the first scene while the others are still being written', async (t) => {
  const { env, user } = setup(t), answer = writing(), asked = [];
  env.AI = { run: async (model, input) => { asked.push(input); return answer.stream; } };
  assert.equal((await user.get(SONG)).pending, true);
  await until(() => asked.length);
  assert.equal(asked[0].stream, true);
  answer.say(`${HEAD}${SCENES[0].slice(0, -4)}`);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(stored(env), null, 'half a scene is no scene');
  const waiting = user.get(SONG);
  answer.say(`${SCENES[0].slice(-4)},${SCENES[1].slice(0, 30)}`);
  const first = await waiting;
  assert.equal(first.pending, undefined, 'the waiting request gets the scene');
  assert.equal(first.more, true);
  assert.equal(first.retryAfter, 1);
  assert.equal(first.vibe.scenes.length, 1);
  assert.equal(first.vibe.scenes[0].at, 0);
  assert.equal(first.vibe.palette, 'cobalt-rain');
  answer.say(`${SCENES[1].slice(30)},${SCENES[2]},${SCENES[3]}],"avoid":["volcano"]}`);
  answer.end();
  await user.settle();
  const all = await user.get(SONG);
  assert.equal(all.more, undefined);
  assert.equal(all.vibe.scenes.length, 4);
  assert.deepEqual(all.vibe.scenes[0], first.vibe.scenes[0]);
  assert.deepEqual(all.vibe.avoid, ['volcano']);
  assert.equal(asked.length, 1);
});

test('an answer that breaks off keeps the scene already shown', async (t) => {
  const { env, user } = setup(t);
  let asked = 0;
  env.AI = { run: async (model, input) => {
    const answer = writing();
    if (++asked === 1) answer.say(`${HEAD}${SCENES[0]},${SCENES[1].slice(0, 30)}`);
    else { assert.equal(input.response_format, undefined); answer.say(`${HEAD.replace('cobalt-rain', 'ember')}${SCENES[3]},${SCENES[1]},${SCENES[2]}]}`); }
    answer.end();
    return answer.stream;
  } };
  await user.get(SONG);
  await user.settle();
  const now = await user.get(SONG);
  assert.equal(asked, 2);
  assert.deepEqual(now.vibe.scenes.map((s) => s.layouts[0]), ['street', 'valley', 'street']);
  assert.equal(now.vibe.palette, 'cobalt-rain');
  assert.equal(now.more, undefined);
});

test('three finished scenes are enough when the answer runs too long', async (t) => {
  const { env, user } = setup(t);
  let asked = 0;
  env.AI = { run: async () => { asked++; const answer = writing(); answer.say(`${HEAD}${SCENES.slice(0, 3)},{"line":4,"name":"on and on`); answer.end(); return answer.stream; } };
  await user.get(SONG);
  await user.settle();
  assert.equal((await user.get(SONG)).vibe.scenes.length, 3);
  assert.equal(asked, 1);
});

test('a song read before answers at once, old facts are renewed in the background', async (t) => {
  const { net, env, user } = setup(t);
  env.AI = { run: async () => ({ response: JSON.stringify(DIRECTION) }) };
  await user.get(SONG);
  await user.settle();
  let release; const gate = new Promise((r) => { release = r; });
  const { itunes } = net;
  net.itunes = async (call) => { await gate; return itunes(call); };
  for (const sql of ['UPDATE track_vibes SET expires_at = 1', 'DELETE FROM track_vibes']) {
    env.DB.raw.exec(sql);
    net.advance(60_000);
    const before = net.count('itunes'), started = performance.now();
    const now = await user.get(SONG);
    assert.ok(performance.now() - started < 300);
    assert.equal(now.pending, undefined);
    assert.equal(now.vibe.scenes.length, 2);
    await until(() => net.count('itunes') > before);
    net.advance(5000);
    await user.get(SONG);
    assert.equal(net.count('itunes'), before + 1, 'one renewal at a time');
  }
  release();
  await user.settle();
  assert.deepEqual(JSON.parse(rows(env, 'track_vibes')[0].facts).genres, ['rock', 'alternative']);
});

test('scenes from an older version are read again', async (t) => {
  const { net, env, user } = setup(t);
  let asked = 0;
  env.AI = { run: async () => { asked++; return { response: JSON.stringify(DIRECTION) }; } };
  await user.get(SONG);
  await user.settle();
  env.DB.raw.exec("UPDATE directions SET direction = json_set(direction, '$.v', 0)");
  net.advance(60_000);
  await user.get(SONG);
  await user.settle();
  assert.equal(asked, 2);
  assert.notEqual(stored(env).v, 0);
});

test('lyrics: a slow exact answer does not hold up the search', async (t) => {
  const { net, env } = setup(t);
  const { lyricsFor } = await import('../src/lyrics.js');
  const track = { id: 'a', title: 'Mr. Brightside', artists: ['The Killers'], album: '', durationMs: 223_000 };
  const hit = await net.lrclib().json();
  let slow; const gate = new Promise((r) => { slow = r; });
  net.lrclib = async (call) => { if (call.url.includes('/get')) { await gate; return json({}, 404); } return json([hit]); };
  const found = lyricsFor(env, track);
  await until(() => net.count('/search'));
  assert.equal(net.count('/search'), 1);
  slow();
  assert.equal((await found).lines.length, 3);

  net.lrclib = (call) => (call.url.includes('/get') ? json({}, 503) : json([]));
  await assert.rejects(lyricsFor(env, { ...track, id: 'b' }));
  assert.equal(rows(env, 'lyrics').length, 1, 'an outage is not remembered as "no lyrics"');
});
