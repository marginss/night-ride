// Shared building blocks for the nature pack: foliage, wood, rock and placement helpers.
import { mixColor, shade, noise2 } from '../kit.js';

export const TAU = Math.PI * 2;
export const ALL = ['coast', 'lake', 'valley', 'street', 'rooftops', 'canyon', 'dunes', 'alpine', 'forest', 'swamp', 'undersea', 'skyisles', 'crater', 'mirror', 'lavafield', 'floes', 'terraces'];
export const only = (...l) => ({ layouts: l, not: ALL.filter((x) => !l.includes(x)) });
export const NOPLANT = ['undersea', 'crater', 'mirror', 'lavafield', 'floes', 'rooftops'];
export const never = (...l) => ({ not: [...new Set([...NOPLANT, ...l])] });

export const tint = (k, c, t = 0.2) => mixColor(c, k.pal.ground, t);
export const rich = (o) => o.role !== 'scatter';
// Scattered things right in front of the lens get a finer build than the far ones.
export const close = (o) => o.role === 'scatter' && o.z > -27;

// Street trees belong on the far kerb, not in the traffic.
export function curb(k, o, s = 0.7) {
  if (o.role !== 'scatter' || o.layout !== 'street') return;
  k.m[11] = -24.6; k.m[7] = 0.25; k.scale(s);
}
// Undo the random turn so the object faces the viewer again.
export function unspin(k) { k.rotateY(-Math.atan2(k.m[2], k.m[0])); }
// Floating things stay on top when the ground is higher than the water.
export function surface(k, o) { if (o.role !== 'near') { const g = o.height(o.x, o.z); if (g > o.y) k.m[7] = g; } }
// Local ground offset under a point, for wide things on slopes (only right when the object is not turned much).
export function drop(k, o, x, z) { const p = k.point(x, 0, z); return Math.max(-6, Math.min(6, (o.height(p[0], p[2]) - p[1]) / k.size())); }

// Three tones of one leaf colour: shadow, body, sunlit tip.
// In snow a tree without needles carries frost instead of summer leaves.
export function leafTones(k, c, sway = 0.15, t = 0.18, needles = false) {
  if (k.snowy && !needles) c = mixColor(c, 0xa8a4a8, 0.8);
  const b = tint(k, c, t);
  return [k.mat('leaf', shade(b, 0.5), shade(b, 0.8), 0.5, sway), k.mat('leaf', b, shade(b, 1.5), 0.5, sway), k.mat('leaf', shade(b, 1.45), shade(b, 2), 0.5, sway)];
}

// Soft lump of foliage with shared vertices; dark belly, bright top. 20 vertices at the default size.
export function puff(k, x, y, z, r, [lo, mid, hi], { ry = r * 0.78, n = 6, rows = 4, jag = 0.22 } = {}) {
  const q = k.r() * 6, ids = [], c = k.vert(x, y - ry * 0.8, z, 0, -1, 0, 0, 0, lo);
  for (let j = 1; j < rows; j++) {
    const t = (j / rows) * Math.PI, sy = -Math.cos(t), sr = Math.sin(t), row = [], m = sy < -0.3 ? lo : sy > 0.4 ? hi : mid;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q + j * 0.5, f = 1 - jag + 2 * jag * k.r(), cx = Math.cos(a) * sr, cz = Math.sin(a) * sr; row.push(k.vert(x + cx * r * f, y + sy * ry * f, z + cz * r * f, cx, sy * 1.1 + 0.15, cz, cx * r, sy * r, m)); }
    ids.push(row);
  }
  const t = k.vert(x, y + ry, z, 0, 1, 0, 0, r, hi);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.face(c, ids[0][j], ids[0][i]); k.face(t, ids[rows - 2][i], ids[rows - 2][j]); for (let a = 0; a + 1 < rows - 1; a++) { k.face(ids[a][i], ids[a][j], ids[a + 1][j]); k.face(ids[a][i], ids[a + 1][j], ids[a + 1][i]); } }
}

// Loose leaf sprays around a lump so the outline breaks up. 3 vertices each.
export function sprays(k, x, y, z, r, ry, count, size, [lo, mid, hi], { up = 0.15, droop = 0 } = {}) {
  const { r: R } = k;
  for (let i = 0; i < count; i++) {
    const a = R() * TAU, sy = Math.max(-0.9, Math.min(1, R() * 2 - 1 + up)), sr = Math.sqrt(1 - sy * sy), dx = Math.cos(a) * sr, dz = Math.sin(a) * sr * 0.9, s = size * (0.6 + 0.8 * R());
    const px = x + dx * r * 0.86, py = y + sy * ry * 0.86, pz = z + dz * r * 0.86, b = R() * TAU, ox = Math.cos(b) * s * 0.55, oy = Math.sin(b) * s * 0.55, m = sy < -0.25 ? lo : sy > 0.35 ? hi : mid;
    leafTri(k, [px - ox, py - oy, pz], [px + ox, py + oy, pz + ox * 0.5], [px + dx * s, py + (sy * 0.7 - droop) * s, pz + dz * s], [dx, sy + 0.25, dz], m);
  }
}
export function leafTri(k, a, b, c, n, m, sa = 1, sc = 1) {
  const i = k.vert(...a, ...n, 0, 0, m, sa), j = k.vert(...b, ...n, 1, 0, m, sa), l = k.vert(...c, ...n, 0.5, 1, m, sc); k.face(i, j, l);
}

// Blade or ribbon along points, tapering; sway grows towards the tip. dir = width direction.
export function ribbon(k, pts, w0, w1, m, { sway = 1, sway0 = 0, dir = [1, 0, 0], n = [0, 0.35, 1], mid = 0 } = {}) {
  let p = null; const L = pts.length - 1;
  pts.forEach((q, i) => {
    const t = i / L, w = (w0 + (w1 - w0) * t + mid * Math.sin(t * Math.PI)) / 2, s = sway0 + (sway - sway0) * t;
    if (i === L && w < 0.012) { const c = k.vert(...q, ...n, 0.5, t, m, s); if (p) k.face(p[0], p[1], c); return; }
    const a = k.vert(q[0] - dir[0] * w, q[1] - dir[1] * w, q[2] - dir[2] * w, ...n, 0, t, m, s), b = k.vert(q[0] + dir[0] * w, q[1] + dir[1] * w, q[2] + dir[2] * w, ...n, 1, t, m, s);
    if (p) { k.face(p[0], p[1], b); k.face(p[0], b, a); } p = [a, b];
  });
}
// Single grass blade: 3 vertices.
export function blade(k, x, z, h, w, lean, m, y = 0) {
  const a = k.r() * TAU, c = Math.cos(a) * w * 0.5, s = Math.sin(a) * w * 0.5, b = k.r() * TAU, nz = 0.8;
  leafTri(k, [x - c, y, z - s], [x + c, y, z + s], [x + Math.cos(b) * lean, y + h, z + Math.sin(b) * lean], [Math.cos(b) * 0.4, 0.7, nz], m, 0, 1);
}

// Gnarled branching wood. Returns the twig ends as [x, y, z, level].
export function limbs(k, p, d, len, rad, depth, m, { split = 2, spread = 0.7, lift = 0.15, shrink = 0.72, sides = 5, bend = 0.25, min = 0.03, segs = 3 } = {}, out = []) {
  const R = k.r, pts = [p]; let q = p, v = d.slice();
  for (let i = 0; i < segs; i++) {
    v = norm([v[0] + (R() - 0.5) * bend * 2, v[1] + (R() - 0.5) * bend + lift * 0.4, v[2] + (R() - 0.5) * bend * 2]);
    q = [q[0] + v[0] * len / segs, q[1] + v[1] * len / segs, q[2] + v[2] * len / segs]; pts.push(q);
  }
  const r1 = Math.max(min, rad * 0.66); k.tube(pts, rad, m, sides, depth ? r1 : min);
  if (!depth) { out.push([...q, 0]); return out; }
  const n = split + (R() < 0.35 ? 1 : 0), a0 = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + (R() - 0.5) * 0.7, s = spread * (0.6 + 0.7 * R()), side = perp(v, a);
    limbs(k, q, norm([v[0] + side[0] * s, v[1] + side[1] * s + lift, v[2] + side[2] * s]), len * shrink * (0.8 + 0.4 * R()), r1, depth - 1, m, { split, spread, lift, shrink, sides: Math.max(3, sides - 1), bend, min, segs: Math.max(2, segs - (depth < 2 ? 1 : 0)) }, out);
  }
  if (depth >= 1) out.push([...q, depth]);
  return out;
}
export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export function perp(v, a) {
  const u = Math.abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = norm([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]);
  const t = [v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]], c = Math.cos(a), q = Math.sin(a);
  return [s[0] * c + t[0] * q, s[1] * c + t[1] * q, s[2] * c + t[2] * q];
}

// Faceted rock with a flat-ish base. (n, rows) = (6, 4) costs 108 vertices, (5, 3) costs 60.
export function rock(k, x, y, z, rx, ry, rz, m, { n = 7, rows = 5, jag = 0.24, top = m, sink = 0.3 } = {}) {
  const ids = [], ph = k.r() * 6, q = k.r() * 50;
  for (let j = 0; j <= rows; j++) {
    const t = (j / rows) * Math.PI, sy = -Math.cos(t), sr = Math.pow(Math.sin(t), 0.75), row = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + ph + (j % 2) * 0.35, f = 1 - jag + 2 * jag * noise2(Math.cos(a) * 1.7 + q, sy * 1.6 + Math.sin(a) * 1.7 + q); row.push([x + Math.cos(a) * sr * rx * f, y + Math.max(-ry * sink, sy * ry * f), z + Math.sin(a) * sr * rz * f]); }
    ids.push(row);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const e = (i + 1) % n, M = j >= rows - 1 ? top : m, a = ids[j][i], b = ids[j][e], c = ids[j + 1][e], d = ids[j + 1][i];
    if (j > 0) k.poly([a, b, c], M); if (j < rows - 1) k.poly([a, c, d], M);
  }
}

// Pointed prism, leaning along dir. 6 sides cost 42 vertices.
export function shard(k, p, dir, len, rad, m, { n = 6, tip = 0.28, flat = 0.75, base = 0.8 } = {}) {
  const d = norm(dir), a = perp(d, 0), b = perp(d, Math.PI / 2), ph = k.r() * TAU, body = len * (1 - tip), off = (k.r() - 0.5) * rad;
  const at = (i, r, h) => { const t = ph + (i / n) * TAU, c = Math.cos(t) * r, s = Math.sin(t) * r * flat; return [p[0] + a[0] * c + b[0] * s + d[0] * h, p[1] + a[1] * c + b[1] * s + d[1] * h, p[2] + a[2] * c + b[2] * s + d[2] * h]; };
  const T = [p[0] + d[0] * len + a[0] * off, p[1] + d[1] * len + a[1] * off, p[2] + d[2] * len + a[2] * off];
  for (let i = 0; i < n; i++) { const h = body * (0.9 + 0.1 * Math.cos(i * 2)), h2 = body * (0.9 + 0.1 * Math.cos(((i + 1) % n) * 2)); k.poly([at(i, rad * base, 0), at(i + 1, rad * base, 0), at(i + 1, rad, h2), at(i, rad, h)], m); k.poly([at(i, rad, h), at(i + 1, rad, h2), T], m); }
}

// Small flame: crossed tongues that lick upwards.
export function flames(k, x, y, z, s, n = 5) {
  const R = k.r, hot = k.mat('glow', 0xffd27a, 0xffd27a, 0.75), red = k.mat('glow', 0xff6a24, 0xff6a24, 0.6);
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = R() * 0.32 * s, h = s * (0.8 + 0.8 * R()), w = s * 0.34, in1 = i % 2;
    k.at(x + Math.cos(a) * d, y, z + Math.sin(a) * d, 0, 1, () => k.actor([{ swing: [0, 0, 1], amp: 0.16, speed: 5 + R() * 4, phase: R() * 6 }, { pulse: 0.16, speed: 6 + R() * 5, phase: R() * 6 }], () => {
      const m = in1 ? hot : red, H = in1 ? h * 0.7 : h; for (const t of [0, 1.57]) { const c = Math.cos(t), q = Math.sin(t); k.poly([[-w * c, 0.1 * s, -w * q], [0, 0, 0], [w * c, 0.1 * s, w * q], [w * 0.7 * c, H * 0.45, w * 0.7 * q], [0, H, 0], [-w * 0.7 * c, H * 0.45, -w * 0.7 * q]], m); }
    }));
  }
}

// Fireflies drifting around a point.
export function fireflies(k, x, y, z, w, h, d, n, color = 0xd8ff8a, size = 0.35) {
  const R = k.r;
  for (let i = 0; i < n; i += 4) k.at(x, y, z, 0, 1, () => k.actor([{ orbit: [0.5 + R(), 0.35, 0.8], speed: 0.4 + 0.5 * R(), phase: R() * 6 }], () => { for (let j = i; j < Math.min(n, i + 4); j++) k.glow((R() - 0.5) * w, R() * h, (R() - 0.5) * d, color, size * (0.8 + 0.5 * R()), 'breathe', 0.9); }));
}

export function lantern(k, x, y, z, color, s = 1, drop = 0.8) {
  k.strut([x, y, z], [x, y - drop, z], 0.03, k.mat('matte', 0x1c1a22), 3);
  k.at(x, y - drop, z, 0, 1, () => k.actor([{ swing: [0, 0, 1], amp: 0.1, speed: 1 + k.r(), phase: k.r() * 6 }], () => {
    k.sphere(0, -0.45 * s, 0, 0.42 * s, k.mat('glow', color, color, 0.5), { ry: 0.48 * s, n: 8, rows: 5 }); k.cyl(0, -0.08 * s, 0, 0.18 * s, 0.18 * s, 0.1 * s, 6, k.mat('matte', 0x2a2024)); k.glow(0, -0.45 * s, 0, color, 1.6 * s, 'candle', 0.8);
  }));
}

// Low foreground things are lifted so they peek into the bottom of the frame whatever the camera height.
const VIEW = { coast: [7.5, 6, 0.035, 46], lake: [6, 4, 0.06, 46], valley: [6.5, 4, 0.03, 46], street: [4.2, 2, 0.12, 56], canyon: [9, 0, 0.1, 46], dunes: [8, 4, 0.03, 46], alpine: [16, 4, 0.08, 46], forest: [4.4, 2, 0.09, 52], swamp: [3.6, 2, 0.09, 50], undersea: [13, 4, 0.03, 46], crater: [8, 4, 0.06, 46], mirror: [5.5, 4, 0.07, 46], lavafield: [10, 4, 0.05, 46], floes: [6.5, 4, 0.05, 46], terraces: [9, 4, 0.08, 46] };
export function foreground(k, o, peek = 0) {
  const v = VIEW[o.layout]; if (o.role !== 'near' || !v) return;
  const y = (o.frame ? o.frame.bottom : v[0] - (v[1] - o.z) * Math.tan((v[3] * Math.PI) / 360 - v[2])) - 0.5 + peek; if (y > k.m[7]) k.m[7] = y;
}
// Local height of the upper frame edge at this depth, so hanging things can start well above it.
export function ceiling(k, o) {
  const v = VIEW[o.layout] || VIEW.valley, y = o.frame ? o.frame.top : v[0] + (v[1] - o.z) * Math.tan((v[3] * Math.PI) / 360 + v[2]);
  return (y - k.m[7]) / k.size();
}
