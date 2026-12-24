import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  for (const path of ['/app.js', '/world/kit.js', '/']) {
    assert.equal((await get(`/nightride${path}`)).headers.get('Cache-Control'), 'public, max-age=0, must-revalidate');
  }
  for (const path of ['/assets/core/a.webp', '/assets/scenes/a.webp']) {
    assert.match((await get(`/nightride${path}`)).headers.get('Cache-Control'), /immutable/);
  }
  assert.equal((await get('/nightride/missing.js')).status, 404);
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

test('song matching', () => {
  assert.equal(baseTitle('Heroes - 2017 Remaster'), 'heroes');
  assert.equal(baseTitle('Déjà Vu (feat. Jay-Z)'), 'deja vu');
  const track = { title: 'Halo', artists: ['Beyoncé'] };
  assert.ok(sameSong(track, 'Halo', 'Beyonce'));
  assert.ok(!sameSong(track, 'Halo', 'Karaoke Stars'));
  assert.ok(!sameSong(track, 'Halo 2', 'Beyoncé'));
  assert.ok(sameSong({ title: '夜に駆ける', artists: ['YOASOBI'] }, '夜に駆ける', 'YOASOBI'));
});
