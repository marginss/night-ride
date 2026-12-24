import { mixColor, shade } from '../kit.js';
import { TAU, tint, rich, close, foreground, never, only, drop, unspin, surface, leafTones, puff, sprays, leafTri, ribbon, blade, rock, flames, fireflies, lantern, norm, NOPLANT } from './nature-parts.js';
import { glowcaps } from './nature-trees.js';

const petal = (k, c, e = 0.45, sway = 1) => k.mat('cloth', c, c, e, sway);
// Flat or cupped bloom facing up and a little towards the viewer.
function bloom(k, x, y, z, s, m, core, n = 5, cup = 0.25, tilt = 0.6, sway = 1) {
  const N = [0, 0.75, 0.65], c = k.vert(x, y, z, ...N, 0, 0, core || m, sway), ids = [], q = k.r() * TAU;
  for (let i = 0; i < n; i++) { const a = q + (i / n) * TAU, u = Math.cos(a) * s, v = Math.sin(a) * s; ids.push(k.vert(x + u, y - v * tilt + s * cup, z + v * (1 - tilt * 0.4), u * 0.4, 0.7, 0.6, u, v, m, sway)); }
  for (let i = 0; i < n; i++) k.face(c, ids[i], ids[(i + 1) % n]);
}
// Separate petals around a centre, for flowers seen up close.
function daisy(k, x, y, z, s, m, core, n = 7, sway = 1) {
  const q = k.r() * TAU, tilt = 0.75;
  for (let i = 0; i < n; i++) { const a = q + (i / n) * TAU, p = (t, l) => { const u = Math.cos(a + t) * l * s, v = Math.sin(a + t) * l * s; return [x + u, y + v * tilt + 0.02, z - v * (1 - tilt) + l * 0.05]; }, id = [p(0, 0.12), p(-0.42, 0.72), p(0, 1), p(0.42, 0.72)].map((v) => k.vert(...v, 0, 0.5, 0.8, 0, 0, m, sway)); k.face(id[0], id[1], id[2]); k.face(id[0], id[2], id[3]); }
  bloom(k, x, y + 0.02, z + s * 0.12, s * 0.26, core, core, 6, 0, tilt, sway);
}
const greens = (k, c = 0x4f7a48, sway = 1) => leafTones(k, c, sway, 0.2);

function grass(k, o) {
  const { r } = o, c = r.pick([0x5a7f4a, 0x7f8a4c, 0x4a7a58, 0x8a8250]), [lo, mid, hi] = greens(k, c), near = o.role === 'near', fine = close(o);
  if (near) { foreground(k, o); for (let i = 0; i < 230; i++) { const x = r.range(-2, 2) * r.range(0.4, 1), h = r.range(0.9, 2.3) * (1 - Math.abs(x) * 0.18), a = r.range(-0.7, 0.7), z = r.range(-0.7, 0.7); ribbon(k, [[x, -0.4, z], [x + a * 0.25, h * 0.6, z], [x + a, h, z]], 0.055, 0.004, r.pick([lo, mid, mid, hi]), { sway: 0.6 }); if (i % 9 === 0) { const e = [x + a * 1.05, h * 1.12, z]; for (let j = 0; j < 7; j++) leafTri(k, [e[0] - a * j * 0.05, e[1] - j * 0.07, z], [e[0] - a * j * 0.05, e[1] - j * 0.07 - 0.05, z], [e[0] - a * j * 0.05 + (j % 2 ? 0.07 : -0.07), e[1] - j * 0.07 + 0.06, z + 0.02], [0, 0.6, 0.8], hi, 0.6, 0.6); } } return; }
  const n = fine ? 170 : 78, W = 4.6; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * W, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7; blade(k, x, z, r.range(0.7, 1.9) * (1.1 - d / W * 0.5), fine ? 0.09 : 0.26, r.range(0.1, 0.6), r.pick([lo, mid, mid, hi]), drop(k, o, x, z) - 0.1); }
}

function reeds(k, o) {
  const { r } = o, near = o.role === 'near', fine = near || close(o); if (o.role === 'near') foreground(k, o, 0.3); else surface(k, o);
  const [lo, mid, hi] = greens(k, r.pick([0x6a7f4a, 0x8a8250, 0x4f7a5a])), brown = k.mat('matte', tint(k, 0x7a4a30, 0.1), undefined, 0.5, 0.8), n = near ? 70 : fine ? 60 : 38, W = near ? 1.9 : 2.6;
  for (let i = 0; i < n; i++) { const x = r.range(-W, W), z = r.range(-1, 1) * (near ? 0.5 : 1), h = r.range(1.4, 3) * (near ? 1.05 : 1), l = r.range(-0.5, 0.5); if (fine) ribbon(k, [[x, -0.6, z], [x + l * 0.3, h * 0.6, z], [x + l * 1.3, h, z]], 0.07, 0.004, r.pick([lo, mid, mid, hi]), { sway: 0.7 }); else blade(k, x, z, h, 0.16, Math.abs(l) * 1.2, r.pick([lo, mid, hi]), -0.3); }
  const q = near ? 9 : fine ? 9 : 6; for (let i = 0; i < q; i++) { const x = r.range(-W, W) * 0.9, z = r.range(-0.8, 0.8), h = r.range(2, 3.3), l = r.range(-0.3, 0.3); ribbon(k, [[x, -0.5, z], [x + l, h, z]], 0.06, 0.03, mid, { sway: 0.8 }); if (fine) { k.cyl(x + l, h - 0.35, z, 0.085, 0.085, 0.55, 6, brown); k.strut([x + l, h + 0.2, z], [x + l, h + 0.5, z], 0.02, brown, 3); } else ribbon(k, [[x + l * 0.9, h - 0.4, z + 0.03], [x + l, h + 0.15, z + 0.03]], 0.2, 0.2, brown, { sway: 0.8, sway0: 0.75 }); }
  if (near) fireflies(k, 0, 1, 0, 3.4, 2.4, 0.8, 4, 0xd8ff8a, 0.14); else if (r.chance(0.3)) k.glow(r.range(-2, 2), r.range(1, 2.4), 1, 0xd8ff8a, 0.3, 'breathe', 0.8);
}

function fern(k, o) {
  const { r } = o, near = o.role === 'near', fine = near || close(o), [lo, mid, hi] = greens(k, r.pick([0x3f8050, 0x568a44, 0x2f7a5a]), 0.8), one = (S, n, m) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.5, L = S * r.range(0.8, 1.15), c = Math.cos(a), s = Math.sin(a), at = (t) => [c * L * t, L * (1.5 * t - 1.25 * t * t), s * L * t]; for (let j = 0; j < m; j++) { const t = (j + 0.4) / (m + 0.3), A = at(t), B = at(t + 1.1 / m), w = L * 0.3 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) + 0.02; for (const q of [1, -1]) leafTri(k, A, B, [(A[0] + B[0]) / 2 + c * w * 0.5 - s * w * q, B[1] - w * 0.25, (A[2] + B[2]) / 2 + s * w * 0.5 + c * w * q], [c * 0.3 - s * q * 0.3, 0.9, 0.3 + s * 0.3], t > 0.6 ? hi : q > 0 ? mid : lo, t * 0.6, t * 0.6 + 0.1); } }
  };
  if (near) { foreground(k, o); for (let i = 0; i < 3; i++) k.at(r.range(-1.4, 1.4), 0, r.range(-0.6, 0.6), r() * 6, 1, () => one(r.range(1.3, 2.1), 9, 10)); if (r.chance(0.6)) k.at(0, 0.6, 0, 0, 1, () => glowcaps(k, r, 4, 1.4, 0.3, 0.6)); return; }
  if (fine) { one(1.6, 10, 9); k.at(1.4, 0, 0.8, 2, 0.7, () => one(1.5, 8, 8)); return; }
  one(r.range(1.2, 2), 8, 5);
}

const BLOOMS = [0xff8fb6, 0xffd36a, 0xf5f0ff, 0xb48cff, 0xff6f5a, 0x7fb4ff];
function flowerfield(k, o, { colors, core = 0xffe08a, h = [0.6, 1.3], size = 0.24, glow = 0, cup = 0.2, n = 5, daisies = true, e = 0.45, spread = [5.2, 3.4] }) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || close(o), [lo, md, hi] = greens(k, r.pick([0x4f7a48, 0x5f8048]));
  const C = colors.map((c) => petal(k, c, e)), K = k.mat(glow ? 'glow' : 'cloth', core, core, glow ? 0.5 : 0.6, 1); if (near) foreground(k, o);
  const cnt = near ? 34 : fine ? 30 : mid ? 330 : 21, W = near ? 2 : mid ? 15 : spread[0], D = near ? 0.7 : mid ? 7 : spread[1];
  const soft = (w) => (r() + r() + r() - 1.5) * 0.9 * w; // thins out towards the edges
  for (let i = 0; i < cnt; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = mid ? soft(W) : Math.cos(a) * d * W, z = mid ? soft(D) : Math.sin(a) * d * D, y0 = near ? -0.3 : drop(k, o, x, z) - 0.05, H = r.range(...h) * (near ? 1.5 : 1.15), l = r.range(-0.2, 0.2), s = size * (near ? 0.9 : fine ? 0.95   : 1.6) * r.range(0.75, 1.25), m = r.pick(C);
    leafTri(k, [x - 0.03, y0, z], [x + 0.03, y0, z], [x + l, y0 + H, z], [0, 0.6, 0.8], md, 0, 1); if (fine && daisies) daisy(k, x + l, y0 + H, z, s, m, K, 7); else bloom(k, x + l, y0 + H, z, s, m, fine || r.chance(0.6) ? K : m, fine ? 7 : n, cup); if (glow && i % (mid ? 9 : 6) === 0) k.glow(x + l, y0 + H, z + 0.1, r.pick(colors), near ? 0.35 : 0.75, 'breathe', 0.6); }
  const g = near ? 90 : fine ? 60 : mid ? 200 : 20; for (let i = 0; i < g; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = mid ? soft(W * 1.2) : Math.cos(a) * d * W, z = mid ? soft(D * 1.2) : Math.sin(a) * d * D; blade(k, x, z, r.range(0.4, 1) * (mid ? 1.3 : 1) * (near ? 1.5 : 1), fine ? 0.06 : 0.2, r.range(0.1, 0.4), r.pick([lo, md, hi]), near ? -0.3 : drop(k, o, x, z)); }
  if (mid) { k.light(-4, 2.2, 3, k.pal.window, 1.3, 12, 'candle'); k.light(5, 2.5, 2, glow ? colors[0] : k.pal.accent, 1.1, 12, 'breathe'); fireflies(k, 0, 0.7, 1, 18, 3, 6, 12); lantern(k, -4, 2.6, 3, k.pal.window, 0.7, 0.25); k.strut([-4.6, drop(k, o, -4.6, 3), 3], [-4.6, 2.7, 3], 0.06, k.mat('wood', 0x3a2e2c)); k.strut([-4.7, 2.62, 3], [-3.95, 2.62, 3], 0.05, k.mat('wood', 0x3a2e2c)); }
}
const flowers = (k, o) => { const a = o.r.pick(BLOOMS), b = o.r.pick(BLOOMS); flowerfield(k, o, { colors: [a, a, b, mixColor(a, k.pal.accent, 0.4)] }); };
const poppies = (k, o) => flowerfield(k, o, { colors: [0xe23a2e, 0xf0503a, 0xc62a34], core: 0x2a1a24, size: 0.27, cup: 0.45, daisies: false, h: [0.7, 1.4], n: 5, e: 0.3 });
const starflowers = (k, o) => { const a = o.r.pick([k.pal.accent, k.pal.accent2]); flowerfield(k, o, { colors: [a, mixColor(a, 0xffffff, 0.4)], core: mixColor(a, 0xffffff, 0.6), glow: 1, size: 0.25, h: [0.5, 1.6], e: 0.9, spread: [3.4, 2.4] }); };

function sunflowers(k, o) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || close(o), [lo, md, hi] = greens(k, 0x4f7a3c, 0.7), P = petal(k, 0xffbe2e, 0.55, 0.7), Q = petal(k, 0xf09a1e, 0.5, 0.7), core = k.mat('matte', 0x3a2418, undefined, 0.5, 0.7); unspin(k); if (near) foreground(k, o, 0.2);
  const one = (x, z, y0, H, s, detail) => {
    const l = r.range(-0.15, 0.15), X = x + l, Y = y0 + H, n = detail ? 13 : 8, t = r.range(-0.25, 0.25); if (detail) ribbon(k, [[x, y0 - 0.3, z], [x + l * 0.4, y0 + H * 0.5, z], [X, Y, z - 0.05]], 0.09, 0.05, md, { sway: 0.7 }); else leafTri(k, [x - 0.08, y0, z], [x + 0.08, y0, z], [X, Y, z - 0.05], [0, 0.6, 0.8], md, 0, 1);
    for (let i = 0; i < (detail ? 5 : 1); i++) { const g = i % 2 ? 1 : -1, y = y0 + H * r.range(0.25, 0.8), q = s * r.range(0.9, 1.4); leafTri(k, [x + l * 0.4, y, z], [x + g * q * 0.6, y + q * 0.45, z + 0.12], [x + g * q * 1.25, y - q * 0.15, z + 0.2], [g * 0.3, 0.8, 0.5], r.pick([lo, md, hi]), 0.4, 0.7); }
    if (detail) for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = ((i + ring * 0.5) / n) * TAU, p = (b, d) => [X + Math.cos(a + b) * d * s, Y + Math.sin(a + b) * d * s * 0.92, z + 0.08 - ring * 0.04 + t * Math.cos(a) * d * 0.2]; const id = [p(-0.17, 0.4), p(0, 1.08 - ring * 0.05), p(0.17, 0.4)].map((v) => k.vert(...v, 0, 0.35, 1, 0, 0, ring ? Q : P, 1)); k.face(id[0], id[1], id[2]); }
    else { const ids = [], c = k.vert(X, Y, z + 0.08, 0, 0.35, 1, 0, 0, Q); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ids.push(k.vert(X + Math.cos(a) * s, Y + Math.sin(a) * s * 0.92, z + 0.04, 0, 0.35, 1, 0, 0, P)); } for (let i = 0; i < n; i++) k.face(c, ids[i], ids[(i + 1) % n]); }
    const id = [], m = detail ? 8 : 4; for (let i = 0; i < m; i++) { const a = (i / m) * TAU; id.push(k.vert(X + Math.cos(a) * s * 0.44, Y + Math.sin(a) * s * 0.42, z + 0.13, 0, 0.3, 1, 0, 0, core)); } for (let i = 2; i < m; i++) k.face(id[0], id[i - 1], id[i]);
  };
  if (near) { for (let i = 0; i < 5; i++) one(-1.6 + i * 0.8 + r.range(-0.2, 0.2), r.range(-0.4, 0.4), 0, r.range(1.5, 2.9), r.range(0.36, 0.5), true); return; }
  if (!mid) { const n = fine ? 9 : 11; for (let i = 0; i < n; i++) { const x = r.range(-3.4, 3.4), z = r.range(-1.5, 1.5); one(x, z, drop(k, o, x, z), r.range(1.7, 2.6), fine ? 0.42 : 0.52, fine); } return; }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 17; i++) { const x = (i - 8) * 1.15 + r.range(-0.3, 0.3) + (j % 2) * 0.5, z = 2 - j * 1.1 + r.range(-0.2, 0.2); one(x, z, drop(k, o, x, z), r.range(1.6, 2.9) * (Math.abs(i - 8) > 6 ? 0.8 : 1), 0.46, j < 1 && i % 2 === 0); }
  // scarecrow
  const w = k.mat('wood', 0x5a4434), x = r.range(-4, 4); k.at(x, drop(k, o, x, 0), 0.4, 0, 1.25, () => { k.strut([0, 0, 0], [0, 4.1, 0], 0.08, w); k.strut([-1.5, 3.1, 0], [1.5, 3.1, 0], 0.07, w); k.frustum(0, 2, 0, 1, 0.5, 1.1, 0.5, 1.3, k.mat('cloth', tint(k, 0x8a3f38), 0x5a3040, 0.1)); for (const s of [-1, 1]) k.box(s * 0.95, 2.95, 0, 0.9, 0.36, 0.4, k.mat('cloth', tint(k, 0x8a3f38), 0x5a3040, 0.1)); k.sphere(0, 3.75, 0, 0.38, k.mat('cloth', 0xc8a468, 0xc8a468, 0.2), { n: 8, rows: 6 }); k.cyl(0, 3.98, 0, 0.75, 0.7, 0.06, 9, w); k.cone(0, 4.02, 0, 0.42, 0.8, 7, w); for (const s of [-0.14, 0.14]) k.glow(s, 3.8, 0.36, 0xffb040, 0.16, 'candle'); k.lamp(1.5, 2.5, 0.2, k.pal.window, 1.2, 12, 'candle'); k.box(1.5, 2.3, 0.1, 0.25, 0.4, 0.25, k.mat('glow', k.pal.window, k.pal.window, 0.6)); k.strut([1.5, 3.1, 0.1], [1.5, 2.7, 0.1], 0.02, w, 3); });
  k.light(-6, 2.5, 3.5, k.pal.accent2, 1.1, 13); fireflies(k, 0, 1.6, 1, 18, 3, 5, 10);
}

function lavender(k, o) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || close(o), c = r.pick([0x9a78f0, 0xa884ea, 0x8a7cf5]), [lo, md] = greens(k, 0x6a8468, 0.8), P = petal(k, c, 0.55, 0.8), Q = petal(k, shade(c, 1.2), 0.6, 0.8), D = petal(k, shade(c, 0.6), 0.4, 0.8);
  unspin(k); if (near) foreground(k, o); else if (!mid) { const z = Math.round(k.m[11] / 4.6) * 4.6; k.m[7] = o.height(k.m[3], z); k.m[11] = z; } // fall into rows
  const spike = (x, y, z, h, s) => { const l = r.range(-0.25, 0.25) * h; leafTri(k, [x - 0.03, y, z], [x + 0.03, y, z], [x + l, y + h, z], [0, 0.6, 0.8], md, 0, 1); const n = fine ? 5 : 1; for (let i = 0; i < n; i++) { const t = n > 1 ? 0.55 + 0.5 * (i / n) : 0.5, q = s * (fine ? 1.1 - i * 0.12 : 1), Y = y + h * t, X = x + l * t; leafTri(k, [X - q * 0.5, Y, z + 0.02], [X + q * 0.5, Y, z + 0.02], [X + l * (fine ? 0.12 : 0.5), Y + (fine ? s * 1.3 : h * 0.6), z + 0.02], [0, 0.5, 0.9], i % 2 ? Q : r.pick([P, Q, D]), t, 1); } };
  const row = (x0, x1, z, n) => { for (let i = 0; i < n; i++) { const x = r.range(x0, x1), y = near ? -0.3 : drop(k, o, x, z), a = r.range(-0.6, 0.6); spike(x + a * 0.6, y + 0.15, z + r.range(-0.4, 0.4), r.range(0.8, 1.4) * (near ? 1.5 : 1), fine ? 0.13 : 0.3); } };
  if (near) { row(-2, 2, 0, 75); return; }
  if (!mid) { if (fine) return row(-4, 4, 0, 60); for (let i = 0; i < 3; i++) puff(k, -2.8 + i * 2.8, drop(k, o, -2.8 + i * 2.8, 0) + 0.25, 0, 1.7, [lo, md, D], { ry: 0.6, n: 5, rows: 3 }); return row(-4.2, 4.2, 0.1, 33); }
  for (let j = 0; j < 5; j++) { const z = 3 - j * 2.3; for (let i = 0; i < 6; i++) { if (r.chance(0.18) && (i === 0 || i === 5)) continue; const x = -7.5 + i * 3; puff(k, x, drop(k, o, x, z) + 0.2, z, 1.8, [lo, lo, md], { ry: 0.5, n: 6, rows: 4 }); } row(-9 - r() * 2, 9 + r() * 2, z + 0.2, 118); }
  k.light(-4, 2.5, 4, k.pal.window, 1.6, 14, 'candle'); k.light(5, 2.4, 3, c, 1.6, 14, 'breathe'); fireflies(k, 0, 1, 1, 18, 3, 8, 14); lantern(k, -5, 2.7, 4.3, k.pal.window, 0.8, 0.3); k.strut([-5, 0, 4.2], [-5, 2.75, 4.2], 0.07, k.mat('wood', 0x4a3a34));
}

function lotus(k, o) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || close(o); if (near) { if (o.surface === 'none') foreground(k, o); else foreground(k, o, 0.1); } else surface(k, o);
  const g = tint(k, r.pick([0x3f7a55, 0x4f8a50]), 0.15), pad = [k.mat('matte', g), k.mat('matte', shade(g, 1.25)), k.mat('matte', shade(g, 0.8))], c = r.pick([0xff9cc8, 0xffc4dc, 0xffffff, 0xf08ad0]), P = petal(k, c, 0.6, 0), Q = petal(k, shade(c, 0.8), 0.5, 0), W = near ? 2.2 : mid ? 10 : 4, D = near ? 0.9 : mid ? 4 : 2.6;
  const leaf = (x, y, z, s, n) => { const q = r() * TAU, m = r.pick(pad), id = [k.vert(x, y - 0.03, z, 0, 1, 0, 0, 0, m, 0)]; for (let i = 0; i <= n; i++) { const a = q + 0.25 + (i / n) * (TAU - 0.5); id.push(k.vert(x + Math.cos(a) * s, y + 0.04, z + Math.sin(a) * s, Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3, 0, 0, m, 0)); } for (let i = 1; i <= n; i++) k.face(id[0], id[i], id[i + 1]); };
  const flower = (x, y, z, s, full) => { const rings = full ? [[8, 1, 0.45, Q], [7, 0.78, 0.8, P], [5, 0.45, 1, P]] : [[5, 1, 0.55, Q], [4, 0.6, 0.95, P]]; for (const [n, d, h, m] of rings) { const q = r() * TAU; for (let i = 0; i < n; i++) { const a = q + (i / n) * TAU, w = 0.42, at = (b, e, u) => [x + Math.cos(a + b) * e * s, y + u * s, z + Math.sin(a + b) * e * s]; const id = [at(0, 0.12, 0), at(-w, d * 0.7, h * 0.5), at(0, d, h), at(w, d * 0.7, h * 0.5)].map((v) => k.vert(...v, Math.cos(a) * 0.5, 0.7, Math.sin(a) * 0.5 + 0.3, 0, 0, m, 0)); k.face(id[0], id[1], id[2]); k.face(id[0], id[2], id[3]); } } if (full) k.sphere(x, y + s * 0.35, z, s * 0.18, k.mat('glow', 0xffe08a, 0xffe08a, 0.5), { n: 6, rows: 4 }); };
  const n = near ? 9 : mid ? 60 : fine ? 14 : 13; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); leaf(Math.cos(a) * d * W, 0.06 + (i % 5) * 0.015 + (near ? r() * 0.4 : 0), Math.sin(a) * d * D, r.range(0.5, 1.05), fine || mid ? 11 : 6); }
  const f = near ? 3 : mid ? 14 : fine ? 3 : 2; for (let i = 0; i < f; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.85, x = Math.cos(a) * d * W, z = Math.sin(a) * d * D, y = r.range(0.15, 0.7), s = r.range(0.45, 0.75); if (y > 0.3) k.strut([x, -0.2, z], [x, y, z], 0.04, pad[2], 3); flower(x, y, z, s, fine || mid); if (mid ? i % 2 === 0 : i === 0) k.glow(x, y + s * 0.6, z, mixColor(c, 0xffe0a0, 0.4), s * (near ? 1.2 : 2), 'breathe', 0.5); }
  if (mid) { for (let i = 0; i < 4; i++) k.at(r.range(-8, 8), 0.1, r.range(-2, 4), 0, 1, () => k.actor([{ bob: [0.4, 0.04, 0.2], speed: 0.5, phase: r() * 6 }], () => { k.box(0, 0, 0, 0.7, 0.12, 0.7, k.mat('wood', 0x5a4434)); k.frustum(0, 0.12, 0, 0.5, 0.5, 0.6, 0.6, 0.6, k.mat('glow', k.pal.window, k.pal.window, 0.35)); k.glow(0, 0.4, 0.3, k.pal.window, 1.5, 'candle', 0.8); })); k.light(-3, 1.6, 2, k.pal.window, 1.5, 12, 'candle'); k.light(4, 1.6, 1, c, 1.5, 12, 'breathe'); fireflies(k, 0, 0.6, 1, 18, 3, 6, 8); }
}

// --- fungi -----------------------------------------------------------------
function toadstool(k, x, y, z, h, w, cap, stem, spot, full, gill) {
  const r = k.r, l = r.range(-0.15, 0.15) * h, n = full ? 14 : 6; k.tube([[x, y - 0.1 * h, z], [x + l * 0.3, y + h * 0.5, z], [x + l, y + h, z]], w * 0.2, stem, full ? 7 : 3, w * 0.13);
  const p = full ? [[w * 0.12, -0.02], [w * 0.98, -w * 0.12], [w, 0], [w * 0.86, w * 0.3], [w * 0.52, w * 0.56], [w * 0.02, w * 0.68]] : [[w, -w * 0.05], [w * 0.72, w * 0.42], [w * 0.02, w * 0.62]];
  k.at(x + l, y + h, z, 0, 1, () => { k.rotateZ(-l / h * 0.8); if (full && gill) { k.lathe(0, 0, 0, [[w * 0.12, -w * 0.06], [w * 0.95, -w * 0.1]], n, gill); } k.lathe(0, 0, 0, p, n, cap); if (full) for (let i = 0; i < 9; i++) { const a = r() * TAU, t = r.range(0.2, 0.92), R = w * Math.cos(t * 1.35), Y = w * 0.67 * Math.sin(t * 1.4); k.sphere(Math.cos(a) * R, Y, Math.sin(a) * R, w * r.range(0.07, 0.13), spot, { ry: w * 0.05, n: 6, rows: 3 }); } });
}
function mushrooms(k, o) {
  const { r } = o, near = o.role === 'near', fine = near || close(o), hot = r.pick([k.pal.accent, k.pal.accent2]), lum = r.chance(0.65), c = lum ? hot : r.pick([0xc8402f, 0xc88a4a, 0xa85a7a]), cap = lum ? k.mat('skin', mixColor(c, k.pal.ground, 0.3), mixColor(c, 0xffffff, 0.3), 1) : k.mat('matte', tint(k, c, 0.08)), stem = k.mat('matte', 0xcfc5b8), spot = lum ? k.mat('glow', mixColor(c, 0xffffff, 0.35), 0xffffff, 0.35) : k.mat('matte', 0xf0e6da), gill = k.mat('glow', c, c, lum ? 0.3 : 0.02); if (near) foreground(k, o, 0.2);
  const n = near ? 6 : fine ? 7 : 5; for (let i = 0; i < n; i++) { const a = i * 2.4, d = near ? 0.55 * Math.sqrt(i) : 0.62 * Math.sqrt(i), h = (near ? r.range(0.7, 2) : r.range(0.6, 1.7)) * (i ? 0.75 : 1.15); toadstool(k, Math.cos(a) * d * 1.3, 0, Math.sin(a) * d, h, h * r.range(0.36, 0.55), cap, stem, spot, fine, gill); }
  if (!near && !fine) k.glow(0, 1.2, 0.5, c, lum ? 1.8 : 0.1, 'breathe', lum ? 0.45 : 0.05); else if (lum) for (let i = 0; i < 3; i++) k.glow(r.range(-1, 1), r.range(0.6, 1.4), 0.5, c, 0.9, 'breathe', 0.4);
}
function giantMushroom(k, o) {
  const { r } = o, hero = o.role === 'hero', H = hero ? r.range(24, 32) : r.range(9, 14), n = hero ? r.int(5, 8) : r.int(3, 6), cs = [k.pal.accent, k.pal.accent2], stemM = k.mat('matte', tint(k, 0x9c8e9c, 0.35));
  for (let i = 0; i < n; i++) {
    const c = cs[i % 2], h = i ? H * r.range(0.22, 0.68) : H, w = h * r.range(0.3, 0.46), x = i ? (i % 2 ? -1 : 1) * H * r.range(0.22, 0.34) * Math.ceil(i / 2) * 0.72 : 0, z = i ? r.range(-0.16, 0.2) * H : 0, y0 = drop(k, o, x, z), l = r.range(-0.12, 0.12) * h, st = h * r.range(0.032, 0.045) * (i ? 1 : 1.15), bell = r.chance(0.35);
    const cap = k.mat('skin', mixColor(c, k.pal.ground, 0.45), mixColor(c, 0xffffff, 0.35), 0.35), gill = k.mat('glow', mixColor(c, 0xffe8d0, 0.25), c, 0.12), spot = k.mat('glow', mixColor(c, 0xffffff, 0.4), c, 0.3);
    k.at(x, y0, z, 0, 1, () => {
      k.tube([[0, -1, 0], [l * 0.1, h * 0.12, 0], [l * 0.45, h * 0.5, 0], [l, h * 0.98, 0]], st * 1.7, stemM, 10, st); k.lathe(l * 0.8, h * 0.8, 0, [[st * 1.1, 0], [st * 2.6, -st * 1.2], [st * 2.9, -st * 1.6]], 14, stemM);
      k.at(l, h, 0, 0, 1, () => { k.rotateZ(-l / h); const N = hero ? (i ? 24 : 34) : 20, prof = bell ? [[w * 0.8, -w * 0.42], [w * 0.84, -w * 0.3], [w * 0.7, w * 0.14], [w * 0.42, w * 0.5], [w * 0.13, w * 0.72], [0.02, w * 0.76]] : [[w * 0.97, -w * 0.13], [w, -w * 0.05], [w * 0.92, w * 0.14], [w * 0.68, w * 0.34], [w * 0.35, w * 0.46], [0.02, w * 0.5]], y = prof[0][1], R = prof[0][0];
        k.lathe(0, 0, 0, prof, N, cap); k.lathe(0, 0, 0, [[st, -w * 0.02], [R * 0.6, y * 0.4], [R * 0.99, y]], N, gill); const dk = k.mat('matte', shade(mixColor(c, k.pal.ground, 0.5), 0.6)); for (let j = 0; j < N; j++) { const a = (j / N) * TAU, u = Math.cos(a), v = Math.sin(a); k.poly([[u * st, -w * 0.03, v * st], [u * R * 0.98, y - 0.01, v * R * 0.98], [u * R * 0.6, y * 0.4 - w * 0.09, v * R * 0.6]], dk); }
        for (let j = 0; j < (hero ? 22 : 13); j++) { const a = r() * TAU, t = r.range(0.1, 0.95), q = w * r.range(0.035, 0.09), m = Math.min(prof.length - 2, 1 + Math.floor(t * (prof.length - 2))), f = t * (prof.length - 2) + 1 - m, A = prof[m], B = prof[m + 1], X = A[0] + (B[0] - A[0]) * f, Y = A[1] + (B[1] - A[1]) * f; k.sphere(Math.cos(a) * X, Y, Math.sin(a) * X, q, spot, { ry: q * 0.5, n: 7, rows: 3 }); }
        for (let j = 0; j < (hero ? 26 : 12); j++) { const a = r() * TAU, d = R * r.range(0.4, 0.98), L = h * r.range(0.04, 0.16); ribbon(k, [[Math.cos(a) * d, y * d / R, Math.sin(a) * d], [Math.cos(a) * d, y * d / R - L * 0.5, Math.sin(a) * d], [Math.cos(a) * d, y * d / R - L, Math.sin(a) * d]], 0.07, 0.02, gill, { sway: 0.7 }); if (j % 3 === 0) k.glow(Math.cos(a) * d, y * d / R - L, Math.sin(a) * d, c, 0.5, 'breathe', 0.9); }
      });
      if (i < (hero ? 6 : 2)) k.light(l, h * 0.78, w * 0.35, c, hero ? 2.4 : 1.8, w * 2.4, 'breathe'); k.glow(l, h * 0.93, w * 0.3, c, w * 1.1, 'breathe', 0.28);
    });
  }
  glowcaps(k, r, hero ? 22 : 10, H * 0.42, hero ? 1 : 0.55, 0.3); fireflies(k, 0, 1, 3, H * 1.4, H * 0.7, 8, hero ? 20 : 10, mixColor(cs[1], 0xffffff, 0.4), hero ? 0.5 : 0.32);
  if (hero) { const x = -H * 0.02, wood = k.mat('wood', 0x7a4f34), win = k.mat('glow', k.pal.window, k.pal.window, 0.6), q = H * 0.072; k.at(x, 0, q, 0, 1.3, () => { k.arch(0, 0, 0.2, 1.5, 2.7, 0.6, 0.25, wood); k.box(0, 0, 0.1, 1.5, 2.3, 0.3, k.mat('wood', 0x8a4a38)); k.sphere(0, 1.7, 0.27, 0.25, win, { rz: 0.06, n: 8, rows: 4 }); k.lamp(1.4, 2, 0.5, k.pal.window, 1.1, 9, 'candle'); k.sphere(-0.2, 5, -0.25, 0.6, win, { rz: 0.4, n: 9, rows: 5 }); k.sphere(0.5, 8, -0.7, 0.5, win, { rz: 0.5, n: 9, rows: 5 }); }); }
}

// --- wood and harvest ------------------------------------------------------
function roots(k, o) {
  const { r } = o, near = o.role === 'near', s = near ? 1 : r.range(3.4, 4.6), bark = k.mat('wood', tint(k, r.pick([0x5f4a40, 0x54484c]), 0.2)), moss = leafTones(k, 0x4f7a48, 0.05); if (near) foreground(k, o); else surface(k, o);
  const n = near ? 4 : 9; for (let i = 0; i < n; i++) { const x0 = r.range(-1.9, 1.9) * s, w = r.range(0.9, 1.9) * s * r.sign(), h = r.range(0.7, near ? 2.1 : 2.4) * s, z = r.range(-0.6, 0.6) * s, pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([x0 + w * t + Math.sin(t * 9 + i) * 0.07 * s, h * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.03)), 0.8) - 0.35 * s, z + Math.sin(t * 5 + i * 2) * 0.2 * s]); } k.tube(pts, r.range(0.09, 0.19) * s, bark, 7, 0.06 * s); for (let j = 0; j < 3; j++) { const p = pts[r.int(2, 6)]; k.tube([p, [p[0] + r.range(-0.3, 0.3) * s, p[1] - h * 0.3, p[2] + 0.1 * s], [p[0] + r.range(-0.5, 0.5) * s, -0.3 * s, p[2] + 0.15 * s]], 0.035 * s, bark, 4, 0.015 * s); } const top = pts[4]; puff(k, top[0], top[1] + 0.12 * s, top[2], 0.3 * s, moss, { ry: 0.1 * s, n: 7 }); sprays(k, top[0], top[1] + 0.1 * s, top[2], 0.32 * s, 0.1 * s, 12, 0.1 * s, moss); }
  glowcaps(k, r, near ? 5 : 16, 1.8 * s, 0.17 * s + 0.1, 0.6 * s); if (!near) { k.light(0, 1.2 * s, s, k.pal.accent, 1.8, 14, 'breathe'); k.light(-1.4 * s, 0.8 * s, 0.6 * s, k.pal.accent2, 1.2, 10, 'breathe'); fireflies(k, 0, 0.5, 2, 12, 6, 5, 9); }
}
function fallenLog(k, o) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || mid || close(o), S = mid ? 2.2 : 1, L = r.range(3.6, 5) * (near ? 0.8 : 1), w = near ? 0.34 : 0.45, bark = k.mat('wood', tint(k, r.pick([0x5a463c, 0x6a5a50]), 0.2)), cut = k.mat('wood', tint(k, 0xb08a60, 0.1)), moss = leafTones(k, 0x5a8248, 0.05); if (near) foreground(k, o, 0.5); if (o.role !== 'scatter') unspin(k);
  k.at(0, 0, 0, r.range(-0.25, 0.25), S, () => { const l = r.range(-0.08, 0.12), A = [-L / 2, w * 0.7, 0], B = [L / 2, w * 0.7 + l * L, 0.2]; k.tube([A, [0, w * 0.75 + l * L * 0.45, 0.06], B], w, bark, fine ? 11 : 6, w * 0.8);
    k.at(...A, 0, 1, () => { k.rotateZ(Math.PI / 2); k.cyl(0, 0, 0, w * 0.98, w * 0.98, 0.03, fine ? 11 : 6, cut); }); k.strut([L * 0.1, w, 0], [L * 0.16, w * 3.2, 0.3], w * 0.24, bark, 4, 0.05); k.strut([L * 0.32, w, 0], [L * 0.42, w * 2.6, -0.4], w * 0.2, bark, 4, 0.04);
    for (let i = 0; i < (fine ? 7 : 2); i++) { const x = r.range(-0.42, 0.42) * L; puff(k, x, w * 1.55 + l * (x + L / 2), 0, w * r.range(0.6, 1), moss, { ry: w * 0.25, n: fine ? 7 : 5, rows: 3 }); if (fine) sprays(k, x, w * 1.6 + l * (x + L / 2), 0.05, w * 0.9, w * 0.25, 10, 0.14, moss); }
    if (fine) { const c = r.pick([k.pal.accent, k.pal.accent2]), g = k.mat('glow', c, c, 0.35); for (let i = 0; i < 11; i++) { const x = r.range(-0.42, 0.42) * L, y = w * r.range(0.6, 1.3) + l * (x + L / 2), q = r.range(0.1, 0.24); k.sphere(x, y, w * 0.86, q, g, { ry: q * 0.35, n: 8, rows: 3, from: 0.4 }); if (i % 3 === 0) k.glow(x, y, w + 0.1, c, 0.5, 'breathe', 0.5); } if (mid) { k.light(0, 1.4, 1.8, c, 1.7, 7, 'breathe'); k.light(-1.8, 0.8, 1.6, k.pal.window, 0.8, 5, 'candle'); fireflies(k, 0, 0.6, 1, 5, 2, 2, 7, 0xd8ff8a, 0.16); } for (let i = 0; i < 26; i++) blade(k, r.range(-0.6, 0.6) * L, r.range(-0.9, 1), r.range(0.3, 0.8), 0.06, 0.2, r.pick(moss)); } else { const c = k.pal.accent; k.glow(r.range(-1, 1), w * 1.2, w + 0.1, c, 0.6, 'breathe', 0.5); } });
}
function hay(k, o) {
  const { r } = o, straw = tint(k, r.pick([0xb8a068, 0xa8925c, 0xc0aa74]), 0.22), m = k.mat('cloth', straw, shade(straw, 0.85), 0.12, 0, 6), end = k.mat('wood', shade(straw, 1.12), undefined, 0.5, 0, 1.4), fine = rich(o) || close(o);
  const bale = (x, y, z, a, s, n) => k.at(x, y, z, a, 1, () => { k.push(); k.translate(0, s, 0); k.rotateX(Math.PI / 2); k.cyl(0, -s * 0.75, 0, s, s, s * 1.5, n, m, end); k.cyl(0, -s * 0.76, 0, s * 0.55, s * 0.55, s * 1.52, Math.max(5, n - 4), k.mat('matte', shade(straw, 0.88))); k.pop(); }), tuft = (n, w) => { for (let i = 0; i < n; i++) blade(k, r.range(-w, w), r.range(-1, 1.6), r.range(0.2, 0.6), 0.1, 0.4, m); };
  if (o.role === 'scatter') { if (r.chance(0.7)) bale(0, 0, 0, r.range(-0.8, 0.8), r.range(1, 1.4), fine ? 16 : 10); else { k.lathe(0, 0, 0, [[1.5, -0.2], [1.75, 0.8], [1.2, 2.4], [0.3, 3.7], [0.02, 3.9]], fine ? 12 : 7, m); k.strut([0, 3.6, 0], [0, 4.5, 0], 0.06, k.mat('wood', 0x5a4434), 3); } return void tuft(8, 1.6); }
  if (o.role === 'near') { foreground(k, o, 0.4); bale(0, 0, 0, r.range(-0.5, 0.5), 0.95, 18); tuft(40, 1.4); return; }
  for (const [x, y] of [[-2.8, 0], [0, 0], [2.8, 0], [-1.4, 2.35], [1.4, 2.35], [0, 4.7]]) bale(x, y, 0, 0, 1.4, 18); bale(6.8, drop(k, o, 6.8, 2), 2, 0.9, 1.35, 18); const w = k.mat('wood', tint(k, 0x7a5a40)); // wagon
  k.at(-7.4, drop(k, o, -7.4, 1), 1, 0.25, 1, () => { k.box(0, 1.1, 0, 4.4, 0.2, 2, w); for (const z of [-1, 1]) { k.strut([-2.4, 1.3, z], [-2.6, 2.4, z], 0.07, w); k.strut([2.4, 1.3, z], [2.6, 2.4, z], 0.07, w); k.strut([-2.6, 2.3, z], [2.6, 2.3, z], 0.06, w); for (const x of [-1.5, 1.5]) { k.ring(x, 0.8, z * 1.15, 0.78, 0.09, w, 14); for (let i = 0; i < 3; i++) { const a = i * 1.047; k.strut([x - Math.cos(a) * 0.75, 0.8 - Math.sin(a) * 0.75, z * 1.15], [x + Math.cos(a) * 0.75, 0.8 + Math.sin(a) * 0.75, z * 1.15], 0.04, w, 3); } } } k.blob(0, 2.2, 0, 2, m, { ry: 1.2, jag: 0.15, n: 10, rows: 6 }); });
  k.lamp(3.9, 1, 1.9, 0xffb050, 1.7, 14, 'candle'); k.box(3.9, 0.6, 1.8, 0.35, 0.6, 0.35, k.mat('glow', 0xffb050, 0xffb050, 0.6)); k.light(-5, 3, 4, k.pal.window, 1.2, 12, 'candle'); tuft(80, 7); fireflies(k, 0, 1, 3, 16, 4, 3, 7);
}
function pumpkins(k, o) {
  const { r } = o, near = o.role === 'near', mid = o.role === 'mid', fine = near || mid || close(o), c = r.pick([0xe07a28, 0xd8662a, 0xe89038]), stem = k.mat('wood', 0x5a6a3a), vine = leafTones(k, 0x4f7a40, 0.2); unspin(k); if (near) foreground(k, o, 0.35);
  const one = (x, y, z, s, face, q = fine) => { const m = k.mat('matte', tint(k, shade(c, r.range(0.75, 1.15)), 0.08)), n = q ? 20 : 8, R = q ? [0, 0.18, 0.5, 0.82, 1] : [0, 0.5, 1], ids = []; for (const t of R) { const a = t * Math.PI, row = []; for (let i = 0; i < n; i++) { const b = (i / n) * TAU, rib = q ? 0.93 + 0.09 * Math.abs(Math.sin(b * 5)) : 1, u = Math.max(0.12, Math.pow(Math.sin(a), 0.75)) * s * rib; row.push(k.vert(x + Math.cos(b) * u, y + s * 0.78 * (1 - Math.cos(a)) * 0.98 - (t === 1 ? s * 0.12 : 0), z + Math.sin(b) * u, Math.cos(b) * Math.sin(a), -Math.cos(a), Math.sin(b) * Math.sin(a), 0, 0, m)); } ids.push(row); } for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; k.face(ids[j][i], ids[j][e], ids[j + 1][e]); k.face(ids[j][i], ids[j + 1][e], ids[j + 1][i]); }
    k.strut([x, y + s * 1.3, z], [x + s * 0.15, y + s * 1.85, z], s * 0.13, stem, 3, s * 0.07);
    if (face) { const g = k.mat('glow', 0xffb43a, 0xffb43a, 0.65), at = (u, v) => { const a = Math.max(-1, Math.min(1, u)); return [x + u * s, y + s * (0.78 + v), z + s * (Math.sqrt(1 - a * a * 0.95) * Math.sqrt(1 - v * v * 0.9) + 0.03)]; }; for (const e of [-1, 1]) k.poly([at(e * 0.48, 0.12), at(e * 0.16, 0.12), at(e * 0.3, 0.42)], g); k.poly([at(-0.07, 0), at(0.07, 0), at(0, 0.14)], g); const M = [[-0.58, -0.08], [-0.36, -0.2], [-0.24, -0.1], [-0.1, -0.24], [0, -0.13], [0.1, -0.24], [0.24, -0.1], [0.36, -0.2], [0.58, -0.08]]; for (let i = 0; i + 1 < M.length; i++) k.poly([at(...M[i]), at(...M[i + 1]), at(M[i + 1][0] * 0.8, -0.42 + Math.abs(M[i + 1][0]) * 0.35), at(M[i][0] * 0.8, -0.42 + Math.abs(M[i][0]) * 0.35)], g); k.glow(x, y + s * 0.8, z + s * 1.15, 0xff9a30, s * 1.8, 'candle', 0.75); } };
  if (!fine) { const f = r.chance(0.55); one(0, 0, 0, r.range(0.55, 0.85), f); one(r.range(0.9, 1.3), 0, -0.4, r.range(0.35, 0.55), false); one(-r.range(0.9, 1.4), 0, 0.3, r.range(0.35, 0.5), false); for (let i = 0; i < 8; i++) { const a = r() * TAU; leafTri(k, [Math.cos(a) * 0.8, 0.1, Math.sin(a)], [Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.3], [Math.cos(a + 0.4) * 1.8, 0.1, Math.sin(a + 0.4) * 1.6], [0, 1, 0.3], r.pick(vine)); } return; }
  if (near) { one(0, 0, 0, 0.8, true); one(1.35, 0, -0.2, 0.55, r.chance(0.5)); one(-1.25, 0, 0.1, 0.5, false); if (r.chance(0.5)) one(0.6, 1.1, -0.5, 0.4, true); }
  else if (!mid) { one(0, 0, 0, 0.75, r.chance(0.6)); one(1.2, 0, 0.2, 0.5, false); }
  else { const n = 24; for (let i = 0; i < n; i++) { const x = r.range(-8, 8), z = r.range(-3, 3.5), s = r.range(0.45, 1); one(x, drop(k, o, x, z), z, s, i < 8, i < 8 || i % 2 === 0); } one(0, drop(k, o, 0, -1), -1, 2.2, true); k.light(0, 1.5, 3, 0xff9a40, 2.4, 14, 'candle'); k.light(-6, 1.5, 3, 0xff9a40, 1.3, 9, 'candle'); k.light(6, 1.5, 3, 0xff9a40, 1.3, 9, 'candle'); }
  const N = mid ? 90 : 26, W = mid ? 8 : 1.9; for (let i = 0; i < N; i++) { const x = r.range(-W, W), z = r.range(-0.4, 0.5) * (mid ? 8 : 2), s = r.range(0.2, 0.42), y = mid ? drop(k, o, x, z) : 0; leafTri(k, [x - s, y + 0.1, z], [x + s, y + 0.18, z], [x + r.range(-0.2, 0.2), y + s * 0.9, z + s], [0, 0.9, 0.4], r.pick(vine), 0.2, 0.4); }
}
function campfire(k, o) {
  const { r } = o, near = o.role === 'near', S = near ? 0.8 : 1.5, wood = k.mat('wood', tint(k, 0x5a4236)), stone = k.mat('rock', tint(k, 0x6a6a74)); if (near) foreground(k, o, 0.4);
  k.at(0, 0, 0, 0, S, () => {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; rock(k, Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15, 0.3, 0.24, 0.26, stone, { n: 6, rows: 4 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; k.strut([Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95], [Math.cos(a) * -0.1, 1, Math.sin(a) * -0.1], 0.12, wood, 5, 0.09); }
    k.sphere(0, 0.1, 0, 0.7, k.mat('lava', 0x6a1a10, 0xffa040, 0.7), { ry: 0.2, n: 10, rows: 4 }); flames(k, 0, 0.25, 0, 1.15, near ? 6 : 9); k.lamp(0, 1.4, 0.4, 0xff8a3a, near ? 2 : 3.4, near ? 9 : 17, 'candle'); k.glow(0, 0.9, 0.3, 0xffb050, 1.5, 'candle', 0.6);
    for (let i = 0; i < (near ? 5 : 10); i++) k.at(r.range(-0.3, 0.3), 1, 0, 0, 1, () => k.actor([{ path: [[0, 0, 0], [r.range(-0.5, 0.5), 1.8, 0], [r.range(-1, 1), 3.4, 0.2], [r.range(-1.6, 1.6), 5.6, 0]], speed: r.range(1, 2), offset: r() }], () => k.glow(0, 0, 0, 0xff9a40, 0.12, 'candle', 1)));
  });
  if (near) return; const t = r.pick(['tent', 'logs', 'guitar']), seat = (x, z, a) => k.at(x, drop(k, o, x, z), z, a, 1, () => { k.tube([[-1.6, 0.4, 0], [1.6, 0.4, 0]], 0.42, wood, 9); for (const s of [-1, 1]) k.sphere(s * 1.6, 0.4, 0, 0.4, k.mat('wood', 0xa88058), { rx: 0.05, n: 8, rows: 4 }); }); seat(-4, 0.6, 1.25); seat(4, 0.4, -1.2); seat(0.6, -3.4, 0.1);
  const person = (x, z, c, a) => k.at(x, drop(k, o, x, z) + 0.75, z, a, 1, () => { const b = k.mat('cloth', tint(k, c), tint(k, shade(c, 0.8)), 0.05), sk = k.mat('matte', 0x9a6a50); k.frustum(0, 0, 0, 0.75, 0.55, 0.55, 0.4, 0.95, b); k.sphere(0, 1.25, 0.05, 0.28, sk, { n: 8, rows: 6 }); k.sphere(0, 1.33, -0.05, 0.31, k.mat('matte', shade(c, 0.45)), { n: 8, rows: 6, from: 0.3 }); for (const s of [-1, 1]) { k.tube([[s * 0.3, 0.8, 0], [s * 0.45, 0.35, 0.3], [s * 0.15, 0.3, 0.62]], 0.1, b, 5, 0.07); k.tube([[s * 0.2, 0.05, 0.1], [s * 0.26, 0.12, 0.75], [s * 0.26, -0.65, 0.85]], 0.13, k.mat('matte', 0x2a2e44), 5, 0.1); } });
  person(-3.9, 0.9, 0xa84a44, 1.25); person(4, 0.1, 0x3f6a8a, -1.2); person(0.2, -3.3, 0xc89a44, 0); if (r.chance(0.6)) person(1.4, -3.3, 0x6a8a58, 0);
  if (t !== 'logs') { const x = r.sign() * 7.4, z = -2.6, c = r.pick([0xc8643a, 0x3f7a80, 0xb89a44]); k.at(x, drop(k, o, x, z), z, -Math.sign(x) * 0.4, 1, () => { const m = k.mat('cloth', tint(k, c), tint(k, c), 0.32), f = k.mat('glow', k.pal.window, k.pal.window, 0.18); for (const s of [-1, 1]) k.poly([[s * 2, 0, 2.2], [s * 2, 0, -2.2], [0, 2.7, -2], [0, 2.7, 2]], m); k.poly([[-2, 0, -2.2], [2, 0, -2.2], [0, 2.7, -2]], m); k.poly([[-1.9, 0, 1.9], [1.9, 0, 1.9], [0, 2.6, 1.9]], f); k.poly([[-2, 0, 2.2], [-0.7, 0, 2.3], [0, 2.7, 2]], m); k.strut([0, 0, 2.3], [0, 3, 2.1], 0.05, wood, 3); k.light(0, 1.2, 3.2, k.pal.window, 1, 7); }); }
}
function hotspring(k, o) {
  const { r } = o, stone = k.mat('rock', tint(k, 0x767a86, 0.25)), dark = k.mat('rock', tint(k, 0x50545f)), c = mixColor(k.pal.accent, 0x6fe0e0, 0.5), w = r.range(5, 6.5), moss = leafTones(k, 0x4f7a48, 0.05);
  const id = [], m = k.mat('glow', shade(c, 0.42), c, 0.12), N = 20; for (let i = 0; i < N; i++) { const a = (i / N) * TAU; id.push([Math.cos(a) * w, 0.7, Math.sin(a) * w * 0.55]); } k.poly(id, m);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + r() * 0.1, s = r.range(0.7, 1.35) * (Math.sin(a) > 0.3 ? 0.65 : 1.1); rock(k, Math.cos(a) * (w + 0.4), 0.3, Math.sin(a) * (w * 0.55 + 0.4), s, s * 0.85, s * 0.8, i % 3 ? stone : dark, { n: 7, rows: 4 }); if (i % 4 === 0) sprays(k, Math.cos(a) * (w + 0.9), 0.7, Math.sin(a) * (w * 0.55 + 0.9), 0.6, 0.6, 14, 0.4, moss); }
  rock(k, w * 0.5, 1, -w * 0.75, 2.4, 2.6, 1.6, dark, { n: 9, rows: 6 }); ribbon(k, [[w * 0.5, 3, -w * 0.75 + 1.6], [w * 0.48, 1.8, -w * 0.75 + 1.9], [w * 0.46, 0.7, -w * 0.75 + 2]], 0.7, 1, k.mat('falls', 0xd8f4ff, c, 0.5), { n: [0, 0.2, 1] });
  steam(k, r, 0, 1, 0, w * 0.8, 9, 7, 1.6); k.light(0, 1.6, 0.5, c, 2.2, 13, 'breathe'); for (const x of [-w - 1.6, w + 1.4]) k.at(x, drop(k, o, x, 1.5), 1.5, 0, 1, () => { k.box(0, 0, 0, 0.9, 0.35, 0.9, stone); k.cyl(0, 0.35, 0, 0.22, 0.18, 1.1, 6, stone); k.box(0, 1.45, 0, 0.75, 0.55, 0.75, k.mat('glow', k.pal.window, k.pal.window, 0.4)); k.hip(0, 2, 0, 0.8, 0.5, 0.8, stone, 0.3, 0.2); k.lamp(0, 1.7, 0.6, k.pal.window, 1, 9, 'candle'); });
}
// Rising soft puffs made of halos, so they stay light and see-through.
export function steam(k, r, x, y, z, w, h, n, s, color) {
  const c = color || mixColor(k.pal.moon, k.pal.mid, 0.45); for (let i = 0; i < n; i++) { const a = r.range(-w, w), b = r.range(-0.4, 0.4) * w; k.at(x, y, z, 0, 1, () => k.actor([{ path: [[a, 0, b], [a + h * 0.06, h * 0.35, b], [a + h * 0.2, h * 0.7, b], [a + h * 0.42, h, b]], speed: h * r.range(0.09, 0.15), offset: r() }], () => { k.glow(0, 0, 0, c, s * r.range(0.8, 1.5), 'steady', 0.16); k.glow(s * 0.6, s * 0.4, 0, c, s * r.range(0.5, 1), 'steady', 0.13); })); }
}

const T = (id, name, size, roles, tags, build, extra) => ({ id, name, size, roles, tags, ...extra, build });
const field = never('dunes', 'alpine', 'canyon', 'street', 'skyisles');
export default [
  T('grass', 'Tall Grass', [7, 1.5, 5], ['scatter', 'near'], { nature: 0.8, rural: 0.7, animal: 0.5, lonely: 0.3, forest: 0.3, cozy: 0.2, war: 0.2 }, grass, never('alpine', 'street')),
  T('reeds', 'Reeds', [6, 3, 3], ['scatter', 'near'], { water: 0.7, nature: 0.5, melancholy: 0.4, jungle: 0.3, eastern: 0.3, lonely: 0.3, spooky: 0.2 }, reeds, { ...never('dunes', 'alpine', 'street', 'canyon'), floats: true }),
  T('fern', 'Ferns', [4, 1.6, 4], ['scatter', 'near'], { forest: 0.9, jungle: 1, nature: 0.5, tropical: 0.5, ancient: 0.2, alien: 0.2 }, fern, never('dunes', 'alpine', 'street', 'coast')),
  T('flowers', 'Wildflowers', [20, 1.5, 9], ['scatter', 'mid', 'near'], { flower: 1.1, nature: 0.6, hope: 0.5, romance: 0.5, childhood: 0.5, rural: 0.5, dreamy: 0.3 }, flowers, never('dunes', 'street')),
  T('sunflowers', 'Sunflower Field', [20, 4, 9], ['scatter', 'mid', 'near'], { flower: 0.9, rural: 0.8, hope: 0.6, childhood: 0.4, gold: 0.3, roadtrip: 0.2 }, sunflowers, field),
  T('lavender', 'Lavender Rows', [19, 2, 13], ['scatter', 'mid', 'near'], { flower: 1, romance: 0.6, rural: 0.6, dreamy: 0.5, melancholy: 0.3, luxury: 0.2 }, lavender, field),
  T('poppies', 'Poppy Field', [20, 1.5, 9], ['scatter', 'mid', 'near'], { flower: 0.8, war: 0.6, melancholy: 0.5, romance: 0.4, rural: 0.4, hope: 0.3 }, poppies, field),
  T('starflowers', 'Starflowers', [20, 1.6, 9], ['scatter', 'mid', 'near'], { magic: 0.9, dreamy: 0.7, alien: 0.8, fantasy: 0.7, flower: 0.6, light: 0.5, abstract: 0.3 }, starflowers, { not: ['undersea', 'lavafield', 'floes', 'rooftops', 'street', 'mirror'] }),
  T('lotus', 'Lotus Pond', [20, 1.5, 9], ['scatter', 'mid', 'near'], { sacred: 0.9, eastern: 0.8, water: 0.6, flower: 0.6, dreamy: 0.5, romance: 0.4, hope: 0.3 }, lotus, { ...only('lake', 'swamp', 'terraces', 'mirror'), floats: true }),
  T('mushrooms', 'Fairy Ring', [3, 1.6, 3], ['scatter', 'near'], { magic: 0.9, forest: 0.7, fantasy: 0.7, spooky: 0.4, alien: 0.5, childhood: 0.3 }, mushrooms, never('dunes', 'alpine', 'street', 'coast')),
  T('giantmushroom', 'Giant Mushrooms', [30, 24, 18], ['hero', 'mid'], { magic: 1, fantasy: 0.9, alien: 0.8, childhood: 0.4, dreamy: 0.6, forest: 0.3 }, giantMushroom, { not: ['undersea', 'lavafield', 'floes', 'rooftops', 'street', 'mirror', 'alpine', 'dunes', 'coast'] }),
  T('roots', 'Ancient Roots', [16, 9, 6], ['mid', 'near'], { forest: 0.7, jungle: 0.8, spooky: 0.6, magic: 0.5, ruins: 0.4, dark: 0.3 }, roots, never('dunes', 'alpine', 'street', 'coast')),
  T('fallenlog', 'Mossy Log', [11, 4, 4], ['scatter', 'mid', 'near'], { forest: 0.8, nature: 0.5, jungle: 0.4, spooky: 0.3, magic: 0.3, cozy: 0.2 }, fallenLog, never('dunes', 'street', 'alpine')),
  T('hay', 'Harvest', [19, 8, 6], ['scatter', 'mid', 'near'], { rural: 1.1, cozy: 0.5, roadtrip: 0.4, childhood: 0.4, gold: 0.2 }, hay, only('valley', 'terraces', 'lake')),
  T('pumpkins', 'Pumpkin Patch', [18, 4, 8], ['scatter', 'mid', 'near'], { spooky: 0.8, rural: 0.7, cozy: 0.6, childhood: 0.4, party: 0.2, magic: 0.2 }, pumpkins, never('dunes', 'alpine', 'canyon', 'coast', 'street')),
  T('campfire', 'Campfire', [17, 8, 9], ['mid', 'near'], { cozy: 1, nature: 0.4, fire: 0.6, travel: 0.5, roadtrip: 0.5, childhood: 0.4, war: 0.2, forest: 0.4, music: 0.2, hope: 0.2, mountain: 0.4 }, campfire, never('street')),
  T('hotspring', 'Hot Spring', [17, 6, 10], ['mid'], { eastern: 0.6, water: 0.5, snow: 0.5, cozy: 0.5, luxury: 0.3, mountain: 0.5, sacred: 0.3 }, hotspring, never('dunes', 'street')),
];
