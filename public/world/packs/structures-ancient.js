// Monuments of old worlds.
import { shade, mixColor } from '../kit.js';
import { TAU, tint, lit, wallMats, pane, lancet, disc, stairs, lantern, fire, column, shrub, rock, cypress, archBay, brazier, banner } from './structures-kit.js';

const SAND = [0xc09a66, 0xb58a5c, 0xc7a578];
const WARM = 0xffa850;

function pyramid(k, o) {
  const { r } = o, c = tint(k, r.pick(SAND), 0.18), W = r.range(40, 52), H = W * r.range(0.6, 0.68), n = 24, m = [0, 1, 2].map((i) => k.mat('stone', shade(c, 0.86 + i * 0.12), shade(c, 0.6), 0.5, 0, 0.8)), smooth = k.mat('marble', shade(c, 1.3)), beam = r.chance(0.6), [st, st2] = wallMats(k, 'stone', r.pick(SAND), 0.2);
  const cap = r.range(0.7, 0.85); // polished casing survives near the top
  for (let i = 0; i < n; i++) { const t = i / n, w = W * (1 - t), y = H * t, h = H / n; if (t > cap) { k.frustum(0, y, 0, w + 0.8, w + 0.8, W * (1 - cap) * 0.12, W * (1 - cap) * 0.12, H * (0.97 - t), smooth); break; } k.box(r.range(-0.12, 0.12), y, 0, w, h, w, m[r.int(0, 2)], m[2]); }
  k.frustum(0, H * 0.955, 0, 1.8, 1.8, 0, 0, 1.9, k.mat('gold', 0xffcc55)); k.lamp(0, H + 0.6, 0.8, k.pal.accent2, 2, 14, 'breathe'); if (beam) k.ray(0, H, 0, [0, 1, 0], 70, 0.7, 2.6, k.pal.accent, { mode: 'breathe', strength: 0.4 });
  // lit entrance high on the face, mortuary temple below
  const ez = W / 2; k.box(0, 0, ez * 0.86, 7.5, 6.5, 5, st); k.gable(0, 6.5, ez * 0.86 + 0.2, 7.5, 2.2, 5, st2, 0.3); pane(k, 0, 0.6, ez * 0.86 + 2.6, 2.4, 4.2, lit(k, 0xffb050, 0.35)); stairs(k, 0, 0, ez * 0.86 + 2.5, 4, 3, 0.25, 0.5, st2, st);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) column(k, s * (4.6 + i * 2.6), 0, ez + 1, 0.55, 4.6, st, st2, 7); k.box(s * 8.5, 4.6, ez + 1, 9.6, 0.9, 1.9, st2);
    k.frustum(s * 2.9, 0, ez + 7, 1.1, 1.1, 0.75, 0.75, 7.5, st); k.frustum(s * 2.9, 7.5, ez + 7, 0.75, 0.75, 0, 0, 1, k.mat('gold', 0xffcc55)); brazier(k, s * 5.4, 0, ez + 6, 1.3, 2.6, 19); }
  const q = r.sign(); for (let j = 0; j < 2; j++) { const w = 13 - j * 3, x = q * (W * 0.52 + 5 + j * 1), z = 6 + j * 13; for (let i = 0; i < 8; i++) k.box(x, i * w * 0.08, z, w * (1 - i / 8), w * 0.08, w * (1 - i / 8), m[(i + j) % 3]); }
  k.light(0, 9, ez + 7, WARM, 2.6, 34); k.light(-q * W * 0.36, 5, ez + 3, WARM, 1.8, 24);
}

function sphinx(k, o) {
  const { r } = o, c = tint(k, r.pick(SAND), 0.15), m = k.mat('rock', shade(c, 1.1)), st = k.mat('stone', c, shade(c, 0.6)), dark = k.mat('rock', shade(c, 0.55)), gold = tint(k, r.pick([0xe0a83c, 0xd9b060]), 0.05), blue = tint(k, r.pick([0x2f5fa0, 0x2c7a86, 0x7a3a5a]), 0.1), stripe = k.mat('cloth', gold, blue, 0.12, 0, 1.6), glowEye = r.chance(0.6), d = r.sign();
  k.at(0, 0, 0, d * r.range(0.45, 0.7), 1.4, () => {
    k.box(0, 0, 0, 12, 1.6, 34, st, k.mat('stone', shade(c, 1.2))); k.push(); k.translate(0, 1.6, 0);
    k.sphere(0, 3.6, -4, 3.9, m, { ry: 3.8, rz: 9.5, n: 14, rows: 9 }); for (const s of [-1, 1]) { k.sphere(s * 2.9, 2.8, -9, 2.4, m, { ry: 3.6, rz: 4, n: 10, rows: 7 }); k.sphere(s * 2.4, 3.2, 3.2, 2, m, { ry: 3.4, rz: 2.6, n: 10, rows: 7 });
      k.tube([[s * 2.6, 1.05, 2], [s * 2.6, 1.05, 12.6]], 1.15, m, 8); k.sphere(s * 2.6, 1.1, 13, 1.35, m, { ry: 1.15, rz: 1.8, n: 9, rows: 6 }); for (const q of [-0.5, 0, 0.5]) k.box(s * 2.6 + q, 0.4, 14.5, 0.1, 1, 0.3, dark); k.sphere(s * 3.7, 0.8, -4.6, 0.95, m, { rz: 3.4, n: 8, rows: 5 }); }
    k.tube([[2.4, 0.8, -12.6], [4.6, 0.7, -11], [4.9, 0.7, -7.5], [4.3, 1.5, -6]], 0.45, m, 6, 0.55);
    k.frustum(0, 1, 4.6, 5.6, 3, 4, 3, 6.4, m); // chest and altar stele
    pane(k, 0, 0.2, 6.4, 1.7, 2.8, lit(k, k.pal.accent, 0.12)); k.box(0, 0, 6.2, 2.4, 3.4, 0.3, st);
    // headdress: cap, flared wings, lappets
    const hy = 9.6; k.sphere(0, hy, 3.9, 1.95, m, { ry: 2.35, rz: 2, n: 12, rows: 9 });
    k.sphere(0, hy + 0.9, 3.3, 2.5, stripe, { ry: 2, rz: 2.4, n: 14, rows: 6, from: 0.42 }); for (const s of [-1, 1]) { k.poly([[s * 1.7, hy + 1.9, 4.2], [s * 3.8, hy - 1.7, 3.5], [s * 2.8, hy - 2.7, 4], [s * 1.6, hy - 1.6, 4.9]], stripe); k.poly([[s * 1.7, hy + 1.9, 4.2], [s * 3.8, hy - 1.7, 3.5], [s * 3, hy - 2.4, 1.6], [s * 1.6, hy + 1.6, 1.8]], stripe); k.box(s * 1.75, hy - 5.2, 5.4, 1.1, 3.4, 0.5, stripe); }
    k.poly([[-3, hy - 2.4, 1.6], [3, hy - 2.4, 1.6], [1.6, hy + 1.8, 1.6], [-1.6, hy + 1.8, 1.6]], stripe); k.box(0, hy + 1.1, 5.35, 3, 0.45, 0.6, k.mat('gold', gold));
    k.strut([0, hy + 1.4, 5.7], [0, hy + 2.6, 6.1], 0.2, k.mat('gold', gold), 5, 0.1); k.box(0, hy - 0.75, 5.75, 0.55, 1.2, 0.75, m); // nose
    for (const s of [-1, 1]) { pane(k, s * 0.72, hy + 0.15, 5.86, 0.72, 0.3, glowEye ? lit(k, k.pal.accent, 0.8) : dark); k.box(s * 0.75, hy + 0.55, 5.6, 1, 0.16, 0.45, dark); k.sphere(s * 1.95, hy, 4.4, 0.4, m, { ry: 0.6, rz: 0.2, n: 6, rows: 4 }); if (glowEye) k.glow(s * 0.72, hy + 0.3, 6.1, k.pal.accent, 1.1, 'breathe', 0.7); }
    k.box(0, hy - 1.25, 5.65, 1.1, 0.16, 0.4, dark); k.frustum(0, hy - 4, 5.6, 0.7, 0.6, 0.5, 0.5, 2.2, k.mat('gold', gold));
    k.pop(); for (const s of [-1, 1]) { brazier(k, s * 5, 1.6, 15.5, 1.1, 2.4, 17); }
    k.light(0, 4.5, 14, WARM, 3.4, 17, 'candle'); k.light(-d * 9, 5, 3, WARM, 2.2, 18);
  });
  k.frustum(-d * 21, 0, -9, 6, 6, 4.6, 4.6, 1.2, st); k.box(-d * 21, 1.2, -9, 2, 8, 2, st); for (let i = 0; i < 5; i++) rock(k, r.range(-24, 24), 0, r.range(17, 22), r.range(0.5, 1.3), 0xb08c60);
}

function greekTemple(k, o) {
  const { r } = o, c = tint(k, r.pick([0xd9d3c6, 0xd8c8a8, 0xcfd2dc]), 0.12), m = k.mat('marble', c), m2 = k.mat('marble', shade(c, 0.8)), st = k.mat('stone', shade(c, 0.85)), ruined = r.chance(0.45), nx = r.pick([6, 8]), nz = nx + 3, gap = nx === 6 ? 3.4 : 2.9, w = (nx - 1) * gap, d = (nz - 1) * 2.7, h = r.range(8.5, 10), stat = r.pick([k.pal.accent2, 0xffcc66, k.pal.accent]);
  k.at(0, 0, -4, r.sign() * r.range(0.25, 0.5), 1, () => {
    for (let i = 0; i < 4; i++) k.box(0, i * 0.55, 0, w + 7 - i * 1.3, 0.55, d + 7 - i * 1.3, st, m); const y = 2.2;
    const missing = (i, j) => ruined && r() < (j > nz * 0.4 ? 0.12 : 0.45);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (i && j && i < nx - 1 && j < nz - 1) continue; const x = -w / 2 + i * gap, z = d / 2 - j * 2.7, gone = (i > 0 && i < nx - 1 || j > 0) && missing(i, nz - j); column(k, x, y, z, 0.72, gone ? r.range(1.4, h * 0.6) : h, m, m2, j === 0 || i === 0 || i === nx - 1 ? 8 : 6); }
    // cella glows from inside
    k.box(0, y, -1, w - 6, ruined ? h * 0.5 : h, d - 8, m2); lancet(k, 0, y, (d - 8) / 2 - 0.95, 3.4, h * 0.78, lit(k, k.pal.window, 0.28), m2, false); k.box(0, y, d / 2 - 4.4, 1.6, 1.4, 1.6, m); k.sphere(0, y + 4, d / 2 - 4.4, 0.75, k.mat('gold', 0xf0c060), { ry: 0.9, n: 8, rows: 6 }); k.lathe(0, y + 1.4, d / 2 - 4.4, [[0.8, 0], [0.5, 1], [0.85, 1.8], [0.4, 2.2]], 9, k.mat('gold', 0xf0c060));
    const T = y + h; k.box(0, T, d / 2, w + 2.4, 1.1, 2, m); k.box(0, T + 1.1, d / 2, w + 2.2, 1.1, 1.8, m2); for (let i = 0; i < nx * 2 - 1; i++) k.box(-w / 2 + (i * gap) / 2, T + 1.15, d / 2 + 0.95, 0.75, 1, 0.2, m);
    if (!ruined) { for (const s of [-1, 1]) k.box(s * w / 2, T, 0, 2, 2.2, d, m); const rh = 3.6; k.box(0, T + 2.2, 0, w + 3.2, 0.4, d + 3, m);
      k.push(); k.translate(0, T + 2.6, 0); k.rotateY(Math.PI / 2); k.gable(0, 0, 0, d + 1.4, rh, w + 2, k.mat('tile', tint(k, 0xa8684a, 0.2), 0x603828), 0.6, m2); k.pop();
      for (const s of [-1, 1]) { k.strut([s * (w / 2 + 1.7), T + 2.6, d / 2 + 1.2], [0, T + 2.8 + rh, d / 2 + 1.2], 0.36, m, 4); k.cone(s * (w / 2 + 1.5), T + 2.8, d / 2 + 1, 0.4, 1.5, 5, m); } k.lathe(0, T + 2.8 + rh, d / 2 + 1, [[0.2, 0], [0.7, 0.7], [0.3, 1.2], [0, 1.9]], 7, k.mat('gold', 0xe8bc58));
      for (let i = -3; i <= 3; i++) { const q = 2.4 * (1 - Math.abs(i) / 4.2) + 0.3; k.blob(i * w * 0.115, T + 2.7 + q * 0.5, d / 2 + 0.95, 0.5, m, { ry: q * 0.6, n: 6, rows: 4, jag: 0.15 }); }
      k.light(0, T + 3, d / 2 + 5, stat, 1.6, 14);
    } else { k.box(-w / 2, T, d / 2 - 4, 2, 1.1, 8, m); for (let i = 0; i < 7; i++) k.at(r.range(-w / 2 - 5, w / 2 + 5), 0.2, d / 2 + r.range(4, 9), r() * 6, 1, () => { k.push(); k.translate(0, 0.7, 0); k.rotateZ(Math.PI / 2 + r.range(-0.1, 0.1)); k.cyl(0, 0, 0, 0.72, 0.7, r.range(1, 2.4), 8, m); k.pop(); }); }
    k.light(0, y + 3, d / 2 - 5, k.pal.window, 3, 13, 'candle'); for (const s of [-1, 1]) { brazier(k, s * (w / 2 + 1), 2.2, d / 2 + 2.6, 1.1, 2.6, 16); k.light(s * (w / 2 + 3), y + 2, -d * 0.1, WARM, 2.4, 17); } k.light(0, 1.5, d / 2 + 8, WARM, 2, 18);
  });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) cypress(k, s * (w / 2 + 11 + i * 3.4), -6 + i * 5, r.range(9, 13));
}

function ruins(k, o) {
  const { r } = o, c = tint(k, r.pick([0xa8a08e, 0x8d909c, 0xb39a76]), 0.2), m = k.mat('stone', c, shade(c, 0.6)), m2 = k.mat('marble', shade(c, 1.15)), ivy = k.mat('leaf', tint(k, 0x2f5c42, 0.15), 0x5a9a5c, 0.5, 0.15), hot = r.pick([k.pal.accent, k.pal.accent2, WARM]);
  for (let i = 0; i < 14; i++) k.box(r.range(-9, 9), 0, r.range(-5, 6), r.range(1.4, 2.6), r.range(0.1, 0.4), r.range(1.2, 2.2), m, m2);
  const n = r.int(2, 3); for (let i = 0; i < n; i++) { const w = 5, x = -w * n / 2 + w * (i + 0.5), h = r.range(6.5, 9.5); archBay(k, x, 0, -4, w, h, 2.8, 5.6, 1.3, m, { inner: m2 }); for (let j = 0; j < 4; j++) k.box(x - w / 2 + (j + 0.5) * w / 4, h, -4, w / 4 - r() * 0.2, r.range(0, 1.6), 1.2, m);
    k.box(x, h - 0.9, -3.3, w, 0.35, 0.3, m2); if (r.chance(0.8)) k.blob(x + r.range(-2, 2), h - 0.6, -3.4, 1.1, ivy, { ry: r.range(1.4, 2.6), n: 7, rows: 5 }); }
  for (let i = 0; i < 6; i++) { const x = -8 + i * 3.2 + r.range(-0.4, 0.4), full = r.chance(0.4), h = full ? 6.4 : r.range(1.2, 4.6), z = r.range(0.5, 3.4) * (i % 2 ? 1 : -0.4); if (Math.abs(x) < 2.2) continue; if (full) { column(k, x, 0, z, 0.55, h, m2, m); k.box(x, h, z, 1.9, 0.6, 1.6, m); if (r.chance(0.6)) k.blob(x, h * 0.7, z + 0.2, 0.75, ivy, { ry: 1.7, n: 6, rows: 4 }); } else { k.box(x, 0, z, 1.5, 0.34, 1.5, m); k.cyl(x, 0.34, z, 0.55, 0.5, h, 8, m2); } }
  k.push(); k.translate(r.sign() * 6, 0.55, 5.4); k.rotateY(r() * 3); k.rotateZ(1.57); for (let i = 0; i < 3; i++) k.cyl(0, i * 1.5 - 2, 0, 0.55, 0.53, 1.35, 8, m2); k.pop();
  // something still burns on the altar
  k.box(0, 0, 0.8, 3.4, 0.5, 2.6, m, m2); k.box(0, 0.5, 0.8, 2.2, 1.1, 1.5, m2); if (hot === WARM) fire(k, 0, 1.6, 0.8, 0.8, 3.4, 17); else { k.actor([{ bob: [0, 0.3, 0], speed: 0.9 }, { spin: [0, 1, 0], speed: 0.6 }], () => { k.sphere(0, 3.3, 0.8, 0.5, k.mat('crystal', hot, 0xffffff, 0.9), { ry: 0.8, n: 5, rows: 2 }); }); k.lamp(0, 3.2, 1.4, hot, 3.4, 17, 'breathe'); }
  for (let i = 0; i < 4; i++) shrub(k, r.range(-9, 9), 0.2, r.range(3, 6), r.range(0.4, 0.9)); k.light(0, 3, -7, k.pal.window, 2, 12);
}

function aqueduct(k, o) {
  const { r } = o, c = tint(k, r.pick([0xa89272, 0x90939f, 0xb58f6c]), 0.18), m = k.mat('stone', c, shade(c, 0.6)), m2 = k.mat('stone', shade(c, 1.22), shade(c, 0.8)), dark = k.mat('stone', shade(c, 0.6)), f = r.sign(), b = 8.4, H = 13, falls = k.mat('falls', 0xdff4ff, mixColor(k.pal.accent2, 0x4a7aa0, 0.6), 0.45);
  const n = 7; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * b * f, broke = i === n - 1; if (!broke || r.chance(0.5)) { archBay(k, x, -4, 0, b, H + 4, 5.6, 11.6 + 4, 4, m, { inner: dark, n: 8 }); k.box(x, H, 0, b, 0.6, 4.8, m2); }
    if (i < n - 1) for (let j = 0; j < 2; j++) { if (i === n - 2 && j) continue; const u = x + (j - 0.5) * b * 0.5 * f; archBay(k, u, H + 0.6, 0, b / 2, 7, 2.5, 5.2, 3, m, { inner: dark }); k.box(u, H + 7.6, 0, b / 2 + 0.02, 0.4, 3.6, m2); k.box(u, H + 8, 1.5, b / 2, 1, 0.4, m); k.box(u, H + 8, -1.5, b / 2, 1, 0.4, m); pane(k, u, H + 8.65, 1.75, b / 2, 0.16, lit(k, k.pal.accent2, 0.05)); } }
  // water still runs and spills from the broken end
  const e = (n / 2 - 1.5) * b * f; const W = 2.6; k.push(); k.translate(e + f * 0.3, 0, 0); let P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([f * (2.6 * Math.sqrt(t)), (H + 8.7) - (H + 9) * t * t * 1.0]); }
  for (let i = 0; i < 6; i++) { const [a, p] = P[i], [q, s] = P[i + 1], u = i * 3.6; for (const z of [-W / 2, W / 2]) k.poly([[a - 0.4 * f, p, z], [a + 0.7 * f, p, z], [q + 0.9 * f, s, z], [q - 0.5 * f, s, z]], falls, [[0, -u], [1.1, -u], [1.4, -u - 3.6], [0, -u - 3.6]]); k.poly([[a, p, -W / 2], [a, p, W / 2], [q, s, W / 2], [q, s, -W / 2]], falls, [[0, -u], [W, -u], [W, -u - 3.6], [0, -u - 3.6]]); }
  for (let i = 0; i < 4; i++) k.glow(f * (2 + i * 0.7), 0.8 + i * 0.4, 1.4, k.pal.accent2, 2.6, 'breathe', 0.24); k.light(f * 3, 4, 5, k.pal.accent2, 2.6, 16); for (let i = 0; i < 5; i++) rock(k, f * r.range(-1, 7), 0, r.range(1, 5), r.range(0.8, 1.8)); k.pop();
  for (const i of [0, 2, 4]) { const x = (i - 3) * b * f; k.light(x, 3, 3.6, WARM, 2.6, 17, 'candle'); lantern(k, x - b / 2, 6, 2.6, 0xffb860, 0.4, 2); } k.light(-f * 6, H + 3, 5, k.pal.window, 1.8, 20); k.light(-f * 20, H + 3, 5, k.pal.window, 1.6, 18);
  for (let i = 0; i < 6; i++) shrub(k, r.range(-26, 26), 0.2, r.range(3, 6), r.range(0.7, 1.7)); for (let i = 0; i < 3; i++) k.blob(r.range(-24, 10) * f, H + r.range(-1, 6), 2.2, 0.8, k.mat('leaf', tint(k, 0x2f5c42), 0x5a9a5c, 0.5, 0.15), { ry: 2.4, n: 6, rows: 5 });
}

function colosseum(k, o) {
  const { r } = o, c = tint(k, 0xb89a72, 0.15), m = k.mat('stone', c, shade(c, 0.6)), m2 = k.mat('stone', shade(c, 1.25), shade(c, 0.8)), dark = k.mat('stone', shade(c, 0.5)), A = 25, B = 17, n = 36, th = 5.6, cut = r.range(-0.4, 0.5), glow = [0, 1, 2].map((i) => lit(k, shade(mixColor(0xffa040, k.pal.window, 0.25), 0.5 + i * 0.22), 0.05 + i * 0.1));
  const pt = (a, q = 1) => [Math.cos(a) * A * q, Math.sin(a) * B * q];
  const tall = (a) => { const s = Math.cos(a - cut); return s > 0.62 ? 2 : s > 0.4 ? 3 : 4; }; // the famous missing half
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, mid = (a + b) / 2, [x0, z0] = pt(a), [x1, z1] = pt(b), w = Math.hypot(x1 - x0, z1 - z0), t = tall(mid), ry = Math.atan2(Math.cos(mid) / A, Math.sin(mid) / B), front = Math.sin(mid) > -0.35;
    k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, ry, 1, () => { for (let j = 0; j < t; j++) { const y = j * th, h = j === t - 1 && t < 4 ? th * r.range(0.75, 1.05) : th; if (j === 3) { k.box(0, y, 0, w + 0.1, h, 0.9, m); if (i % 2) pane(k, 0, y + 2, 0.5, 0.9, 1.2, glow[0]); } else if (front) { pane(k, 0, y, 0, w + 0.1, h, m); lancet(k, 0, y, 0.02, w * 0.66, th * 0.82, dark, null, true); lancet(k, w * 0.05, y, 0.1, w * 0.44, th * 0.7, r.chance(0.2) ? dark : glow[(i * 7 + j * 5) % 3], null, true); k.box(w / 2, y, 0.2, 0.55, h, 0.6, m2); } else pane(k, 0, y, 0, w + 0.1, h, m);
      if (h >= th) k.box(0, y + h - 0.45, 0.2, w + 0.3, 0.45, 1, m2); } if (t === 4) k.box(0, 4 * th, 0.1, w + 0.2, 0.5, 1.4, m2); });
    // inner bowl of broken seating
    for (let j = 0; j < 3; j++) { const [p, q] = pt(a, 0.86 - j * 0.14), [u, v] = pt(b, 0.86 - j * 0.14), [p2, q2] = pt(a, 0.73 - j * 0.14), [u2, v2] = pt(b, 0.73 - j * 0.14), y = 12.5 - j * 4 - r() * 0.8; k.poly([[p, y, q], [u, y, v], [u2, y - 0.4, v2], [p2, y - 0.4, q2]], m2); k.poly([[p2, y - 4.4, q2], [u2, y - 4.4, v2], [u2, y - 0.4, v2], [p2, y - 0.4, q2]], m); }
  }
  k.light(0, 10, 0, WARM, 4, 28); k.light(0, 7, B + 7, WARM, 2.6, 22); for (const s of [-1, 1]) { k.light(s * 15, 6, B + 3, WARM, 2.6, 19); k.light(s * 26, 8, 6, WARM, 2.2, 17); brazier(k, s * 4, 0, B + 3, 1.2, 0, 0, false); }
  for (let i = 0; i < 8; i++) rock(k, r.range(-26, 26), 0, B + r.range(2, 6), r.range(0.4, 1.1), 0xb09870); k.light(Math.cos(cut) * -18, 26, -4, k.pal.accent2, 1.8, 24);
}

function moai(k, o) {
  const { r } = o, n = o.role === 'near' ? 1 : r.int(4, 7), c = tint(k, r.pick([0x7d7a78, 0x8a8078, 0x6f7480]), 0.2), dark = k.mat('rock', shade(c, 0.38)), eye = r.chance(0.55) ? lit(k, k.pal.accent, 0.7) : null, gap = 4.9, big = o.role === 'near' ? 0.5 : 1.25; k.at(0, 0, 0, 0, big, () => {
  k.frustum(0, -1.5, -0.4, n * gap + 3, 6.5, n * gap + 1, 4.8, 2.9, k.mat('stone', shade(c, 0.75), shade(c, 0.45)));
  for (let i = 0; i < n; i++) k.at((i - (n - 1) / 2) * gap + r.range(-0.3, 0.3), 1.3, 0, r.range(-0.18, 0.18), r.range(0.82, 1.22), () => {
    const m = k.mat('rock', shade(c, r.range(0.85, 1.2))); if (r.chance(0.12) && i) { k.push(); k.translate(0, 0, 3.2); k.rotateX(1.45); } else k.push();
    k.frustum(0, 0, 0, 3.4, 2, 2.9, 1.9, 3.6, m); k.frustum(0, 3.4, 0.1, 2.4, 1.7, 2.1, 1.7, 0.7, m); for (const s of [-1, 1]) k.strut([s * 1.75, 3, 0.2], [s * 1.55, 0.4, 0.6], 0.42, m, 6);
    k.frustum(0, 4, 0.3, 2, 2.1, 2.5, 2, 3.2, m); k.frustum(0, 7.2, 0.2, 2.5, 2.3, 2.2, 1.8, 1.7, m); k.box(0, 7, 1.15, 2.5, 0.5, 0.65, m); // brow
    k.frustum(0, 5.1, 1.35, 0.95, 1, 0.6, 0.5, 2.2, m); for (const s of [-1, 1]) { k.box(s * 0.75, 6.35, 1.2, 0.72, 0.62, 0.12, eye || dark); if (eye) k.glow(s * 0.75, 6.6, 1.5, k.pal.accent, 0.9, 'breathe', 0.5); k.box(s * 1.32, 4.9, 0.1, 0.3, 2.7, 0.8, m); }
    k.box(0, 4.75, 1.3, 1.3, 0.2, 0.25, dark); k.box(0, 4.3, 1.3, 1.4, 0.4, 0.3, m); if (r.chance(0.3)) k.cyl(0, 8.9, 0.2, 1.35, 1.25, 1.5, 9, k.mat('rock', tint(k, 0x9a4a38))); k.pop(); });
  const q = Math.min(3, n); for (let i = 0; i < q; i++) { const x = (i - (q - 1) / 2) * gap * n / q; k.light(x, 1.6, 5, i % 2 ? k.pal.accent2 : WARM, 2.6, 13, 'candle'); k.cone(x, 0, 4.2, 0.3, 0.8, 5, lit(k, 0xffa040, 0.4)); k.glow(x, 0.6, 4.4, WARM, 1.6, 'candle', 0.7); } });
}

function stonehenge(k, o) { k.at(0, 0, 0, 0, 1.4, () => circle(k, o)); }
function circle(k, o) {
  const { r } = o, c = tint(k, 0x868a96, 0.25), R = 12.5, n = 15, rune = r.chance(0.65), g = r.pick([k.pal.accent, k.pal.accent2]);
  const slab = (x, z, ry, w, h, d) => k.at(x, -0.5, z, ry + r.range(-0.05, 0.05), 1, () => { const m = k.mat('rock', shade(c, r.range(0.8, 1.2))); k.push(); k.rotateZ(r.range(-0.03, 0.03)); k.frustum(0, 0, 0, w * 1.08, d * 1.1, w * 0.9, d * 0.8, h * 0.6, m); k.frustum(0, h * 0.6, 0, w * 0.9, d * 0.8, w * 0.8, d * 0.85, h * 0.4 + 0.5, m); k.pop();
    if (rune && r.chance(0.8)) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = h * (0.35 + i * 0.17); pane(k, r.range(-0.25, 0.25), y, s * d * 0.56, r.range(0.15, 0.7), r.range(0.15, 0.6), lit(k, g, 0.6)); } });
  const up = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.09, gone = r.chance(Math.sin(a) > 0.4 ? 0.45 : 0.12); up.push(!gone); if (gone) { if (r.chance(0.6)) k.at(Math.cos(a) * (R + 2), 0.1, Math.sin(a) * (R + 2), r() * 6, 1, () => k.box(0, 0, 0, 4.6, 1.1, 1.8, k.mat('rock', c))); } else slab(Math.cos(a) * R, Math.sin(a) * R, Math.PI / 2 - a, 2.2, 5.4, 1.2); }
  for (let i = 0; i < n; i++) if (up[i] && up[(i + 1) % n]) { const a = ((i + 0.5) / n) * TAU + 0.09; k.at(Math.cos(a) * R, 5.3, Math.sin(a) * R, Math.PI / 2 - a, 1, () => k.box(0, 0, 0, 4.5, 1.1, 1.35, k.mat('rock', shade(c, r.range(0.9, 1.15))))); }
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.72, q = 7; k.at(Math.cos(a) * q, 0, Math.sin(a) * q, Math.PI / 2 - a, 1, () => { const h = 7.6 - Math.abs(i - 2) * 0.7; slab(-1.7, 0, 0, 2.2, h, 1.4); slab(1.7, 0, 0, 2.2, h, 1.4); k.box(0, h, 0, 5.8, 1.3, 1.6, k.mat('rock', shade(c, 1.1))); }); }
  k.box(0, 0, 0, 3.8, 0.9, 1.5, k.mat('rock', shade(c, 1.2))); k.lamp(0, 2.6, 0.6, g, 4.5, 24, 'breathe'); k.glow(0, 1.4, 1, g, 5, 'breathe', 0.4); k.ray(0, 0.6, 0, [0, 1, 0], 60, 1.2, 4.5, g, { mode: 'breathe', strength: 0.36 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, q = r.range(2.5, 5); k.at(0, 0, 0, 0, 1, () => k.actor([{ orbit: [q, 0.8, q], speed: 0.25 + 0.2 * r(), phase: a }, { bob: [0, 0.8, 0], speed: 0.7, phase: a }], () => k.glow(0, 2 + r() * 4, 0, g, 0.5, 'breathe', 0.9))); }
  for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.7; k.cone(Math.cos(a) * 16, 0, Math.sin(a) * 15, 0.25, 0.7, 5, lit(k, 0xffa040, 0.4)); k.glow(Math.cos(a) * 16, 0.6, Math.sin(a) * 15, WARM, 1.6, 'candle', 0.7); } k.light(-9, 2, 15, WARM, 2, 13, 'candle'); k.light(9, 2, 15, WARM, 2, 13, 'candle');
}

function ziggurat(k, o) {
  const { r } = o, c = tint(k, r.pick([0xb07a50, 0xa88060, 0x9a6a58]), 0.14), m = k.mat('brick', c, shade(c, 0.6), 0.5, 0, 0.6), m2 = k.mat('stone', shade(c, 1.28), c), blue = k.mat('tile', tint(k, r.pick([0x2a62b0, 0x2a8a94, 0x6a3a9a]), 0.05), 0x18304a), gold = k.mat('gold', 0xe8b850), n = r.int(3, 5), W = r.range(38, 46), ivy = k.mat('leaf', tint(k, 0x2f6244, 0.1), 0x62a860, 0.5, 0.15), bloom = k.mat('leaf', shade(k.pal.accent, 0.55), k.pal.accent, 0.5, 0.2);
  let y = 0, w = W, d = W * 0.72; const hs = []; const z0 = d / 2;
  for (let i = 0; i < n; i++) { const h = 20 / n * (i ? 0.95 : 1.25), a = w * 0.93, b = d * 0.92; k.frustum(0, y, 0, w, d, a, b, h, m, m2); const c0 = Math.floor(w / 3.4); for (let j = 0; j <= c0; j++) k.frustum((j / c0 - 0.5) * w * 0.96, y, d / 2 - 0.1, 1.1, 0.8, 1, d - b + 0.5, h, m2); k.box(0, y + h - 0.9, b / 2 + 0.2, a + 0.3, 0.55, 0.5, i % 2 ? gold : blue); k.box(0, y + h, b / 2 - 0.2, a, 0.7, 0.4, m2);
    if (i < n - 1) for (let j = 0; j < 9; j++) { const x = (j / 8 - 0.5) * a * 0.96 + r.range(-0.8, 0.8); if (Math.abs(x) < 4.4) continue; k.blob(x, y + h + 0.2, b / 2 - 0.3, r.range(1, 1.7), ivy, { ry: r.range(0.8, 1.3), n: 7, rows: 4 }); k.blob(x + r.range(-1, 1), y + h - 0.7, b / 2 + 0.45, r.range(0.5, 0.9), r.chance(0.3) ? bloom : ivy, { ry: r.range(1, h * 0.32), n: 6, rows: 4 }); }
    hs.push([y + h, a, b]); y += h; w = a * 0.76; d = b * 0.76; }
  // grand stair up the middle with parapets
  const zt = hs[n - 2][2] / 2 * 0.8, N = 26, rise = hs[n - 2][0] / N, run = (z0 + 9 - zt) / N; stairs(k, 0, 0, zt, 5, N, rise, run, m2, m); for (const s of [-1, 1]) { k.strut([s * 3, 0.4, z0 + 9], [s * 3, hs[n - 2][0] + 0.6, zt], 0.6, m2, 4); for (const t of [0.05, 0.36, 0.68]) { k.box(s * 3.1, 0, z0 + 9 - t * (z0 + 9 - zt), 1.5, hs[n - 2][0] * t + 1.3, 1.5, m2); brazier(k, s * 3.1, hs[n - 2][0] * t + 1.3, z0 + 9 - t * (z0 + 9 - zt), 0.8, 2, 13, t > 0.6 || t < 0.1); } }
  // sanctuary
  k.box(0, y, 0, w * 0.62, 6, d * 0.7, blue); k.box(0, y + 6, 0, w * 0.68, 0.8, d * 0.78, gold); for (let i = 0; i < 9; i++) k.box((i / 8 - 0.5) * w * 0.64, y + 6.8, d * 0.35, 0.6, 1, 0.6, gold); lancet(k, 0, y, d * 0.35 + 0.05, 2.8, 4.8, lit(k, WARM, 0.35), gold, true); for (const s of [-1, 1]) { banner(k, s * w * 0.2, y + 5.4, d * 0.35 + 0.15, 1.2, 3.4, k.pal.accent, shade(k.pal.accent, 0.6)); }
  k.lamp(0, y + 3, d * 0.35 + 3, WARM, 3, 16, 'candle'); k.ray(0, y + 7, 0, [0, 1, 0], 46, 0.8, 3, k.pal.accent2, { strength: 0.22, mode: 'breathe' }); k.light(-W * 0.35, 5, z0 + 7, WARM, 2.4, 22); k.light(W * 0.35, 5, z0 + 7, WARM, 2.4, 22);
}

function maya(k, o) {
  const { r } = o, c = tint(k, r.pick([0x9c9682, 0x8f9088, 0xb09a7c]), 0.2), m = k.mat('stone', c, shade(c, 0.55)), m2 = k.mat('stone', shade(c, 1.22), shade(c, 0.8)), n = r.int(7, 9), W = r.range(28, 34), H = r.range(20, 25), ivy = k.mat('leaf', tint(k, 0x2c5e3c, 0.1), 0x62a45a, 0.5, 0.15), g = r.pick([k.pal.accent, k.pal.accent2, WARM]), red = k.mat('matte', tint(k, 0x9a3c30));
  const at = (t) => W * (1 - t * 0.66);
  for (let i = 0; i < n; i++) { const t = i / n, w = at(t), h = H / n; k.frustum(0, H * t, 0, w, w, w * 0.95, w * 0.95, h * 0.72, m); k.box(0, H * t + h * 0.72, 0, w * 0.985, h * 0.28, w * 0.985, m2); for (const s of [-1, 1]) { const u = w / 2 - 3.6; if (u > 1.4) k.box(s * (3.6 + u / 2), H * t + h * 0.18, w * 0.49, u * 0.8, h * 0.34, 0.3, i % 2 ? red : m2); } if (r.chance(0.7)) k.blob(r.sign() * r.range(4, w / 2), H * t + h, w / 2 - 0.4, r.range(0.6, 1.4), ivy, { ry: r.range(0.8, 2), n: 7, rows: 4 }); }
  const zt = at(1) / 2 - 0.6, zb = W / 2 + 5; stairs(k, 0, 0, zt, 4.6, 28, H / 28, (zb - zt) / 28, m2, m);
  for (const s of [-1, 1]) { k.strut([s * 2.9, 0.5, zb], [s * 2.9, H + 0.3, zt], 0.55, m2, 4); // feathered serpents at the foot
    k.at(s * 2.9, 0, zb + 1, 0, 1, () => { k.box(0, 0, 0, 1.8, 1, 3, m); k.box(0, 1.5, 0.3, 1.8, 0.8, 2.7, m2); k.box(0, 0.9, -0.4, 1.4, 0.7, 1.4, red); for (const e of [-1, 1]) { k.cone(e * 0.6, 1, 1.4, 0.13, 0.5, 4, m2); k.box(e * 0.92, 1.8, 0.4, 0.12, 0.35, 0.4, lit(k, g, 0.7)); } for (let i = 0; i < 5; i++) k.cone((i - 2) * 0.45, 2.1, -0.8, 0.3, 1.3, 4, red); });
    brazier(k, s * 6, 0, zb + 1, 1.3, 2.8, 19); for (let i = 1; i < 4; i++) { const t = i / 4; k.cone(s * 2.9, H * t + 0.9, zb + (zt - zb) * t, 0.3, 0.9, 5, lit(k, 0xffa040, 0.4)); k.glow(s * 2.9, H * t + 1.4, zb + (zt - zb) * t + 0.4, WARM, 1.6, 'candle', 0.7); } }
  const w = at(1); k.box(0, H, 0, w * 0.86, 4.4, w * 0.66, m2); k.box(0, H + 4.4, 0, w * 0.94, 0.7, w * 0.74, m); k.frustum(0, H + 5.1, 0, w * 0.82, w * 0.6, w * 0.6, w * 0.3, 2, red); for (const x of [-w * 0.26, 0, w * 0.26]) pane(k, x, H + 0.2, w * 0.33 + 0.05, 1.3, 3, lit(k, g, 0.45));
  k.box(0, H + 7.1, 0, w * 0.6, 4, 0.9, m2); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) pane(k, (i - 1.5) * w * 0.14, H + 7.6 + j * 1.6, 0.5, 0.6, 1, lit(k, g, 0.1)); for (let i = 0; i < 5; i++) k.box((i - 2) * w * 0.13, H + 11.1, 0, 0.6, 0.9, 0.7, m);
  k.lamp(0, H + 2.4, w * 0.33 + 2, g, 3.2, 15, 'breathe'); k.light(0, H * 0.5, zb - 2, WARM, 2.2, 18); k.light(-W * 0.4, 4, W / 2 + 5, WARM, 2, 17); k.light(W * 0.4, 4, W / 2 + 5, WARM, 2, 17); if (r.chance(0.4)) k.ray(0, H + 11, 0, [0, 1, 0], 55, 0.6, 3, g, { mode: 'breathe', strength: 0.3 });
  for (let i = 0; i < 7; i++) shrub(k, r.sign() * r.range(8, W / 2 + 3), 0.4, W / 2 + r.range(0, 3), r.range(0.8, 2), 0x2c5e3c);
}

// Rose-coloured facade cut into a cliff, candles on the sand.
function petra(k, o) {
  const { r } = o, c = tint(k, r.pick([0xc07050, 0xb8684e, 0xc48860]), 0.1), m = k.mat('rock', c), m2 = k.mat('marble', shade(c, 1.18)), dk = k.mat('rock', shade(c, 0.42)), cliff = k.mat('rock', shade(c, 0.72)), H = 30;
  // cliff mass with folds around a niche
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2), x = s * (15.5 + q * 4.2); k.blob(x, H * 0.36, -5 - q, 7.4, cliff, { ry: H * r.range(0.72, 0.92) - q * 3.4, jag: 0.24, n: 9, rows: 8 }); } k.box(0, 0, -6, 34, H + 5, 7, cliff); for (let i = 0; i < 5; i++) k.blob((i - 2) * 7, H + 4, -6, 6, cliff, { ry: 5, jag: 0.3 }); 
  const Z = -2.4; k.box(0, 0, Z - 0.6, 24, 0.8, 5, m, m2); stairs(k, 0, 0, Z + 1.9, 9, 3, 0.27, 0.6, m2, m); pane(k, 0, 0, Z, 23, 28, m);
  for (const x of [-9.6, -6, -2.3, 2.3, 6, 9.6]) { column(k, x, 0.8, Z + 1, 0.72, 11, m2, m2, 9); k.box(x, 14.4, Z + 0.7, 1.9, 0.4, 1.6, m2); } k.box(0, 11.8, Z + 0.8, 22, 1.4, 2.2, m2); k.box(0, 13.2, Z + 0.6, 22.6, 0.5, 2.8, m);
  k.poly([[-6.8, 13.7, Z + 2], [6.8, 13.7, Z + 2], [0, 16.6, Z + 2]], m2); k.poly([[-6.8, 13.7, Z + 0.2], [6.8, 13.7, Z + 0.2], [0, 16.6, Z + 0.2]], m); 
  pane(k, 0, 0.9, Z + 0.1, 3.4, 8.4, dk); pane(k, 0, 0.9, Z + 0.16, 2.6, 7.6, lit(k, 0xffa040, 0.15)); for (const x of [-7.8, 7.8]) { pane(k, x, 1.2, Z + 0.1, 1.7, 4.4, dk); pane(k, x, 1.2, Z + 0.15, 1.2, 3.8, lit(k, 0xff8a38, 0.05)); pane(k, x, 7, Z + 0.1, 1.9, 2.6, dk); }
  // upper storey: round tholos between half pediments
  k.cyl(0, 15.6, Z + 0.6, 2.7, 2.7, 7.4, 12, m); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; column(k, Math.cos(a) * 3, 15.8, Z + 0.6 + Math.sin(a) * 3, 0.36, 6.8, m2, m2, 7); } k.cyl(0, 22.6, Z + 0.6, 3.7, 3.7, 0.8, 14, m2); k.cone(0, 23.4, Z + 0.6, 3.8, 3, 14, m); k.lathe(0, 26.2, Z + 0.6, [[0.4, 0], [1, 0.7], [0.8, 1.6], [0.3, 2], [0.5, 2.5], [0, 3]], 9, m2); pane(k, 0, 17, Z + 3.45, 1.3, 3.4, lit(k, 0xffa040, 0.1));
  for (const s of [-1, 1]) { for (const x of [6, 10]) column(k, s * x, 15, Z + 0.8, 0.55, 6.6, m2, m2, 7); k.box(s * 8, 21.6, Z + 0.7, 6, 1.1, 1.8, m2); k.poly([[s * 5, 22.7, Z + 1.6], [s * 11, 22.7, Z + 1.6], [s * 5, 25.6, Z + 1.6]], m2); pane(k, s * 8, 15.6, Z + 0.1, 1.7, 4, dk); }
  for (let i = 0; i < 46; i++) { const a = r(), x = (r() - 0.5) * (10 + a * 20), z = 5 + a * 11; k.box(x, 0, z, 0.36, 0.42, 0.36, lit(k, 0xffb858, 0.5)); if (i % 2) k.glow(x, 0.4, z, 0xffa040, 1.1, 'candle', 0.7); }
  k.light(0, 4, 6, 0xffa050, 4, 22, 'candle'); k.light(-10, 5, 7, 0xff9040, 3, 19, 'candle'); k.light(10, 5, 7, 0xff9040, 3, 19, 'candle'); k.light(0, 18, 6, 0xffa050, 3, 18); k.light(0, 3, Z + 2, 0xffa040, 2.4, 9, 'candle'); k.light(-9, 20, 6, 0xff9a4a, 1.8, 15); k.light(9, 20, 6, 0xff9a4a, 1.8, 15);
}

// Lotus-bud towers above long galleries.
function angkor(k, o) {
  const { r } = o, c = tint(k, r.pick([0x8f8a7c, 0xa08a70, 0x80848c]), 0.18), m = k.mat('stone', c, shade(c, 0.55)), m2 = k.mat('stone', shade(c, 1.22), shade(c, 0.8)), dk = k.mat('stone', shade(c, 0.45)), glow = lit(k, mixColor(k.pal.window, WARM, 0.5), 0.12);
  const bud = (x, y, z, w, h) => { const p = []; const n = 8; for (let i = 0; i < n; i++) { const t = i / n, q = Math.pow(Math.cos(t * 1.45), 0.62) * w; p.push([q, h * t], [q * 1.1, h * (t + 0.035)], [q * 1.1, h * (t + 0.06)], [q * 0.93, h * (t + 0.075)]); } p.push([w * 0.1, h * 0.99], [0, h * 1.1]); k.lathe(x, y, z, p, 12, m); };
  const gallery = (x, y, z, w, h) => { k.box(x, y, z, w, 1.2, 5, m, m2); k.box(x, y + 1.2, z - 0.8, w, h, 2.6, dk); const n = Math.round(w / 1.7); for (let i = 0; i <= n; i++) k.box(x - w / 2 + (w * i) / n, y + 1.2, z + 1.6, 0.45, h, 0.45, m2); for (let i = 0; i < n; i++) if (i % 2 === 0) pane(k, x - w / 2 + (w * (i + 0.5)) / n, y + 1.4, z + 0.55, 0.9, h - 0.8, glow); k.gable(x, y + 1.2 + h, z + 0.2, w, 1.7, 4.6, k.mat('tile', shade(c, 0.85), shade(c, 0.5)), 0.4, m2); };
  k.box(0, -1, 0, 54, 2, 30, m, m2); gallery(0, 1, 11.5, 50, 3); k.frustum(0, 1, -2, 34, 19, 31, 17, 5.4, m, m2); gallery(0, 6.4, 4, 27, 2.8); k.frustum(0, 6, -3, 19, 13, 16.5, 11, 5.6, m, m2);
  bud(0, 11.6, -3, 3.9, 17); for (const [x, z] of [[-9.8, 1.6], [9.8, 1.6]]) bud(x, 8.6, z, 2.7, 12); for (const [x, z] of [[-14.6, -7], [14.6, -7]]) bud(x, 6.4, z, 2.6, 11.5); for (const s of [-1, 1]) { bud(s * 24, 4, 11.5, 2.3, 8.5); }
  k.box(0, 1, 12, 6.5, 6.4, 6.6, m); bud(0, 7, 12, 2.7, 9.5); for (const [y, z] of [[1, 15.4], [11.8, 1.6]]) lancet(k, 0, y + 0.4, z, 2.2, 4.2, lit(k, WARM, 0.3), m2); k.box(0, 11.6, 0, 5, 5, 3, m); stairs(k, 0, 6.4, 5.4, 3, 1, 0.1, 0.4, m2); stairs(k, 0, 0, 15.3, 5, 4, 0.3, 0.6, m2, m); k.box(0, -0.6, 22, 5, 0.9, 10, m2);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 18.4 + i * 3.6; k.box(s * 2.7, 0, z, 0.5, 1, 0.5, m); lantern(k, s * 2.7, 1.4, z, 0xffb050, 0.3, 1.5); }
  k.light(0, 4, 18, WARM, 3, 17, 'candle'); for (const s of [-1, 1]) { k.light(s * 16, 4, 16, WARM, 2.8, 19, 'candle'); k.light(s * 11, 13, 8, WARM, 2.6, 19); } k.light(0, 17, 6, WARM, 3.2, 20); k.light(0, 30, 3, k.pal.accent2, 1.8, 16);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s * (13 + i * 7), h = r.range(8, 12), bark = k.mat('wood', tint(k, 0x5a4838)), lf = k.mat('leaf', tint(k, 0x2f6244), 0x5aa060, 0.5, 0.3); k.tube([[x, 0, 17], [x + 0.6, h * 0.5, 17], [x + 0.3, h, 17]], 0.24, bark, 5, 0.15); for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU, X = Math.cos(a), Z = Math.sin(a); k.poly([[x + 0.3, h, 17], [x + X * 1.2 - Z * 0.4, h + 0.7, 17 + Z * 1.2 + X * 0.4], [x + X * 2.6, h - 0.6, 17 + Z * 2.6], [x + X * 1.2 + Z * 0.4, h + 0.4, 17 + Z * 1.2 - X * 0.4]], lf); } }
}

// Gilded bell stupa ringed by small ones.
function stupa(k, o) {
  const { r } = o, white = r.chance(0.3), body = white ? k.mat('marble', tint(k, 0xe0dccf, 0.08)) : k.mat('gold', r.pick([0xe6ac40, 0xd99a3a, 0xecb95a])), base = tint(k, r.pick([0xd8d0c0, 0xa8604a, 0xb8a07a]), 0.14), m = k.mat('stone', base, shade(base, 0.7)), gold = k.mat('gold', 0xf0bc50), H = r.range(25, 31), R = H * 0.36;
  const bell = (x, y, z, q) => { const h = H * q, w = R * q; k.lathe(x, y, z, [[1.2, 0], [1.2, 0.05], [1.06, 0.06], [1.06, 0.12], [0.94, 0.13], [0.94, 0.18], [0.98, 0.2], [0.86, 0.26], [0.72, 0.38], [0.56, 0.48], [0.34, 0.55], [0.36, 0.575], [0.27, 0.59], [0.29, 0.62], [0.2, 0.64], [0.21, 0.67], [0.13, 0.7], [0.15, 0.75], [0.06, 0.84], [0, 1]].map(([a, b]) => [a * w, b * h]), q > 0.5 ? 20 : 10, q > 0.5 ? body : gold); };
  k.box(0, 0, 0, R * 4.4, 1.4, R * 3.7, m); k.box(0, 1.4, 0, R * 3.6, 1.6, R * 3, m); k.box(0, 3, 0, R * 2.8, 1.5, R * 2.5, m); stairs(k, 0, 0, R * 1.24, 4, 9, 0.5, (R * 1.85 + 2 - R * 1.24) / 9, m, m);
  bell(0, 4.5, 0, 1); k.glow(0, 4.5 + H, 0.4, k.pal.accent2, 2.6, 'breathe', 0.8); 
  for (const s of [-1, 1]) { for (const [x, y, z, q] of [[1.95, 1.4, 1.55, 0.3], [1.52, 3, 1.18, 0.24], [2, 1.4, -1.2, 0.3], [1.1, 1.4, 1.62, 0.2]]) bell(s * x * R, y, z * R, q); k.at(s * 3.4, 0, R * 1.85 + 2.6, 0, 1, () => { k.box(0, 0, 0, 2, 1.2, 2.6, m); k.blob(0, 2.2, 0, 0.95, gold, { ry: 1.3, jag: 0.08, n: 7, rows: 5 }); k.blob(0, 3.8, 0.3, 0.75, gold, { jag: 0.12, n: 7, rows: 5 }); for (const e of [-1, 1]) k.cone(e * 0.4, 4.3, 0.2, 0.2, 0.6, 4, gold); }); }
  lancet(k, 0, 4.5, R * 1.22, 1.9, 4, lit(k, WARM, 0.35), gold); for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * R * 4.3; if (Math.abs(x) < 2.4) continue; k.box(x, 1.4, R * 1.8, 0.2, 0.35, 0.2, lit(k, 0xffb858, 0.6)); if (i % 2) k.glow(x, 1.7, R * 1.8, WARM, 0.9, 'candle', 0.7); }
  k.light(0, 5, R * 1.9, WARM, 3.6, 20, 'candle'); for (const s of [-1, 1]) { k.light(s * R * 1.5, 7, R * 1.7, WARM, 3.4, 22); k.light(s * R * 0.9, 18, R * 1.5, 0xffc070, 2.4, 20); }
  // prayer flags from spire to ground
  const F = [0x3f7fe0, 0xf2f2f2, 0xe0463c, 0x3fae6a, 0xf0c03c]; if (r.chance(0.65)) for (const s of [-1, 1]) k.cable([0, 4.5 + H * 0.74, 0.5], [s * R * 2.1, 3, R * 1.4], 2.2, 0.03, m, 22, (p, i) => { if (i > 1 && i < 21) k.poly([[p[0] - 0.4, p[1], p[2]], [p[0] + 0.4, p[1], p[2]], [p[0] + 0.4, p[1] - 0.85, p[2]], [p[0] - 0.4, p[1] - 0.85, p[2]]], k.mat('cloth', F[i % 5], F[i % 5], 0.25, 0.4)); });
}

// Blue glazed city gate with golden beasts.
function gate(k, o) {
  const { r } = o, blue = tint(k, r.pick([0x2456a8, 0x1f7a8c, 0x5a2f94]), 0.05), m = k.mat('brick', blue, shade(blue, 0.55), 0.5, 0, 0.7), m2 = k.mat('tile', shade(blue, 1.5), blue), gold = k.mat('gold', 0xe8b850), sand = k.mat('stone', tint(k, 0xb8946a), 0x7a6048), h = r.range(13, 16);
  archBay(k, 0, 0, 0, 10, h - 2, 5.4, 8.6, 6, m, { inner: m2, n: 10 }); k.push(); k.translate(0, 0, 3.05); k.arch(0, 0, 0, 5.4, 8.6, 0.3, 0.6, gold, 10); k.pop();
  const mane = k.mat('gold', 0xc87a30), cren = (x, y, z, w) => { const n = Math.round(w / 1.3); for (let i = 0; i < n; i++) { const u = x - w / 2 + (i + 0.5) * w / n; k.box(u, y, z, 0.95, 0.5, 0.9, m2); k.box(u, y + 0.5, z, 0.55, 0.5, 0.9, m2); k.box(u, y + 1, z, 0.25, 0.4, 0.9, gold); } }; cren(0, h - 2, 2.6, 10);
  const beast = (x, y, z, s, d) => k.at(x, y, z, 0, s, () => { k.box(0, 0.75, 0, 1.6, 0.62, 0.3, gold); disc(k, d * 0.95, 1.4, 0.2, 0.62, mane, 8); disc(k, d * 1.08, 1.42, 0.25, 0.34, gold, 7); k.box(d * 1.36, 1.2, 0.04, 0.3, 0.26, 0.3, gold); for (const q of [-0.68, -0.32, 0.36, 0.7]) k.box(q, 0, 0, 0.18, 0.8, 0.24, gold); k.strut([-d * 0.8, 1.2, 0], [-d * 1.2, 1.9, 0], 0.08, gold, 4); });
  for (const s of [-1, 1]) { k.box(s * 8, 0, 0.6, 6.6, h, 9, m); k.box(s * 8, h, 0.6, 7.2, 0.7, 9.6, gold); cren(s * 8, h + 0.7, 5, 7); k.box(s * 8, 0, 0.6, 7, 1.2, 9.4, sand); for (let j = 0; j < 4; j++) { k.box(s * 8, 1.6 + j * 2.9, 5.15, 6.4, 0.25, 0.2, m2); if (j < 4) for (const q of [-1, 1]) beast(s * 8 + q * 1.55, 2.2 + j * 2.9, 5.2, 0.95, -s); }
    k.box(s * 17, 0, 0, 12, h * 0.6, 4, sand); cren(s * 17, h * 0.6, 1.6, 12); for (let i = 0; i < 3; i++) beast(s * (13.6 + i * 3.4), 2.4, 2.15, 1.25, -s); brazier(k, s * 4, 0, 8, 1.2, 2.8, 17); k.light(s * 9, 6, 9, WARM, 2.6, 16); k.light(s * 17, 4, 6, WARM, 1.8, 13); banner(k, s * 8, h - 0.6, 5.35, 1.6, 4.4, k.pal.accent, shade(k.pal.accent, 0.65)); }
  k.lamp(0, 4.5, 0, WARM, 3, 13, 'candle'); k.light(0, h - 2, 7, k.pal.window, 1.6, 14);
}

export default [
  { id: 'pyramid', name: 'Pyramid', size: [54, 36, 50], roles: ['hero'], not: ['street', 'rooftops'], tags: { desert: 1.1, ancient: 1.1, sacred: 0.5, gold: 0.5, epic: 0.6, alien: 0.2 }, build: pyramid },
  { id: 'sphinx', name: 'Sphinx', size: [46, 23, 42], roles: ['hero'], not: ['street', 'rooftops'], tags: { desert: 1, ancient: 1.1, animal: 0.3, magic: 0.4, epic: 0.4, gold: 0.4 }, build: sphinx },
  { id: 'greektemple', name: 'Marble Temple', size: [38, 21, 38], roles: ['hero'], tags: { ancient: 1.1, sacred: 0.7, ruins: 0.5, epic: 0.6, light: 0.4, hope: 0.3 }, build: greekTemple },
  { id: 'ruins', name: 'Ruins', size: [20, 11, 14], roles: ['mid', 'hero'], tags: { ruins: 1.2, ancient: 0.8, melancholy: 0.6, jungle: 0.5, fantasy: 0.5, lonely: 0.5, magic: 0.4 }, build: ruins },
  { id: 'aqueduct', name: 'Aqueduct', size: [56, 24, 10], roles: ['hero'], tags: { ancient: 1, ruins: 0.8, water: 0.7, rural: 0.4, epic: 0.4, mountain: 0.3 }, build: aqueduct },
  { id: 'colosseum', name: 'Arena', size: [54, 23, 38], roles: ['hero'], tags: { ancient: 1.1, ruins: 0.7, epic: 0.8, war: 0.5, sport: 0.4, danger: 0.3 }, build: colosseum },
  { id: 'moai', name: 'Stone Watchers', size: [38, 15, 10], roles: ['hero', 'mid'], tags: { ancient: 0.9, lonely: 0.7, ocean: 0.4, tropical: 0.4, ruins: 0.4, melancholy: 0.4 }, build: moai },
  { id: 'stonehenge', name: 'Stone Circle', size: [40, 13, 40], roles: ['hero'], not: ['street', 'rooftops'], tags: { ancient: 1, magic: 0.9, sacred: 0.6, spooky: 0.5, rural: 0.4, fantasy: 0.6 }, build: stonehenge },
  { id: 'ziggurat', name: 'Hanging Gardens', size: [48, 32, 40], roles: ['hero'], tags: { ancient: 1.1, desert: 0.8, sacred: 0.6, flower: 0.3, epic: 0.5, gold: 0.3 }, build: ziggurat },
  { id: 'maya', name: 'Serpent Pyramid', size: [36, 37, 38], roles: ['hero'], tags: { jungle: 1.1, ancient: 1.1, sacred: 0.5, ruins: 0.6, tropical: 0.5, danger: 0.3 }, build: maya },
  { id: 'petra', name: 'Rose Treasury', size: [46, 36, 24], roles: ['hero'], not: ['street', 'rooftops', 'skyisles'], tags: { desert: 1.1, ancient: 1, romance: 0.4, sacred: 0.4, travel: 0.5, epic: 0.4 }, build: petra },
  { id: 'angkor', name: 'Lotus Towers', size: [56, 31, 34], roles: ['hero'], tags: { jungle: 0.9, sacred: 1, ancient: 1, tropical: 0.7, eastern: 0.5, water: 0.3 }, build: angkor },
  { id: 'stupa', name: 'Golden Stupa', size: [46, 36, 40], roles: ['hero'], tags: { sacred: 1.1, eastern: 0.8, gold: 0.9, light: 0.6, mountain: 0.4, hope: 0.4 }, build: stupa },
  { id: 'gate', name: 'Lion Gate', size: [46, 18, 12], roles: ['hero'], tags: { ancient: 0.9, desert: 0.7, epic: 0.5, medieval: 0.3, gold: 0.5, war: 0.3 }, build: gate },
];
