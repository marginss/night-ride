// Shared helpers for things that travel: world frame, routes, lofts, wheels and people.
import { mixColor, shade } from '../kit.js';

export const TAU = Math.PI * 2, HALF = Math.PI / 2;
export const EYE = { coast: 7.5, lake: 6, valley: 6.5, street: 4.2, rooftops: 40, canyon: 9, dunes: 8, alpine: 16, forest: 4.4, swamp: 3.6, undersea: 13, skyisles: 15, crater: 8, mirror: 5.5, lavafield: 10, floes: 6.5, terraces: 11 };
const ALL = Object.keys(EYE), DEEP = { street: 24, forest: 30, canyon: 38, undersea: 58, swamp: 34, skyisles: 46 };
export const only = (...l) => ({ layouts: l, not: ALL.filter((x) => !l.includes(x)) });
export const tint = (k, c, t = 0.2) => mixColor(c, k.pal.ground, t);
export const lit = (k, c, e = 0.3) => k.mat('glow', c, c, e);
export const eyeOf = (o) => EYE[o.layout] ?? 7;

const LOOK = { rooftops: 0.55, canyon: 0.31, alpine: 0.33, terraces: 0.37, lake: 0.35, mirror: 0.34, crater: 0.35, lavafield: 0.36, floes: 0.36, swamp: 0.36 };
// Pushes a depth back until something standing at height y sits above the lower edge of the picture.
export const inView = (o, z, y) => -Math.max(-z, (eyeOf(o) + 1.6 - y) / (LOOK[o.layout] || 0.385) - (o.layout === 'canyon' ? 0 : 3));

// Runs fn with local coordinates equal to world coordinates.
export function world(k, o, fn) {
  k.push(); k.rotateY(-Math.atan2(k.m[2], k.m[0])); k.scale(1 / k.size()); k.translate(-o.x, -o.y, -o.z); fn(); k.pop();
}
// Height and depth for flying things; sky slots keep their own place but stay inside the frame.
export function spot(o, depth, h) {
  if (o.role === 'sky') return [Math.min(o.y, eyeOf(o) + Math.abs(o.z) * 0.3), o.z];
  const d = Math.min(depth, DEEP[o.layout] || 999);
  return [eyeOf(o) + h * (0.45 + 0.55 * d / depth), -d - (o.lanes || 0)];
}
// Sky slots are far away, so things there are built bigger.
export const farScale = (o) => (o.role === 'sky' ? Math.min(3.2, Math.max(1.2, Math.abs(o.z) / 42)) : 1);
export const spanAt = (z, len = 0) => 2 * (132 + (Math.abs(z) + 6) * 1.12) + len;
// Something flying along the strip and wrapping far outside the picture. v is signed; inside fn +x is forward.
export function glide(k, { y, z, v, len = 0, offset = 0, extra = [] }, fn) {
  k.push(); k.translate(130, y, z);
  k.actor([{ drift: [v, 0, 0], span: spanAt(z, len), offset }, ...extra], () => { if (v < 0) k.scale(-1, 1, 1); fn(k); });
  k.pop();
}
// Keyframed path: rows of [seconds until next, x, y, z].
export const keys = (rows, offset = 0) => ({ path: rows.map((q) => q.slice(1)), speed: 1, offset, _len: rows.slice(0, -1).map((q) => q[0]), _sum: rows.slice(0, -1).reduce((s, q) => s + q[0], 0) });

export function groundAt(o, x, z) {
  if (o.layout === 'skyisles') return 8.5;
  if (o.layout === 'mirror') return 0.02;
  const h = (o.height(x - 1.5, z) + 2 * o.height(x, z) + o.height(x + 1.5, z)) / 4;
  return o.surface === 'water' || o.surface === 'lava' ? Math.max(h, o.level) : h;
}
// Path step that follows the ground at depth z, in step with every other trail of the same speed.
export function trail(o, z, v, offset = 0) {
  const half = spanAt(z, 8) / 2, n = Math.ceil(half / 2), st = (half * 2) / n, path = [];
  for (let i = 0; i <= n; i++) { const x = 130 - half + i * st; path.push([x, groundAt(o, x, z), z]); }
  return { path, speed: v, offset, _len: Array(n).fill(st), _sum: half * 2 };
}
export function walk(k, o, z, v, offset, fn) { k.actor([trail(o, z, v, offset)], () => { if (v < 0) k.scale(-1, 1, 1); fn(k); }); }

// Smooth body through rows of [x, y, z, up radius, side radius]; m may be a function of (angle 0..1 from the back, row).
export function loft(k, rows, m, n = 7) {
  const ids = []; let v = 0;
  rows.forEach((c, j) => {
    const p = rows[Math.max(0, j - 1)], q = rows[Math.min(rows.length - 1, j + 1)];
    let t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const l = Math.hypot(...t) || 1; t = t.map((w) => w / l);
    let s = [-t[0] * t[2], -t[1] * t[2], 1 - t[2] * t[2]]; const sl = Math.hypot(...s); s = sl < 0.05 ? [1, 0, 0] : s.map((w) => w / sl);
    const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], ry = c[3], rz = c[4] ?? c[3];
    if (j) v += Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
    ids.push(Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU, co = Math.cos(a), si = Math.sin(a), A = co * ry, B = si * rz, N = co * (rz + 0.01), M = si * (ry + 0.01);
      const end = ry < 0.02 ? (j ? 1 : -1) : 0;
      return k.vert(c[0] + u[0] * A + s[0] * B, c[1] + u[1] * A + s[1] * B, c[2] + u[2] * A + s[2] * B, u[0] * N + s[0] * M + t[0] * end, u[1] * N + s[1] * M + t[1] * end, u[2] * N + s[2] * M + t[2] * end, (i / n) * TAU * Math.max(ry, rz), v, typeof m === 'function' ? m(i / n, j) : m);
    }));
  });
  for (let j = 0; j + 1 < ids.length; j++) for (let i = 0; i < n; i++) { k.face(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); k.face(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]); }
}
// Dark back, pale belly.
export const twoTone = (k, back, belly, type = 'skin', spots = belly, e = 0) => { const top = k.mat(type, back, spots, e), low = k.mat(type, belly, spots, e), mid = k.mat(type, mixColor(back, belly, 0.35), spots, e); return (a) => { const c = Math.cos(a * TAU); return c < -0.45 ? low : c < 0 ? mid : top; }; };
// Profile [[z,y],...] pushed along x through sections [x, side scale, up scale, lift].
export function hull(k, outline, secs, m, cap = m) {
  const pts = secs.map(([x, sz, sy, dy = 0]) => outline.map(([z, y]) => [x, y * sy + dy, z * sz])), n = outline.length;
  for (let j = 0; j + 1 < pts.length; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; k.poly([pts[j][i], pts[j + 1][i], pts[j + 1][q], pts[j][q]], typeof m === 'function' ? m(i, j) : m); }
  if (cap) { k.poly(pts[0], cap); k.poly(pts[pts.length - 1], cap); }
}
// Flat panel facing the viewer (+z).
export const pane = (k, x, y, z, w, h, m) => k.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], m);
export function wheel(k, x, y, z, r, w, m, hub, n = 8) { k.push(); k.translate(x, y, z - w / 2); k.rotateX(HALF); k.cyl(0, 0, 0, r, r, w, n, m); k.cyl(0, -0.02, 0, r * 0.5, r * 0.5, w + 0.04, 6, hub || m); k.pop(); }
// Row of lit windows with the odd passenger behind the glass.
export function windows(k, r, x0, x1, y, z, w, h, gap, c, { e = 0.22, on = 0.92, people = 0.35 } = {}) {
  const n = Math.max(1, Math.floor((x1 - x0 + gap) / (w + gap))), step = (x1 - x0 - w) / Math.max(1, n - 1), dark = k.mat('matte', 0x0b0c14), off = k.mat('metal', 0x1d2233);
  for (let i = 0; i < n; i++) {
    const x = x0 + w / 2 + i * step, live = r.chance(on);
    pane(k, x, y, z, w, h, live ? lit(k, shade(c, r.range(0.75, 1.05)), e) : off);
    if (live && r.chance(people)) { const q = x + w * r.range(-0.25, 0.25), t = h * r.range(0.45, 0.62); pane(k, q, y, z + 0.015, 0.42, t * 0.62, dark); pane(k, q, y + t * 0.6, z + 0.015, 0.24, 0.27, dark); }
  }
}
export const sync = (list, h) => { list[list.length - 1].h = h; };
// Small figure: hips at the origin, about 0.9 m tall above them.
export function person(k, m, { lean = 0, skin = 0xb98a6c, hat, arms, legs } = {}) {
  k.push(); k.rotateZ(-lean); loft(k, [[0, -0.05, 0, 0.12, 0.16], [0, 0.2, 0, 0.15, 0.2], [0, 0.45, 0, 0.14, 0.22], [0, 0.55, 0, 0.05, 0.07]], m, 6);
  k.sphere(0, 0.72, 0, 0.13, k.mat('matte', tint(k, skin, 0.3)), { ry: 0.16, n: 6, rows: 5 });
  if (hat) { k.cyl(0, 0.8, 0, 0.24, 0.24, 0.03, 8, hat); k.cyl(0, 0.82, 0, 0.13, 0.12, 0.13, 7, hat); }
  if (arms) for (const s of [1, -1]) k.tube([[0, 0.46, s * 0.2], [arms[0] * 0.5, 0.46 + arms[1] * 0.5 - 0.1, s * 0.25], [arms[0], 0.46 + arms[1], s * 0.12]], 0.05, m, 4);
  k.pop();
  if (legs) for (const s of [1, -1]) k.tube([[0, 0, s * 0.09], legs[0].concat(s * 0.1), legs[1].concat(s * 0.1)], 0.07, k.mat('matte', 0x1b1d29), 4, 0.05);
}
export const beam = (k, x, y, z, len = 15, c = 0xffe6b8, strength = 0.32) => k.ray(x, y, z, [1, -0.055, 0], len, 0.1, len * 0.11, c, { strength });

const wet0 = (o) => o.surface === 'water' || o.surface === 'lava' || o.layout === 'mirror';
// Lays rails, road or a path along the whole strip and returns where vehicles stand: { y, z }.
export function route(k, o, kind, { z, w = kind === 'rail' ? 4.4 : kind === 'road' ? 8.6 : 3, wire = false } = {}) {
  const { r, layout } = o, second = o.z < (layout === 'street' ? -20 : layout === 'rooftops' ? -44 : layout === 'skyisles' ? -48 : -32), x0 = -66, x1 = 326, L = x1 - x0, mid = 130;
  if (layout === 'street') {
    const q = z ?? (second ? -11.3 : o.z > -14 ? -10.2 : -18.4), rail = k.mat('metal', 0x8d95a8);
    if (kind === 'rail') for (const s of [-0.72, 0.72]) k.box(mid, 0.03, q + s, L, 0.05, 0.12, rail);
    if (wire) poles(k, o, 0, q - 2.6, 30, x0, x1);
    return { y: 0.06, z: q };
  }
  if (layout === 'rooftops') z = second ? -19 : -27.5; else { z ??= o.z; z = inView(o, z, wet0(o) ? o.level + 2 : o.height(130, z)) - (second ? 9 : 0) * (inView(o, z, wet0(o) ? o.level + 2 : o.height(130, z)) < z - 0.5); }
  const wet = o.surface === 'water' || o.surface === 'lava' || layout === 'mirror', H = [];
  let hi = -1e9; for (let x = x0; x <= x1; x += 6) { const h = Math.max(o.height(x, z), o.height(x, z + w / 2), o.height(x, z - w / 2)); H.push(h); hi = Math.max(hi, h); }
  let y;
  if (layout === 'rooftops') y = 31; else if (layout === 'skyisles') y = 9; else if (layout === 'mirror') y = 0.22;
  else if (wet) y = Math.min(o.level + 8, Math.max(hi + 0.7, o.level + (['lake', 'swamp', 'floes', 'terraces'].includes(layout) && r.chance(0.65) ? 0.55 : r.range(3, 5.2))));
  else y = Math.min(hi + 0.45, H.reduce((a, b) => a + b) / H.length + 4);
  const low = layout === 'mirror' || (wet && y - o.level < 1.2), style = r.pick(['stone', 'steel', 'column']), rock = k.mat('rock', tint(k, 0x4a4650, 0.45));
  const stone = k.mat('stone', tint(k, 0x767284, 0.3)), steel = k.mat('metal', tint(k, r.pick([0x4e5668, 0x5c3f3f, 0x3d5654]))), deckM = kind === 'rail' ? k.mat(style === 'stone' ? 'stone' : 'metal', tint(k, 0x5d5e6e, 0.25)) : k.mat('stone', tint(k, 0x50525f, 0.2));
  const thick = low ? 0.3 : 0.7;
  if (!(layout === 'mirror' && kind === 'rail')) k.box(mid, y - thick, z, L, thick, w, deckM);
  const step = low ? 9 : 14;
  for (let x = x0 + step / 2; x < x1; x += step) {
    const g = layout === 'skyisles' ? -22 : Math.min(o.height(x, z), o.height(x, z + 2)), gap = y - thick - g;
    if (layout === 'mirror') { if (kind !== 'rail') k.box(x, -0.5, z, 0.7, 0.6, w * 0.8, deckM); continue; }
    if (gap < 0.05) continue;
    if (!wet && layout !== 'rooftops' && layout !== 'skyisles' && gap < 3.4) { k.frustum(x, g - 1, z, step + 0.4, w + (gap + 1) * 2.8, step + 0.4, w * 0.96, gap + 1.02, rock); continue; }
    if (low) { for (const s of [-1, 1]) k.cyl(x, g, z + s * w * 0.36, 0.22, 0.2, gap, 5, k.mat('wood', tint(k, 0x54443c))); continue; }
    if (style === 'stone' && gap > 2.4) { k.arch(x, g, z, step - 3, gap - 0.5, w * 0.8, 1.5, stone, 7); k.box(x + step / 2, g, z, 2.6, gap, w * 0.86, stone); }
    else if (style === 'steel') { for (const s of [-1, 1]) { k.strut([x, g, z + s * w * 0.55], [x, y - thick, z + s * w * 0.32], 0.2, steel); k.strut([x, y - thick, z + s * w * 0.4], [x + step / 2, y - thick - Math.min(2.4, gap * 0.4), z + s * w * 0.4], 0.12, steel); k.strut([x + step, y - thick, z + s * w * 0.4], [x + step / 2, y - thick - Math.min(2.4, gap * 0.4), z + s * w * 0.4], 0.12, steel); } k.strut([x, g + gap * 0.3, z - w * 0.5], [x, g + gap * 0.8, z + w * 0.4], 0.12, steel); }
    else { k.frustum(x, y - thick - 1, z, 1.4, w * 0.4, 1.8, w * 0.9, 1, stone); k.cyl(x, g, z, 0.95, 0.8, gap - 0.9, 8, stone); }
  }
  if (kind === 'rail') {
    const wood = k.mat('wood', tint(k, 0x55463e)), rail = k.mat('metal', 0x9aa2b6), yy = y + 0.12;
    if (layout !== 'mirror') k.frustum(mid, y, z, L, 3.6, L, 2.8, 0.14, k.mat('rock', tint(k, 0x5a5660, 0.3)));
    for (let x = x0; x < x1; x += 2) { k.poly([[x, yy + 0.03, z + 1.25], [x + 0.36, yy + 0.03, z + 1.25], [x + 0.36, yy + 0.03, z - 1.25], [x, yy + 0.03, z - 1.25]], wood); pane(k, x + 0.18, yy - 0.14, z + 1.25, 0.36, 0.17, wood); }
    for (const s of [-0.72, 0.72]) k.box(mid, yy + 0.03, z + s, L, 0.13, 0.1, rail);
    for (let i = 0; i < 5; i++) { const x = x0 + 40 + i * 74 + r.range(-12, 12), c = r.pick([0xff4438, 0x49f0a0, 0xffb347]); k.strut([x, y - 0.1, z - 2.3], [x, y + 3.6, z - 2.3], 0.07, steel); k.box(x, y + 3.2, z - 2.3, 0.4, 0.9, 0.3, steel); k.glow(x, y + 3.7, z - 2.05, c, 0.9, r.chance(0.3) ? 'blink' : 'steady', 0.9); }
    if (wire) poles(k, o, y, z - 2.4, 30, x0, x1);
    return { y: yy + 0.16, z };
  }
  k.box(mid, y, z, L, 0.05, w - 0.6, k.mat('road', kind === 'road' ? 0x23262f : tint(k, 0x6a5c50, 0.3)));
  if (kind === 'road') {
    const paint = k.mat('matte', 0xb9b7a8), guard = k.mat('metal', tint(k, 0x7b8190)), c = r.pick([0xffc27a, 0xffd9a0, k.pal.accent2]);
    for (let x = x0; x < x1; x += 7) k.box(x, y + 0.05, z, 2.8, 0.015, 0.16, paint);
    for (const s of [-1, 1]) { k.box(mid, y + 0.45, z + s * (w / 2 - 0.12), L, 0.28, 0.08, guard); for (let x = x0; x < x1; x += 7) k.box(x, y, z + s * (w / 2 - 0.12), 0.12, 0.6, 0.12, guard); }
    for (let x = x0 + r.range(4, 24), i = 0; x < x1; x += 34, i++) { k.strut([x, y, z - w / 2], [x, y + 6.4, z - w / 2], 0.09, guard); k.strut([x, y + 6.4, z - w / 2], [x, y + 6.8, z - w / 2 + 1.7], 0.07, guard); k.box(x, y + 6.7, z - w / 2 + 1.8, 0.3, 0.1, 0.8, lit(k, c, 0.6)); k.lamp(x, y + 6.5, z - w / 2 + 1.9, c, 1, 13); }
  } else for (let x = x0 + 9; x < x1; x += 22) { k.box(x, y, z - w / 2 + 0.2, 0.12, 0.8, 0.12, steel); k.glow(x, y + 0.95, z - w / 2 + 0.2, k.pal.window, 0.8, 'candle', 0.6); }
  return { y: y + 0.06, z };
}
function poles(k, o, y, z, gap, x0, x1) {
  const m = k.mat('metal', tint(k, 0x4c5362)); let last = null;
  for (let x = x0 + 5; x < x1; x += gap) { k.strut([x, y, z], [x, y + 7.1, z], 0.1, m); k.strut([x, y + 6.2, z], [x, y + 5.7, z + 2.6], 0.05, m); k.strut([x, y + 7, z], [x, y + 6.7, z + 2.6], 0.05, m); if (last !== null) { k.cable([last, y + 5.7, z + 2.5], [x, y + 5.7, z + 2.5], 0.05, 0.025, m, 2); k.cable([last, y + 6.7, z + 2.5], [x, y + 6.7, z + 2.5], 0.7, 0.025, m, 6); } last = x; }
}
export { mixColor, shade };
