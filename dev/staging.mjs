// How much of the picture belongs to the pieces a song asked for: node dev/staging.mjs directions.json [world folder]
// The file holds [{ title, direction }]. Every scene is drawn small and without light at 12 points of the ride.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyDirection } from '../src/director.js';

const [file, folder = new URL('../public/world', import.meta.url).pathname] = process.argv.slice(2);
const load = (name) => import(pathToFileURL(resolve(folder, name)));
const { compose } = await load('compose.js'), { build } = await load('builder.js'), { ARTIFACTS } = await load('artifacts.js'), { WorldRenderer } = await load('renderer.js');

const W = 160, H = 90, STOPS = 12, SEEN = 0.012, LENS = 0.66;
// Remembers which vertices came from which piece.
let owned = [];
for (const a of ARTIFACTS.values()) { const f = a.build; a.build = (k, o) => { const from = k.n; f(k, o); owned.push([from, k.n, a.id]); }; }
const pose = { pose: WorldRenderer.prototype.pose, gl: { bindBuffer() {}, bufferSubData() {} }, safe: true };

function shares(recipe, want) {
  owned = [];
  const w = build(recipe), f = new Float32Array(w.vertices), ix = new Uint32Array(w.indices), v = w.view, out = [];
  const mine = new Uint8Array(w.vertexCount); for (const [a, b, id] of owned) mine.fill(want.has(id) ? 1 + [...want].indexOf(id) : 0, a, b);
  const world = { actors: w.actors, models: w.actors.map(() => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), lights: [], glowList: [], rayList: [] };
  const depth = new Float32Array(W * H), id = new Uint8Array(W * H), P = new Float32Array(w.vertexCount * 3), ty = Math.tan((v.fov * Math.PI) / 360) * LENS, tx = (ty * W) / H;
  for (let s = 0; s < STOPS; s++) {
    // Same camera as the renderer.
    const p = (s + 0.5) / STOPS, t = 20 + p * 95, ex = 6 + (v.length - 12) * p, ey = v.eye[1] + 0.9 * Math.sin(ex * 0.021 + recipe.seed % 7), ez = v.eye[2] + (v.back || 0) + 1.4 * Math.sin(ex * 0.027 + recipe.seed % 5);
    const yaw = 0.16 * LENS * Math.sin(ex * 0.018 + (recipe.seed % 11)), tilt = v.pitch + (v.tilts || []).reduce((a, q) => Math.max(a, q.tilt * Math.exp(-(((ex - q.x) / 46) ** 2))), 0) + 0.012 * Math.sin(ex * 0.03 + 1), pitch = Math.atan(Math.tan(tilt) * LENS);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    pose.pose(world, t, { beat: 0 }, [ex, ey, ez]); depth.fill(1e9); id.fill(0);
    w.actors.forEach((a, i) => {
      const m = world.models[i];
      for (let q = a.start; q < a.start + a.count; q++) {
        const j = ix[q], x = f[j * 8], y = f[j * 8 + 1], z = f[j * 8 + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12] - ex, Y = m[1] * x + m[5] * y + m[9] * z + m[13] - ey, Z = m[2] * x + m[6] * y + m[10] * z + m[14] - ez;
        const side = X * cy + Z * sy, ahead = X * sy - Z * cy, d = ahead * cp + Y * sp, up = Y * cp - ahead * sp;
        P[j * 3] = (side / (d * tx) + 1) * W / 2; P[j * 3 + 1] = (1 - up / (d * ty)) * H / 2; P[j * 3 + 2] = d;
      }
      for (let q = a.start; q < a.start + a.count; q += 3) {
        const A = ix[q] * 3, B = ix[q + 1] * 3, C = ix[q + 2] * 3, d = (P[A + 2] + P[B + 2] + P[C + 2]) / 3; if (Math.min(P[A + 2], P[B + 2], P[C + 2]) < 1) continue;
        const ax = P[A], ay = P[A + 1], bx = P[B], by = P[B + 1], cx = P[C], cy1 = P[C + 1], area = (bx - ax) * (cy1 - ay) - (by - ay) * (cx - ax); if (!area) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy1) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy1) - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const u = x + 0.5, r = y + 0.5, e0 = ((bx - ax) * (r - ay) - (by - ay) * (u - ax)) / area, e1 = ((cx - bx) * (r - by) - (cy1 - by) * (u - bx)) / area, e2 = 1 - e0 - e1;
          if (e0 < 0 || e1 < 0 || e2 < 0) continue;
          const o = y * W + x; if (d < depth[o]) { depth[o] = d; id[o] = mine[ix[q]]; }
        }
      }
    });
    const by = new Map(); for (const o of id) if (o) by.set(o, (by.get(o) || 0) + 1 / (W * H)); out.push(by);
  }
  return { stops: out, vertices: w.vertexCount };
}

const all = { inView: [], first: 0, share: [], pieces: [], vertices: [], ms: [] }; let n = 0;
for (const { title, direction } of JSON.parse(readFileSync(file, 'utf8'))) {
  const vibe = applyDirection({}, direction); if (!vibe?.scenes) continue;
  for (const [i, scene] of vibe.scenes.entries()) {
    const v = { ...vibe, ...scene }, want = new Set(v.want), recipe = compose(`${title}${i}`, v), t = performance.now(); build(recipe); const ms = performance.now() - t;
    const { stops, vertices } = shares(recipe, want), total = stops.map((b) => [...b.values()].reduce((a, x) => a + x, 0)), seen = total.filter((x) => x >= SEEN).length / STOPS;
    const pieces = [...want].filter((_, j) => stops.some((b) => (b.get(j + 1) || 0) >= SEEN / 2)).length / want.size;
    all.inView.push(seen); all.share.push(total.reduce((a, x) => a + x, 0) / STOPS); all.pieces.push(pieces); all.vertices.push(vertices); all.ms.push(ms); if (total[0] >= SEEN) all.first++; n++;
    const missing = [...want].filter((_, j) => !stops.some((b) => (b.get(j + 1) || 0) >= SEEN / 2));
    console.log(`${Math.round(seen * 100)}%`.padStart(5), `${(all.share.at(-1) * 100).toFixed(1)}%`.padStart(6), String(vertices).padStart(7), `${title} ${i} ${recipe.layout}`, total[0] >= SEEN ? '' : '(late)', missing.length ? `missing: ${missing.join(' ')}` : '');
  }
}
const mean = (l) => l.reduce((a, x) => a + x, 0) / n;
console.log({ scenes: n, timeWithAPieceInView: `${(mean(all.inView) * 100).toFixed(1)}%`, inViewAtTheStart: `${Math.round((all.first / n) * 100)}%`, shareOfThePicture: `${(mean(all.share) * 100).toFixed(1)}%`, piecesEverSeen: `${(mean(all.pieces) * 100).toFixed(1)}%`, vertices: Math.round(mean(all.vertices)), buildMs: Math.round(mean(all.ms)) });
