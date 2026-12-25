// Temples, gates and halls of the east.
import { shade } from '../kit.js';
import { TAU, tint, lit, wallMats, pane, stairs, lantern, hung, column, shrub, rock, toro, smoke, banner, fire } from './structures-kit.js';

const LACQUER = [0xa8302e, 0xb8442f, 0x8c2740], ROOFS = [0x33465e, 0x2f5a58, 0x4a3a56, 0x3c4048];

// Row of paper screens with a wooden lattice.
function shoji(k, x, y, z, w, h, n, wood, e = 0.4) {
  const c = w / n; for (let i = 0; i < n; i++) { const u = x - w / 2 + c * (i + 0.5); pane(k, u, y, z, c * 0.92, h, lit(k, shade(k.pal.window, k.r.range(0.5, 0.88)), e * k.r.range(0.05, 0.7))); pane(k, u, y, z + 0.06, 0.1, h, wood); pane(k, u, y + h * 0.62, z + 0.06, c * 0.92, 0.1, wood); pane(k, u, y, z + 0.06, c * 0.92, h * 0.24, wood); }
  for (let i = 0; i <= n; i++) k.box(x - w / 2 + c * i, y, z + 0.1, 0.26, h, 0.26, wood);
}
function rail(k, x, y, z, w, m, step = 1.6) { const n = Math.max(1, Math.round(w / step)); for (let i = 0; i <= n; i++) k.box(x - w / 2 + (w * i) / n, y, z, 0.15, 1, 0.15, m); for (const q of [0.45, 0.9]) k.box(x, y + q, z, w + 0.4, 0.12, 0.12, m); }
function sorin(k, y, h, m) { k.strut([0, y, 0], [0, y + h, 0], 0.13, m, 5, 0.05); for (let i = 0; i < 6; i++) k.cyl(0, y + h * (0.16 + i * 0.1), 0, 0.72 - i * 0.07, 0.72 - i * 0.07, 0.16, 9, m); k.sphere(0, y + h * 0.84, 0, 0.32, m, { n: 7, rows: 4 }); k.glow(0, y + h * 0.84, 0.3, k.pal.window, 1.5, 'breathe', 0.5); }
// Heavy tiled roof: lifted eaves, rafters, a ridge with horns.
function bigRoof(k, y, w, d, h, roof, trim, wood, curl = 0.3) {
  k.eaves(0, y, 0, w, d, h * 0.55, roof, curl); k.box(0, y - 0.25, 0, w * 0.84, 0.35, d * 0.8, wood);
  const rw = w * 0.5, rd = d * 0.42, ry = y + h * 0.22; k.gable(0, ry, 0, rw, h * 0.78, rd, roof, 0.7, wood);
  k.box(0, y + h - 0.1, 0, rw + 1.8, 0.55, 0.7, trim); for (const s of [-1, 1]) k.tube([[s * (rw / 2 + 0.6), y + h, 0], [s * (rw / 2 + 1), y + h + 0.9, 0], [s * (rw / 2 + 0.5), y + h + 1.6, 0]], 0.28, trim, 5, 0.06);
}

function pagoda(k, o) {
  const { r } = o, red = tint(k, r.pick(LACQUER), 0.1), wood = k.mat('wood', red, shade(red, 0.6)), dark = k.mat('wood', tint(k, 0x3a2528)), rc = tint(k, r.pick(ROOFS), 0.12), roof = k.mat('tile', rc, shade(rc, 0.6)), gold = k.mat('gold', 0xe2b04a), [st, st2] = wallMats(k, 'stone', 0x787c8a, 0.3);
  const big = o.role === 'hero', round = big && r.chance(0.4), n = r.pick(round ? [5, 6, 7] : big ? [3, 5, 5] : [3]), w0 = r.range(9.5, 12.5), h0 = round ? 4.6 : r.range(5, 6), lamps = r.pick([k.pal.accent, k.pal.window, 0xff5a3c]);
  k.box(0, 0, 0, w0 * 1.75, 1.2, w0 * 1.75, st, st2); k.box(0, 1.2, 0, w0 * 1.45, 0.8, w0 * 1.45, st2); stairs(k, 0, 0, w0 * 0.72, 3.4, 5, 0.4, 0.7, st2, st);
  rail(k, -w0 * 0.55, 1.2, w0 * 0.84, w0 * 0.6, wood); rail(k, w0 * 0.55, 1.2, w0 * 0.84, w0 * 0.6, wood);
  let y = 2, w = w0;
  for (let i = 0; i < n; i++) {
    const h = h0 * (1 - i * 0.05), b = h * 0.52, ew = w * 1.62;
    if (round) {
      k.cyl(0, y, 0, w * 0.46, w * 0.46, b, 8, dark); for (let j = 0; j < 8; j++) { const a = ((j + 0.5) / 8) * TAU; k.at(0, y, 0, a, 1, () => { pane(k, 0, 0.35, w * 0.437, w * 0.24, b * 0.72, lit(k, k.pal.window, r.range(0.25, 0.65))); pane(k, 0, 0.35, w * 0.445, 0.12, b * 0.72, wood); }); k.at(0, y, 0, (j / 8) * TAU, 1, () => k.box(0, 0, w * 0.47, 0.34, b, 0.34, wood)); }
      k.cyl(0, y + b - 0.2, 0, w * 0.5, w * 0.62, 0.5, 8, wood);
      const P = [[ew * 0.56, b + 0.35], [ew * 0.46, b + 0.3], [ew * 0.36, b + 0.75], [w * 0.42, h]]; k.lathe(0, y, 0, P, 8, roof);
      for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, c = Math.cos(a), s = Math.sin(a); k.tube([[c * w * 0.42, y + h, s * w * 0.42], [c * ew * 0.42, y + b + 0.55, s * ew * 0.42], [c * ew * 0.6, y + b + 0.95, s * ew * 0.6]], 0.14, wood, 4, 0.08); if (s > -0.2) hung(k, c * ew * 0.57, y + b + 0.5, s * ew * 0.57, lamps, 0.26, 0.25, 1); }
    } else {
      k.box(0, y, 0, w * 0.86, b, w * 0.86, dark); shoji(k, 0, y + 0.1, w * 0.435, w * 0.84, b - 0.2, 3 + (i < 2 ? 2 : 0), wood, 0.42); k.at(0, 0, 0, Math.PI / 2, 1, () => shoji(k, 0, y + 0.1, w * 0.435, w * 0.84, b - 0.2, 3, wood, 0.42));
      k.frustum(0, y + b - 0.1, 0, w * 0.9, w * 0.9, w * 1.2, w * 1.2, 0.5, wood); k.eaves(0, y + b + 0.3, 0, ew, ew, h * 0.72, roof, 0.3);
      for (const a of [-1, 1]) { hung(k, a * ew * 0.47, y + b + 0.42, ew * 0.47, lamps, 0.34, 0.3, 1.3); if (i) k.box(a * ew * 0.25, y + b + 0.3, ew * 0.5, ew * 0.48, 0.16, 0.16, wood); }
      if (i) rail(k, 0, y - 0.1, w * 0.53, w * 1.02, wood);
    }
    y += h; w *= round ? 0.92 : 0.87;
  }
  k.cone(0, y - 0.3, 0, w * 0.55, 2.2, round ? 8 : 4, roof); sorin(k, y + 1.4, 7, gold);
  for (const x of [-1, 1]) { toro(k, x * 3.4, w0 * 1.16, 1.25); shrub(k, x * w0 * 0.98, 1, w0 * 0.75, 1.5); }
  k.light(0, 4.4, w0 * 1.05, k.pal.window, 2.6, 20, 'candle'); k.light(0, y * 0.62, w0 * 1.1, lamps, 2, 24);
}

function temple(k, o) {
  const { r } = o, rc = tint(k, r.pick(ROOFS), 0.12), roof = k.mat('tile', rc, shade(rc, 0.6)), red = r.pick([0x9c3230, 0x5a3a2c, 0xa8482f]), wood = k.mat('wood', tint(k, red, 0.1)), dark = k.mat('wood', tint(k, 0x32221f)), gold = k.mat('gold', 0xdfae48), [st, st2] = wallMats(k, 'stone', 0x7a7e8c, 0.3), w = r.range(19, 25), d = 13, two = r.chance(0.55), lampC = r.pick([k.pal.accent, k.pal.window, 0xff6a3c]);
  k.box(0, 0, 0, w + 7, 1.9, d + 6, st, st2); stairs(k, 0, 0, d / 2 + 3, 6.5, 6, 0.32, 0.6, st2, st); for (const s of [-1, 1]) { rail(k, s * (w / 4 + 3.4), 1.9, d / 2 + 2.7, w / 2 - 3.4, wood); k.box(s * 3.6, 0, d / 2 + 4.6, 0.6, 1.7, 3.6, st2); }
  k.box(0, 1.9, -0.5, w, 5, d - 2, dark); shoji(k, 0, 2.1, d / 2 - 1.45, w - 0.6, 3.7, 11, wood, 0.46); k.box(0, 5.9, 0.3, w + 0.8, 0.7, d, wood);
  for (let i = 0; i < 6; i++) k.cyl(-w / 2 + (w * i) / 5, 1.9, d / 2 + 0.7, 0.34, 0.3, 4.4, 8, wood);
  let y = 6.7; if (two) { k.eaves(0, y, 0, w + 7.5, d + 6.5, 3, roof, 0.3); k.box(0, y + 1.6, 0, w * 0.72, 3.6, d * 0.62, dark); shoji(k, 0, y + 2.3, d * 0.31 + 0.05, w * 0.7, 2.2, 9, wood, 0.42); rail(k, 0, y + 1.7, d * 0.4, w * 0.8, wood); k.at(0, 0, 0, 0, 1, () => bigRoof(k, y + 5.2, w * 0.98, d * 1.05, 6.4, roof, gold, wood)); }
  else bigRoof(k, y, w + 7, d + 6.5, 8.6, roof, gold, wood);
  // giant paper lantern over the stairs, smaller ones along the eaves
  hung(k, 0, 6.4, d / 2 + 2, 0xff5236, 1.15, 0.1, 3.4); for (let i = -4; i <= 4; i++) if (i) hung(k, i * (w + 3) * 0.115, 6.5, d / 2 + 2.6, lampC, 0.36, 0.25, 1.2);
  // incense burner
  k.lathe(0, 0, d / 2 + 11, [[0.7, 0], [0.4, 0.4], [1.1, 0.9], [1.2, 1.5], [0.9, 1.6]], 9, gold); k.glow(0, 1.8, d / 2 + 11, 0xff7a3a, 1.5, 'candle', 0.8); smoke(k, 0, 1.6, d / 2 + 11, 0.9);
  for (const s of [-1, 1]) { toro(k, s * 4.6, d / 2 + 7, 1.4); toro(k, s * 5.4, d / 2 + 11, 1.4); k.at(s * (w / 2 + 6), 0, 3, 0, 1, () => { const c = tint(k, 0x2c5540), leaf = k.mat('leaf', c, shade(c, 1.5), 0.5, 0.1); k.tube([[0, 0, 0], [s * 0.8, 2, 0], [-s * 0.2, 4, 0], [s * 0.7, 5.6, 0]], 0.35, dark, 5, 0.15); for (const [a, b, q] of [[1.4, 3.1, 1.6], [-1.1, 4.4, 1.7], [0.9, 6, 1.9]]) k.blob(s * a, b, 0, q, leaf, { ry: q * 0.4, n: 8, rows: 4 }); }); }
  k.light(0, 4, d / 2 + 4, k.pal.window, 3, 20, 'candle'); k.light(-w * 0.45, 5, d / 2 + 5, lampC, 1.8, 16, 'candle'); k.light(w * 0.45, 5, d / 2 + 5, lampC, 1.8, 16, 'candle'); k.light(0, 14, d / 2 + 6, k.pal.window, 1.6, 20);
}

function gateway(k, w, h, red, cap, rope) { // one torii
  const m = k.mat('wood', red, shade(red, 0.7)), b = k.mat('wood', cap), R = w * 0.05;
  for (const s of [-1, 1]) { k.strut([s * w * 0.5, 0, 0], [s * w * 0.45, h * 0.94, 0], R * 1.15, m, 9, R); k.cyl(s * w * 0.5, 0, 0, R * 1.7, R * 1.5, h * 0.09, 9, b); }
  k.box(0, h * 0.7, 0, w * 1.22, h * 0.07, R * 1.5, m); k.box(0, h * 0.77, 0, w * 0.06, h * 0.13, R * 1.2, m);
  const n = 8, W = w * 0.76, at = (i, dy) => { const t = (i / n) * 2 - 1; return [t * W, h * 0.9 + Math.pow(Math.abs(t), 2.4) * h * 0.07 + dy]; };
  for (let i = 0; i < n; i++) for (const [y0, y1, d, q] of [[0, h * 0.06, R * 1.9, m], [h * 0.06, h * 0.12, R * 3, b]]) { const A = at(i, y0), B = at(i + 1, y0), C = at(i + 1, y1), D = at(i, y1); for (const z of [-d, d]) k.poly([[...A, z], [...B, z], [...C, z], [...D, z]], q); k.poly([[...D, -d], [...D, d], [...C, d], [...C, -d]], q); k.poly([[...A, -d], [...A, d], [...B, d], [...B, -d]], q); }
  if (rope) { k.cable([-w * 0.465, h * 0.66, R * 0.9], [w * 0.465, h * 0.66, R * 0.9], h * 0.05, R * 0.55, k.mat('cloth', 0xd8c49a, 0xb49c6c, 0.1, 0, 2), 8, (p, i) => { if (i % 2) k.poly([[p[0] - 0.3, p[1], p[2] + 0.1], [p[0] + 0.3, p[1], p[2] + 0.1], [p[0] + 0.05, p[1] - 1.3, p[2] + 0.1]], k.mat('cloth', 0xf2f0ea, 0xf2f0ea, 0.35, 0.3)); }); }
}
function torii(k, o) {
  const { r } = o, w = r.range(9, 12), h = r.range(10, 13), red = tint(k, r.pick([0xd8452e, 0xc7352f, 0xd45a34]), 0.06);
  gateway(k, w, h, red, 0x2c2a38, true); if (r.chance(0.5)) for (const z of [-2.6, 2.6]) for (const s of [-1, 1]) { k.strut([s * w * 0.5, 0, z], [s * w * 0.49, h * 0.42, z], 0.32, k.mat('wood', red), 7); k.box(s * w * 0.49, h * 0.3, z / 2, 0.3, 0.4, 3, k.mat('wood', red)); k.cone(s * w * 0.49, h * 0.42, z, 0.5, 0.4, 4, k.mat('wood', 0x2c2a38)); }
  hung(k, 0, h * 0.69, 0, k.pal.window, 0.6, 0.5, 2.6);
  for (const s of [-1, 1]) { toro(k, s * w * 0.78, 2.5, 1.5); k.light(s * w * 0.62, 1.2, 4.5, 0xffa25a, 2.6, 16, 'candle'); rock(k, s * (w * 0.95), 0, -1, r.range(0.8, 1.7)); }
  for (let i = 0; i < 5; i++) k.box(r.range(-0.4, 0.4), 0, 1 + i * 1.8, 2.8, 0.14, 1.2, k.mat('stone', 0x7a7e8c));
}
// A tunnel of vermilion gates climbing a hill.
function thousandGates(k, o) {
  const { r } = o, n = r.int(15, 19), dir = r.sign(), red = tint(k, r.pick([0xe04a2c, 0xd8402f]), 0.04), st = k.mat('stone', tint(k, 0x767a88, 0.3)), moss = k.mat('grass', tint(k, 0x34584a, 0.4)); const bend = r.range(1.5, 4);
  const rise = r.range(5, 7.5), at = (i) => { const t = i / (n - 1); return [dir * (-8 + 16 * t + bend * Math.sin(t * 5.6) * 0.6), rise * t * t, 14 - 29 * t]; };
  for (let i = 0; i < n; i++) { const [x, y, z] = at(i), [a, , c] = at(Math.min(n - 1, i + 1)), [e, , f] = at(Math.max(0, i - 1)), ry = Math.atan2(a - e, c - f);
    k.frustum(x, -1, z - 0.4, 7.5 + y, 3 + y * 0.6, 4.4, 2.2, y + 1.02, moss); k.at(x, y, z, ry, r.range(0.96, 1.05), () => { gateway(k, 3.6, 5, red, 0x2a2633, false); k.box(0, 0, 0, 3, 0.2, 1.6, st); if (i % 2) lantern(k, 0, 3, 0, k.pal.window, 0.3, 1.8); }); }
  for (const i of [1, 0.28 * n, 0.52 * n, 0.76 * n, n - 2]) { const [x, y, z] = at(Math.round(i)); k.light(x, y + 2.6, z + 1.4, 0xffa050, 2.6, 9.5, 'candle'); }
  const [x, y, z] = at(0); toro(k, x - 3, z + 2, 1.3); toro(k, x + 3, z + 2, 1.3); for (let i = 0; i < 8; i++) { const [a, , c] = at(r.int(0, n - 1)); shrub(k, a + r.sign() * r.range(4.5, 7), 0.6, c + r(), r.range(0.9, 1.9)); }
}

function shrine(k, o) {
  const { r } = o, red = tint(k, r.pick(LACQUER), 0.08), wood = k.mat('wood', red), dark = k.mat('wood', tint(k, 0x33231f)), rc = tint(k, r.pick([0x3f6a60, 0x4a3b34, 0x3a4458]), 0.12), roof = k.mat('tile', rc, shade(rc, 0.6)), [st, st2] = wallMats(k, 'stone', 0x7a7e8a, 0.3), gold = k.mat('gold', 0xdcae4c);
  k.box(0, 0, -2, 8, 1.4, 7, st, st2); stairs(k, 0, 0, 1.5, 2.6, 4, 0.35, 0.5, st2, st);
  k.box(0, 1.4, -2.2, 4.6, 3, 3.6, dark); shoji(k, 0, 1.6, -0.35, 4.4, 2.5, 4, wood, 0.5); for (const s of [-1, 1]) for (const z of [0.9, -4.4]) k.box(s * 2.7, 1.4, z, 0.3, 3.4, 0.3, wood);
  bigRoof(k, 4.8, 8.6, 8.4, 3.6, roof, gold, wood, 0.35); k.push(); k.translate(0, 0, -1.8); k.pop();
  for (const s of [-1, 1]) k.strut([s * 0.4, 8, -1], [s * 1.5, 9.9, -1], 0.12, wood, 4);
  k.cable([-2.6, 4.5, 1.2], [2.6, 4.5, 1.2], 0.35, 0.17, k.mat('cloth', 0xdcc897, 0xb79f70, 0.1, 0, 3), 8, (p, i) => { if (i % 2) k.poly([[p[0] - 0.16, p[1], 1.4], [p[0] + 0.16, p[1], 1.4], [p[0], p[1] - 0.8, 1.4]], k.mat('cloth', 0xf4f1ea, 0xf4f1ea, 0.4, 0.3)); });
  for (const s of [-1, 1]) { hung(k, s * 2.2, 4.4, 1.9, r.pick([k.pal.accent, 0xff5a3c]), 0.4, 0.3, 1.8); toro(k, s * 3.4, 5.4, 1.1);
    k.at(s * 2.3, 0, 4.2, -s * 0.5, 1, () => { const w = k.mat('stone', 0xb9bccb); k.box(0, 0, 0, 0.9, 0.9, 0.9, st); k.blob(0, 1.5, 0, 0.42, w, { ry: 0.75, jag: 0.08, n: 7, rows: 4 }); k.blob(0, 2.35, 0.15, 0.3, w, { jag: 0.05, n: 6, rows: 4 }); for (const e of [-1, 1]) k.cone(e * 0.16, 2.5, 0.1, 0.11, 0.4, 4, w); k.cone(0, 2.25, 0.42, 0.1, 0.05, 4, w); k.box(0, 1.85, 0.2, 0.55, 0.14, 0.5, k.mat('cloth', 0xe03a34, 0xe03a34, 0.4)); }); }
  k.at(0, 0, 8.2, 0, 1, () => gateway(k, 5, 5.6, red, 0x2a2633, false)); rock(k, -5, 0.2, 1, 1); shrub(k, 5.2, 0.6, 0, 1.4); shrub(k, -5.4, 0.8, -2.6, 1.7); k.light(0, 3.4, 3, k.pal.window, 2.4, 13, 'candle'); k.light(0, 4, 10, 0xffa25a, 1.6, 11, 'candle');
}

// Many-storeyed bathhouse glowing over a red bridge.
function bathhouse(k, o) {
  const { r } = o, red = tint(k, 0xb23a30, 0.08), wood = k.mat('wood', red, shade(red, 0.6)), dark = k.mat('wood', tint(k, 0x3a2622, 0.15)), rc = tint(k, r.pick([0x2f5f58, 0x2e4a66, 0x3f3d5a]), 0.1), roof = k.mat('tile', rc, shade(rc, 0.6)), gold = k.mat('gold', 0xe0b04c), [st, st2] = wallMats(k, 'stone', 0x6e7282, 0.3), la = r.pick([0xff5a36, k.pal.accent]), f = r.sign();
  k.frustum(0, -3, -2, 40, 24, 33, 18, 7, st, st2);
  const block = (x, y, z, w, d, floors, fh, top) => { for (let i = 0; i < floors; i++) { const Y = y + i * fh, W = w - i * 0.9; k.box(x, Y, z, W, fh, d, dark); k.at(x, 0, z, 0, 1, () => { shoji(k, 0, Y + 0.5, d / 2 + 0.05, W - 0.4, fh - 1.4, Math.round(W / 2), wood, 0.5); k.box(0, Y + 0.1, d / 2 + 0.6, W + 1, 0.2, 1.4, wood); rail(k, 0, Y + 0.3, d / 2 + 1.2, W + 0.8, wood, 2.2); if (i < floors - 1 || !top) k.eaves(0, Y + fh - 0.5, 0, W + 4.4, d + 4.4, 1.5, roof, 0.4); }); }
    k.at(x, 0, z, 0, 1, () => { if (top) bigRoof(k, y + floors * fh, w + 3 - floors * 0.9, d + 4.5, top, roof, gold, wood, 0.34); for (let i = 0; i < 4; i++) hung(k, (i / 3 - 0.5) * (w + 1.5), y + fh - 0.6, d / 2 + 2, la, 0.42, 0.25, 1.5); }); };
  block(0, 4, 0, 21, 11, 3, 4.4, 5.8); block(-f * 13, 4, 1.5, 11, 9, 2, 4, 4.2); block(f * 13, 4, 1, 9, 9, 1, 4, 3.8); k.at(f * 13.5, 0, -3, 0, 1, () => { block(0, 9, 0, 6.5, 6.5, 3, 3.8, 3.8); }); block(-f * 2, 21.5, -0.5, 8.5, 7, 1, 3.6, 4.2);
  k.cyl(-f * 14.5, 10, -5, 1.2, 0.9, 17, 9, k.mat('brick', tint(k, 0x7a4a40), 0x4a3030)); smoke(k, -f * 14.5, 27, -5, 2);
  // bridge
  for (let i = 0; i < 14; i++) { const t = i / 13, y = 0.8 + 3.2 * Math.sin(t * 1.57), z = 20 - 11.5 * t; k.box(0, y, z, 4, 0.3, 1, wood); if (i % 2 === 0) for (const s of [-1, 1]) { k.box(s * 2, y - 2, z, 0.25, 3.5, 0.25, wood); k.box(s * 2, y + 1.4, z, 0.34, 0.25, 0.34, gold); } for (const s of [-1, 1]) k.box(s * 2, y + 1.05, z, 0.16, 0.16, 1.1, wood); }
  for (const s of [-1, 1]) { toro(k, s * 3.6, 18, 1.6); shrub(k, s * 17, 2.2, 10, 2.4); shrub(k, s * 11, 1.6, 12, 1.8); banner(k, s * 3.6, 9.2, 7.6, 1.3, 3.4, la, shade(la, 0.7)); }
  k.light(0, 7, 12, 0xffa850, 4, 22, 'candle'); k.light(-f * 13, 9, 10, 0xffa850, 2.6, 17, 'candle'); k.light(f * 13, 8, 10, 0xffa850, 2.6, 17, 'candle'); k.light(f * 13, 19, 6, la, 2.6, 16); k.light(0, 17, 11, la, 2.4, 20); k.light(0, 26, 7, k.pal.window, 1.6, 14); k.light(0, 3, 21, 0xffa850, 1.8, 12, 'candle');
}

// White hilltop keep on battered stone.
function heronCastle(k, o) {
  const { r } = o, white = tint(k, 0xd6d6e2, 0.1), wall = k.mat('matte', white), rc = tint(k, r.pick([0x3d4c66, 0x35565a, 0x48425e]), 0.1), roof = k.mat('tile', rc, shade(rc, 0.6)), [st, st2] = wallMats(k, 'stone', 0x7c7f8c, 0.2), dark = k.mat('wood', tint(k, 0x2c2430)), gold = k.mat('gold', 0xe0b352), f = r.sign();
  const keep = (x, z, w, d, n, base, big) => k.at(x, 0, z, 0, 1, () => {
    k.frustum(0, -2, 0, w * 1.5, d * 1.6, w * 1.06, d * 1.06, base + 2, st, st2); let y = base, W = w, D = d;
    for (let i = 0; i < n; i++) { const h = 3.5; k.box(0, y, 0, W, h, D, wall); k.box(0, y, 0, W + 0.12, 0.9, D + 0.12, dark); const c = Math.max(3, Math.round(W / 2)); for (let j = 0; j < c; j++) { const u = (j / (c - 1) - 0.5) * W * 0.78; pane(k, u, y + 1.4, D / 2 + 0.08, 0.85, 1.25, lit(k, k.pal.window, r.chance(0.75) ? 0.6 : 0.05)); for (const q of [-0.2, 0.2]) pane(k, u + q, y + 1.4, D / 2 + 0.12, 0.1, 1.25, dark); }
      const last = i === n - 1; if (last) bigRoof(k, y + h, W + 3.2, D + 3.4, 4.6, roof, gold, wall, 0.3); else { k.eaves(0, y + h - 0.2, 0, W + 3.6, D + 3.6, 1.9, roof, 0.4); if (big && i % 2 === 0) k.push(), k.translate(0, y + h, D / 2 + 0.6), k.rotateY(Math.PI / 2), k.gable(0, 0, 0, 2.6, 2.6, W * 0.42, roof, 0.5, wall), k.pop(); else if (big) for (const s of [-1, 1]) k.push(), k.translate(s * W * 0.25, y + h, D / 2 + 0.6), k.rotateY(Math.PI / 2), k.gable(0, 0, 0, 2.2, 1.9, W * 0.24, roof, 0.4, wall), k.pop(); }
      y += h + (last ? 0 : 0.9); W *= 0.86; D *= 0.86; } });
  keep(0, -4, 17, 13, r.int(4, 5), 8, true); keep(-f * 15, 0, 8.5, 7.5, 2, 6, false); keep(f * 14, -1, 9, 8, 3, 5, false);
  k.frustum(0, -2, 7, 46, 9, 43, 5, 6, st, st2); for (const [x0, w] of [[-13, 17], [13, 17]]) { k.box(x0, 4, 8, w, 2.6, 1, wall); k.gable(x0, 6.6, 8, w, 0.9, 1.6, roof, 0.3); for (let i = 0; i < 6; i++) pane(k, x0 + (i - 2.5) * 2.6, 5.1, 8.6, 0.4, 0.5, dark); }
  k.box(0, 0, 8.6, 6, 6, 3.4, dark); k.box(0, 0, 10.4, 3.4, 4, 0.2, k.mat('wood', 0x5a3a28)); k.box(0, 5.6, 8.6, 9, 3, 4, wall); for (let i = -1; i < 2; i++) pane(k, i * 2.4, 6.6, 10.7, 1.4, 1, lit(k, k.pal.window, 0.55)); k.at(0, 0, 8.6, 0, 1, () => bigRoof(k, 8.6, 12, 7, 3.2, roof, gold, wall, 0.3));
  for (const s of [-1, 1]) { hung(k, s * 2.6, 5.4, 11.2, k.pal.accent, 0.4, 0.2, 1.8); k.at(s * 18, 0, 14, 0, 1, () => { const c = r.chance(0.6) ? [0xf2b6cf, 0xffe0ee] : [0x2c5540, 0x4a8060]; k.tube([[0, 0, 0], [0.4 * s, 2.4, 0], [0, 4, 0]], 0.35, dark, 5, 0.2); for (let i = 0; i < 4; i++) k.blob(r.range(-2, 2), 4.6 + r() * 1.4, r.range(-1, 1), r.range(1.3, 2), k.mat('leaf', tint(k, c[0], 0.1), c[1], 0.5, 0.15), { n: 7, rows: 4 }); }); k.light(s * 9, 9, 13, k.pal.window, 1.7, 22); }
  k.light(0, 13, 14, k.pal.window, 2.1, 26); k.light(0, 26, 9, k.pal.accent2, 1.6, 22); k.light(f * 14, 13, 9, k.pal.window, 2.2, 15); k.light(-f * 15, 11, 9, k.pal.window, 2, 14);
}

// Carved ceremonial street gate with three roofs.
function paifang(k, o) {
  const { r } = o, c = tint(k, r.pick([0xb3352e, 0x2f6a68, 0xa83a58]), 0.06), wood = k.mat('wood', c, shade(c, 0.6)), rc = tint(k, r.pick([0xb98a3a, 0x2f6b62, 0x35486a]), 0.08), roof = k.mat('tile', rc, shade(rc, 0.6)), gold = k.mat('gold', 0xe4b650), st = k.mat('stone', tint(k, 0x8a8d9a, 0.25)), h = r.range(8, 10);
  const xs = [-9, -4, 4, 9], sp = [[-6.5, h - 2.4, 5], [6.5, h - 2.4, 5], [0, h, 8]];
  for (const x of xs) { k.box(x, 0, 0, 1.6, 1.8, 2.4, st); k.cyl(x, 1.8, 0, 0.48, 0.42, (Math.abs(x) < 5 ? h : h - 2.4) - 0.2, 9, wood); k.sphere(x, 2.1, 1.3, 0.55, st, { n: 7, rows: 5 }); }
  for (const [x, y, w] of sp) { k.box(x, y - 1.6, 0, w, 0.5, 0.7, wood); k.box(x, y - 1.1, 0, w, 1.2, 0.3, k.mat('matte', shade(c, 0.45))); k.box(x, y + 0.1, 0, w + 0.6, 0.5, 0.9, wood); for (let i = 0; i < w; i++) k.box(x - w / 2 + i + 0.5, y + 0.6, 0, 0.4, 0.6, 1.7, i % 2 ? gold : wood); k.at(x, 0, 0, 0, 1, () => { k.eaves(0, y + 1.3, 0, w + 3.6, 5, 1.7, roof, 0.5); k.box(0, y + 2.85, 0, w * 0.4 + 1, 0.4, 0.5, gold); for (const s of [-1, 1]) k.cone(s * (w * 0.2 + 0.5), y + 3.1, 0, 0.3, 1, 5, gold); }); hung(k, x, y - 1.5, 0.6, 0xff4a36, w > 6 ? 0.8 : 0.5, 0.2, w > 6 ? 3 : 2); }
  for (let i = 0; i < 4; i++) pane(k, -2.4 + i * 1.6, h - 0.95, 0.2, 1, 0.9, lit(k, k.pal.window, 0.55)); 
  k.light(0, h - 2.5, 3, 0xffa24e, 3, 14, 'candle'); k.light(-7, 3, 4, k.pal.window, 2, 12); k.light(7, 3, 4, k.pal.window, 2, 12);
}

const stoneLantern = (k, o) => { toro(k, 0, 0, o.r.range(1.2, 1.6), 0, true, o.role === 'near'); if (o.role === 'near') { rock(k, 0.9, 0, 0.3, 0.45); k.light(0, 2.4, 0.8, k.pal.window, 0.8, 6, 'candle'); } };
// String of paper lanterns between bamboo poles.
function lanternRow(k, o) {
  const { r } = o, m = k.mat('wood', tint(k, 0x54603a)), c = [k.pal.accent, k.pal.window, k.pal.accent2]; for (const s of [-1, 1]) k.strut([s * 2, 0, 0], [s * 2, 5.4, 0], 0.07, m, 5); let i0 = r.int(0, 2);
  k.cable([-2, 5.2, 0], [2, 5.2, 0], 0.5, 0.025, m, 6, (p, i) => { if (i % 2) hung(k, ...p, c[(i + i0) % 3], 0.24, 0.12, 0.9); });
}

export default [
  { id: 'pagoda', name: 'Pagoda', size: [20, 38, 20], roles: ['hero', 'mid'], tags: { eastern: 1.2, sacred: 0.8, ancient: 0.4, romance: 0.4, forest: 0.3, dreamy: 0.3 }, build: pagoda },
  { id: 'temple', name: 'Temple Hall', size: [32, 21, 26], roles: ['hero'], tags: { eastern: 1.1, sacred: 1, ancient: 0.5, forest: 0.3, hope: 0.2 }, build: temple },
  { id: 'torii', name: 'Torii', size: [14, 13, 7], roles: ['hero', 'mid'], tags: { eastern: 1.1, sacred: 0.9, water: 0.5, dreamy: 0.5, lonely: 0.5, melancholy: 0.4 }, build: torii },
  { id: 'thousandgates', name: 'Thousand Gates', size: [24, 13, 28], roles: ['hero'], not: ['street', 'rooftops', 'undersea'], tags: { eastern: 1.1, sacred: 0.9, forest: 0.6, magic: 0.5, dreamy: 0.4 }, build: thousandGates },
  { id: 'shrine', name: 'Fox Shrine', size: [12, 10, 16], roles: ['mid'], tags: { eastern: 1.1, sacred: 0.9, forest: 0.6, magic: 0.4, animal: 0.3, cozy: 0.3 }, build: shrine },
  { id: 'bathhouse', name: 'Bathhouse', size: [40, 36, 26], roles: ['hero'], tags: { eastern: 1, magic: 0.8, fantasy: 0.7, dreamy: 0.6, cozy: 0.5, water: 0.4, party: 0.3 }, rare: 0.9, build: bathhouse },
  { id: 'heroncastle', name: 'Heron Castle', size: [44, 34, 28], roles: ['hero'], tags: { eastern: 1.1, epic: 0.7, war: 0.5, ancient: 0.5, snow: 0.3, flower: 0.4 }, build: heronCastle },
  { id: 'paifang', name: 'Dragon Gate', size: [22, 14, 6], roles: ['mid', 'hero'], tags: { eastern: 1.1, city: 0.4, urban: 0.4, party: 0.4, gold: 0.4, carnival: 0.3 }, build: paifang },
  { id: 'stonelantern', name: 'Stone Lanterns', size: [1.5, 4, 1.5], roles: ['near', 'scatter'], not: ['undersea', 'crater'], tags: { eastern: 0.9, sacred: 0.7, melancholy: 0.3 }, build: stoneLantern },
  { id: 'lanternrow', name: 'Paper Lanterns', size: [4.2, 5.5, 1], roles: ['near'], not: ['undersea', 'crater'], tags: { eastern: 0.9, party: 0.6, cozy: 0.5, romance: 0.4, carnival: 0.4 }, build: lanternRow },
];
