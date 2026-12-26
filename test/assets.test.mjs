import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ORIGIN, worker } from './helpers.mjs';

const { baseTitle, sameSong } = await import('../src/enrich.js');

const HTML = '<script>\nlet a = 1;\n</script><script type="module" src="./app.js"></script>';
const env = {
  ASSETS: {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === '/missing.js') return new Response('no', { status: 404 });
      if (request.headers.get('If-None-Match')) return new Response(null, { status: 304 });
      return pathname.endsWith('.html')
        ? new Response(request.method === 'HEAD' ? null : HTML, { headers: { 'Content-Type': 'text/html' } })
        : new Response('x');
    },
  },
};
const get = (path, init) => worker.fetch(new Request(ORIGIN + path, init), env, { waitUntil() {} });

test('redirect and cache headers', async () => {
  const res = await get('/nightride?x=1');
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('Location'), `${ORIGIN}/nightride/?x=1`);
  assert.equal((await get('/nightride/')).headers.get('Cache-Control'), 'public, max-age=0, must-revalidate');
  for (const path of ['/app.js', '/world/kit.js']) {
    assert.equal((await get(`/nightride${path}`)).headers.get('Cache-Control'), 'public, max-age=60, must-revalidate');
  }
  for (const path of ['/assets/core/a.webp']) {
    assert.match((await get(`/nightride${path}`)).headers.get('Cache-Control'), /immutable/);
  }
  assert.equal((await get('/nightride/missing.js')).status, 404);
  for (const path of ['/privacy', '/tos']) {
    const page = await get(`/nightride${path}`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('Content-Security-Policy'), /default-src 'self'/);
  }
});

test('the page policy allows its inline script by hash, also on HEAD and 304', async () => {
  const hash = createHash('sha256').update('\nlet a = 1;\n').digest('base64');
  for (const init of [{}, { method: 'HEAD' }, { headers: { 'If-None-Match': 'x' } }]) {
    const policy = (await get('/nightride/', init)).headers.get('Content-Security-Policy');
    assert.ok(policy.includes(`'sha256-${hash}'`));
    assert.equal(policy.match(/sha256/g).length, 1);
    assert.ok(!/script-src[^;]*unsafe/.test(policy));
  }
});

test('a cookie from the old logins is taken away', async () => {
  const left = await get('/nightride/', { headers: { Cookie: 'a=b; __Secure-nr_session=xyz' } });
  assert.match(left.headers.get('Set-Cookie'), /^__Secure-nr_session=; Path=\/nightride; Max-Age=0;/);
  assert.equal((await get('/nightride/')).headers.get('Set-Cookie'), null);
});

test('the page preloads exactly the modules it needs', async () => {
  const root = new URL('../public/', import.meta.url), needed = new Set();
  const walk = async (url) => {
    if (needed.has(url.href)) return;
    needed.add(url.href);
    for (const [, from] of (await readFile(url, 'utf8')).matchAll(/^(?:import|export)\b[^'"]*?from\s*['"](\.[^'"]+)['"]/gm)) await walk(new URL(from, url));
  };
  for (const start of ['app.js', 'world/builder.js']) await walk(new URL(start, root));
  const page = await readFile(new URL('index.html', root), 'utf8');
  const listed = [...page.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(([, href]) => new URL(href, root).href);
  assert.deepEqual(listed.sort(), [...needed].sort());
});

test('song matching', () => {
  assert.equal(baseTitle('Heroes - 2017 Remaster'), 'heroes');
  assert.equal(baseTitle('Déjà Vu (feat. Jay-Z)'), 'deja vu');
  const track = { title: 'Halo', artists: ['Beyoncé'] };
  assert.ok(sameSong(track, 'Halo', 'Beyonce'));
  assert.ok(!sameSong(track, 'Halo', 'Karaoke Stars'));
  assert.ok(!sameSong(track, 'Halo 2', 'Beyoncé'));
  assert.ok(sameSong({ title: '夜に駆ける', artists: ['YOASOBI'] }, '夜に駆ける', 'YOASOBI'));
});

test('a town looks like its part of the world', async () => {
  const { REGIONS, compose } = await import('../public/world/compose.js');
  const { build } = await import('../public/world/builder.js');
  const { say } = await import('../public/world/packs/signs.js');
  const manhattan = ['brownstone', 'tenement', 'tower', 'glasstower', 'artdeco', 'diner', 'motel'];
  for (const region of REGIONS) for (const layout of ['street', 'oldtown', 'waterfront', 'rooftops', 'hilltown', 'suburbia', 'coast', 'desertroad']) {
    const vibe = { focus: true, region, layouts: [layout], want: ['bus'], tags: { travel: 0.6 }, energy: 0.6, valence: 0.6 }, recipe = compose(7, vibe), used = recipe.elements.map((e) => e.id);
    assert.deepEqual(recipe, compose(7, vibe));
    assert.equal(recipe.region, region);
    if (!['america', 'eastasia', 'anywhere'].includes(region)) for (const id of manhattan) assert.ok(!used.includes(id), `${id} in ${region} ${layout}`);
    if (layout === 'street') assert.ok(build(recipe).vertexCount > 1000);
  }
  assert.equal(say('africa', 'ホテル'), 'HOTEL');
  assert.equal(say('france', 'AUSFAHRT'), 'SORTIE');
  assert.equal(say(undefined, 'AUSFAHRT'), 'AUSFAHRT');
  // Without tags a directed scene stays neutral instead of taking a theme with pieces of its own.
  for (let seed = 1; seed < 30; seed++) { const recipe = compose(seed, { focus: true, layouts: ['valley'], want: ['barn'], tags: {} }); assert.equal(recipe.theme, undefined); assert.equal(recipe.elements[0].id, 'barn'); }
});

test('a scene of a song shows what was asked for and nothing out of season', async () => {
  const { compose } = await import('../public/world/compose.js');
  const { applyDirection } = await import('../src/director.js');
  const scene = (layout, want, weather = []) => ({ at: 0, name: 'x', layout, want, weather, sky: 'moon' });
  const winter = { tags: ['winterholiday', 'cozy', 'snow'], palette: 'polar', energy: 0.4, valence: 0.8, avoid: [], scenes: [scene('oldtown', ['christmastree', 'coffee_shop', 'palm'], ['snow']), scene('valley', ['cottage', 'pine'])] };
  const vibe = applyDirection({}, winter), worlds = [];
  for (const [i, s] of vibe.scenes.entries()) for (let seed = 1; seed <= 12; seed++) {
    const recipe = compose(seed, { ...vibe, ...s }), used = recipe.elements.map((e) => e.id);
    assert.deepEqual(recipe, compose(seed, { ...vibe, ...s }));
    assert.equal(recipe.elements[0].id, winter.scenes[i].want[0]);
    assert.ok(recipe.snow > 0.5);
    for (const id of ['palm', 'cactus', 'flowers', 'maple', 'cherry']) assert.ok(!used.includes(id), id);
    worlds.push(recipe.palette);
  }
  for (const p of worlds) assert.deepEqual(p, worlds[0]);
  const full = (energy, valence) => compose(5, { ...vibe, ...vibe.scenes[1], energy, valence }).elements.reduce((n, e) => n + e.count, 0);
  assert.ok(full(0.9, 0.9) > full(0.1, 0.1) * 1.3);
});
