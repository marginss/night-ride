// Soft solids for the wonders pack: distance-field sculpting plus small props shared by the landmarks.
import { mixColor, shade, rgb } from '../kit.js';

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], lerp: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  len: (a) => Math.hypot(...a), norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); },
};

// A clay model: add shapes, blend them (b = blend radius), carve others away. pair = mirrored in x.
export class Clay {
  constructor() { this.ops = []; }
  _op(d, b, cut, pair) { this.ops.push({ d, b: b || 1e-4, cut, pair }); return this; }
  ball(c, r, { b = 0.05, cut = false, pair = false, rx = 0, ry = 0, rz = 0 } = {}) {
    const [a, e, g] = typeof r === 'number' ? [r, r, r] : r, turned = rx || ry || rz;
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), low = Math.min(a, e, g);
    return this._op((x, y, z) => {
      x -= c[0]; y -= c[1]; z -= c[2];
      if (turned) { let t = x * cz + y * sz; y = y * cz - x * sz; x = t; t = x * cy - z * sy; z = x * sy + z * cy; x = t; t = y * cx + z * sx; z = z * cx - y * sx; y = t; }
      const p = x / a, q = y / e, s = z / g, k0 = Math.sqrt(p * p + q * q + s * s), k1 = Math.sqrt((p / a) ** 2 + (q / e) ** 2 + (s / g) ** 2);
      return k1 < 1e-6 ? -low : (k0 * (k0 - 1)) / k1;
    }, b, cut, pair);
  }
  limb(p, q, r0, r1 = r0, { b = 0.05, cut = false, pair = false, flat = 1 } = {}) { // flat < 1 squashes the section in z
    const vx = q[0] - p[0], vy = q[1] - p[1], vz = (q[2] - p[2]) / flat, vv = vx * vx + vy * vy + vz * vz || 1;
    return this._op((x, y, z) => {
      x -= p[0]; y -= p[1]; z = (z - p[2]) / flat;
      const t = Math.min(1, Math.max(0, (x * vx + y * vy + z * vz) / vv));
      return (Math.sqrt((x - vx * t) ** 2 + (y - vy * t) ** 2 + (z - vz * t) ** 2) - (r0 + (r1 - r0) * t)) * (flat < 1 ? 0.5 + 0.5 * flat : 1);
    }, b, cut, pair);
  }
  chain(pts, r0, r1 = r0, opt = {}) { const n = pts.length - 1; for (let i = 0; i < n; i++) this.limb(pts[i], pts[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, opt); return this; }
  block(c, h, round = 0.02, { b = 0.05, cut = false, pair = false } = {}) {
    return this._op((x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + round, e = Math.abs(y - c[1]) - h[1] + round, g = Math.abs(z - c[2]) - h[2] + round; return Math.hypot(Math.max(a, 0), Math.max(e, 0), Math.max(g, 0)) + Math.min(0, Math.max(a, e, g)) - round; }, b, cut, pair);
  }
  form(d, opt = {}) { return this._op(d, opt.b, opt.cut, opt.pair); }
  dist() {
    const ops = this.ops, n = ops.length;
    return (x, y, z) => {
      let v = 1e3; const ax = Math.abs(x);
      for (let i = 0; i < n; i++) {
        const o = ops[i], d = o.d(o.pair ? ax : x, y, z), b = o.b;
        if (o.cut) { const h = Math.max(b - Math.abs(v + d), 0) / b; v = Math.max(v, -d) + h * h * b * 0.25; }
        else { const h = Math.max(b - Math.abs(v - d), 0) / b; v = Math.min(v, d) - h * h * b * 0.25; }
      }
      return v;
    };
  }
  // Meshes the model inside [lo, hi]. Creases are darkened; paint(x,y,z,color,n) may return another colour.
  mesh(k, lo, hi, cell, m, { crease = 0.7, paint = null, reach = cell * 3 } = {}) {
    const f = this.dist(), B = 4, N = [0, 1, 2].map((i) => Math.ceil(Math.ceil((hi[i] - lo[i]) / cell + 1) / B) * B), [X, Y, Z] = N;
    const g = new Float32Array(X * Y * Z), at = (i, j, l) => i + X * (j + Y * l), R = B * cell * 0.87 * 1.35;
    for (let c = 0; c < Z; c += B) for (let b = 0; b < Y; b += B) for (let a = 0; a < X; a += B) {
      const h = (B - 1) / 2, d = f(lo[0] + (a + h) * cell, lo[1] + (b + h) * cell, lo[2] + (c + h) * cell), far = Math.abs(d) > R;
      for (let l = c; l < c + B; l++) for (let j = b; j < b + B; j++) for (let i = a; i < a + B; i++) g[at(i, j, l)] = far ? d : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + l * cell);
    }
    const ids = new Int32Array(X * Y * Z).fill(-1), e = cell * 0.4, base = rgb(m.a);
    for (let l = 0; l + 1 < Z; l++) for (let j = 0; j + 1 < Y; j++) for (let i = 0; i + 1 < X; i++) {
      const v = [g[at(i, j, l)], g[at(i + 1, j, l)], g[at(i, j + 1, l)], g[at(i + 1, j + 1, l)], g[at(i, j, l + 1)], g[at(i + 1, j, l + 1)], g[at(i, j + 1, l + 1)], g[at(i + 1, j + 1, l + 1)]];
      let s = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) s++;
      if (!s || s === 8) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (const [p, q] of EDGES) if (v[p] < 0 !== v[q] < 0) { const t = v[p] / (v[p] - v[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; }
      x = lo[0] + (i + x / n) * cell; y = lo[1] + (j + y / n) * cell; z = lo[2] + (l + z / n) * cell;
      const nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), w = Math.hypot(nx, ny, nz) || 1, u = [nx / w, ny / w, nz / w];
      const o = Math.max(0, Math.min(1, f(x + u[0] * reach, y + u[1] * reach, z + u[2] * reach) / reach)), q = 1 - crease * (1 - o);
      let col = base, mm = m; if (paint) { const c = paint(x, y, z, base, u); if (c && c.t !== undefined) { mm = c; col = c.a; } else if (c) col = rgb(c); }
      ids[at(i, j, l)] = k.vert(x, y, z, u[0], u[1], u[2], x + z * 0.6, y, { ...mm, a: [col[0] * q, col[1] * q, col[2] * q] });
    }
    for (let l = 1; l + 1 < Z; l++) for (let j = 1; j + 1 < Y; j++) for (let i = 1; i + 1 < X; i++) {
      const s = g[at(i, j, l)] < 0;
      const quad = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) { k.face(a, b, c); k.face(a, c, d); } };
      if (s !== g[at(i + 1, j, l)] < 0) quad(ids[at(i, j, l)], ids[at(i, j - 1, l)], ids[at(i, j - 1, l - 1)], ids[at(i, j, l - 1)]);
      if (s !== g[at(i, j + 1, l)] < 0) quad(ids[at(i, j, l)], ids[at(i - 1, j, l)], ids[at(i - 1, j, l - 1)], ids[at(i, j, l - 1)]);
      if (s !== g[at(i, j, l + 1)] < 0) quad(ids[at(i, j, l)], ids[at(i - 1, j, l)], ids[at(i - 1, j - 1, l)], ids[at(i, j - 1, l)]);
    }
    return f;
  }
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// First surface point along a ray, or null. Used to lay cracks, moss and jewels on sculptures.
export function hit(f, p, d, far = 6) {
  let t = 0; for (let i = 0; i < 90 && t < far; i++) { const v = f(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t); if (v < 0.004) return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; t += Math.max(0.004, v * 0.7); }
  return null;
}
// Wandering line on the front of a sculpture: [[x,y],...] projected from +z.
export function trace(f, pts, z = 3, lift = 0) { return pts.map(([x, y]) => hit(f, [x, y, z], [0, 0, -1])).filter(Boolean).map((p) => [p[0], p[1], p[2] + lift]); }
export function crackPath(r, x, y, dx, dy, n = 7, j = 0.5) { const out = [[x, y]]; for (let i = 0; i < n; i++) { x += dx + r.range(-j, j) * (Math.abs(dy) + Math.abs(dx)); y += dy + r.range(-j, j) * (Math.abs(dx) + Math.abs(dy)); out.push([x, y]); } return out; }

// A human head about 2 units tall facing +z, eyes closed, origin between the ears.
export function head(c = new Clay(), { eyes = true, ears = true, neck = true, jaw = 1, lips = 1 } = {}) {
  const P = { pair: true };
  c.ball([0, 0.25, -0.15], [0.7, 0.8, 0.84]).ball([0, -0.33, 0.12], [0.54 * jaw, 0.68, 0.56], { b: 0.22 });
  c.ball([0, -0.88, 0.44], [0.17, 0.13, 0.15], { b: 0.2 }).ball([0.37, -0.16, 0.42], [0.17, 0.15, 0.16], { ...P, b: 0.18 });
  c.ball([0.27, 0.05, 0.78], [0.19, 0.13, 0.16], { ...P, b: 0.12, cut: true });
  c.limb([0.1, 0.2, 0.66], [0.44, 0.18, 0.5], 0.06, 0.05, { ...P, b: 0.1 });
  if (eyes) c.ball([0.265, 0.035, 0.52], [0.15, 0.105, 0.13], { ...P, b: 0.02 }).chain([[0.12, 0.0, 0.66], [0.26, -0.035, 0.665], [0.4, 0.005, 0.57]], 0.014, 0.014, { ...P, b: 0.012, cut: true });
  c.limb([0, 0.2, 0.66], [0, -0.2, 0.86], 0.05, 0.075, { b: 0.07 }).ball([0, -0.22, 0.86], [0.085, 0.075, 0.09], { b: 0.05 });
  c.ball([0.095, -0.25, 0.76], [0.062, 0.055, 0.085], { ...P, b: 0.04 }).ball([0.05, -0.31, 0.82], [0.032, 0.025, 0.04], { ...P, b: 0.02, cut: true });
  c.ball([0, -0.5, 0.56], [0.24, 0.16, 0.2], { b: 0.1 });
  c.limb([0.035, -0.462, 0.765], [0.2, -0.505, 0.63], 0.038 * lips, 0.016, { ...P, b: 0.03 }).limb([0, -0.57, 0.745], [0.16, -0.535, 0.65], 0.05 * lips, 0.02, { ...P, b: 0.03 });
  c.limb([0, -0.512, 0.81], [0.22, -0.516, 0.64], 0.02, 0.012, { ...P, b: 0.02, cut: true });
  if (ears) c.ball([0.71, -0.04, -0.06], [0.055, 0.2, 0.12], { ...P, b: 0.05, ry: -0.35 }).ball([0.77, 0.0, -0.02], [0.03, 0.1, 0.06], { ...P, b: 0.03, cut: true });
  if (neck) c.limb([0, -0.5, -0.2], [0, -1.6, -0.3], 0.36, 0.42, { b: 0.14 });
  return c;
}

// Long robe falling from height h to the floor in heavy folds; w0 radius at the floor, w1 at the shoulders.
export function robe(c, h, w0, w1, { folds = 9, deep = 0.09, q = 0, flat = 0.8, flare = 1.6, x0 = 0, b = 0.05 } = {}) {
  return c.form((x, y, z) => {
    x -= x0; const t = Math.min(1, Math.max(0, y / h)), u = 1 - t, a = Math.atan2(z / flat, x), R = w1 + (w0 - w1) * Math.pow(u, flare);
    const w = R * (1 + deep * (0.25 + u) * (Math.sin(a * folds + q + 1.7 * t) * 0.6 + Math.sin(a * (folds * 2 + 1) - q * 2 + 2.4 * t) * 0.35));
    return Math.max((Math.hypot(x, z / flat) - w) * 0.62, y - h, -y);
  }, { b });
}
export const body = (k, c, t = 0.2) => mixColor(c, k.pal.ground, t);
export const bright = (k, c, e = 0.5) => k.mat('glow', c, c, e);

// A small wanderer with a lantern, for scale.
export function person(k, x, y, z, h = 1.7, { ry = 0, coat = 0x2b2a38, lantern = 0xffc46a, light = false } = {}) {
  const c = k.mat('matte', body(k, coat, 0.15));
  k.at(x, y, z, ry, h / 1.7, () => {
    k.cyl(0, 0, 0, 0.36, 0.17, 1.35, 6, c); k.sphere(0, 1.52, 0, 0.17, k.mat('matte', 0x8a6a5c), { n: 6, rows: 4 }); k.cone(0, 1.52, 0, 0.24, 0.34, 6, c);
    if (lantern) { k.strut([0.12, 1.15, 0.05], [0.5, 1.05, 0.2], 0.06, c, 3); k.box(0.52, 0.72, 0.2, 0.16, 0.24, 0.16, bright(k, lantern, 0.8)); if (light) k.lamp(0.52, 0.85, 0.2, lantern, 0.7, 9, 'candle'); else k.glow(0.52, 0.85, 0.2, lantern, 1.1, 'candle', 0.8); }
  });
}
export function candle(k, x, y, z, s = 1, c = 0xffb45e) { k.cyl(x, y, z, 0.1 * s, 0.09 * s, 0.5 * s, 5, k.mat('matte', 0xd8c8a8)); k.cone(x, y + 0.5 * s, z, 0.07 * s, 0.26 * s, 4, bright(k, c, 1)); k.glow(x, y + 0.62 * s, z, c, 0.9 * s, 'candle', 0.8); }
// Tube whose section never twists, for thick strongly bent limbs.
export function sweep(k, pts, r, m, n = 6, r1 = r) {
  const N = pts.length, dir = (i) => V.norm(V.sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)])), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let d = dir(0), s = V.norm(cross(d, Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0])), v = 0, last = null;
  for (let i = 0; i < N; i++) {
    d = dir(i); const q = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = V.norm(V.sub(s, V.mul(d, q))); const u = cross(d, s), R = r + (r1 - r) * (i / (N - 1)), row = [], c = pts[i]; if (i) v += V.len(V.sub(c, pts[i - 1]));
    for (let j = 0; j <= n; j++) { const a = (j / n) * 6.28318, x = Math.cos(a), y = Math.sin(a), nx = s[0] * x + u[0] * y, ny = s[1] * x + u[1] * y, nz = s[2] * x + u[2] * y; row.push(k.vert(c[0] + nx * R, c[1] + ny * R, c[2] + nz * R, nx, ny, nz, (j / n) * 6.28 * r, v, m)); }
    if (last) for (let j = 0; j < n; j++) { k.face(last[j], last[j + 1], row[j + 1]); k.face(last[j], row[j + 1], row[j]); } last = row;
  }
}
// Steps climbing towards -z, first tread at z.
export function steps(k, x, y, z, w, n, rise, run, m) { for (let i = 0; i < n; i++) k.box(x, y, z - run * (i + 0.5), w, rise * (i + 1), run, m); }
export function cottage(k, x, y, z, s, { wall = 0x9a8f86, roof = 0x6a3a48, ry = 0, light = true } = {}) {
  k.at(x, y, z, ry, s, () => {
    k.box(0, 0, 0, 6, 3.4, 4.6, k.mat('cozy', body(k, wall), k.pal.window, 0.9)); k.gable(0, 3.4, 0, 6, 2.8, 4.6, k.mat('tile', body(k, roof, 0.15)), 0.5, k.mat('wood', body(k, wall)));
    k.box(1.7, 4.2, -0.5, 0.8, 2.8, 0.8, k.mat('brick', 0x7a5a50, 0x4a3a38)); k.box(-0.2, 0, 2.35, 1, 2, 0.12, k.mat('wood', 0x5a3a2a)); if (light) k.lamp(-1.2, 2.4, 2.9, k.pal.window, 0.9, 9, 'candle');
  });
}
// Bare branching tree; tip(p, dir, depth) is called at the end of every last twig.
export function branches(k, r, p, dir, len, rad, depth, m, tip, { spread = 0.75, lift = 0.15, split = 2, n = 5 } = {}) {
  const d = V.norm(dir), mid = V.add(V.add(p, V.mul(d, len * 0.5)), [r.range(-0.09, 0.09) * len, 0, r.range(-0.09, 0.09) * len]), end = V.add(p, V.mul(d, len));
  k.tube([p, mid, end], rad, m, Math.max(3, n), rad * 0.62);
  if (depth <= 0) { if (tip) tip(end, d, depth); return; }
  const c = split + (r.chance(0.35) ? 1 : 0), a0 = r() * 6.28;
  for (let i = 0; i < c; i++) {
    const a = a0 + (i / c) * 6.28 + r.range(-0.4, 0.4), s = spread * r.range(0.7, 1.2);
    branches(k, r, end, [d[0] + Math.cos(a) * s, d[1] * 0.8 + lift, d[2] + Math.sin(a) * s], len * r.range(0.66, 0.84), rad * 0.62, depth - 1, m, tip, { spread, lift, split, n: n - 1 });
  }
}
// Flat gear standing in the xy plane, centred at the origin.
export function gear(k, R, teeth, t, m, { spokes = 5, hub = 0.18, rim = 0.2, bore = null } = {}) {
  const inner = R * (1 - rim), n = teeth * 2;
  const ringPts = (q) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.28318) * q, Math.sin((i / n) * 6.28318) * q]);
  const O = ringPts(R), I = ringPts(inner);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.poly([[...I[i], t / 2], [...O[i], t / 2], [...O[j], t / 2], [...I[j], t / 2]], m); k.poly([[...O[i], t / 2], [...O[i], -t / 2], [...O[j], -t / 2], [...O[j], t / 2]], m); k.poly([[...I[i], t / 2], [...I[i], -t / 2], [...I[j], -t / 2], [...I[j], t / 2]], m);
    if (i % 2) continue;
    const w = (3.1416 / teeth) * 0.52, a = ((i + 0.5) / n) * 6.28318, H = R * 1 + Math.min(R * 0.16, (R * 4) / teeth), P = [[a - w, R * 0.98], [a + w, R * 0.98], [a + w * 0.62, H], [a - w * 0.62, H]].map(([b, q]) => [Math.cos(b) * q, Math.sin(b) * q]);
    k.poly(P.map((p) => [...p, t / 2]), m); for (let e = 1; e < 4; e++) k.poly([[...P[e], t / 2], [...P[e], -t / 2], [...P[(e + 1) % 4], -t / 2], [...P[(e + 1) % 4], t / 2]], m);
  }
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 6.28318; k.strut([0, 0, 0], [Math.cos(a) * inner * 1.02, Math.sin(a) * inner * 1.02, 0], R * 0.055, m, 4); }
  k.push(); k.rotateX(Math.PI / 2); k.cyl(0, -t * 0.8, 0, R * hub, R * hub, t * 1.6, 10, m, bore || m); k.pop();
}
export { mixColor, shade };
