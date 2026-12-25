// Mesh kit used by every artifact: primitives, lights, rays and moving parts.

export const MAT = {
  matte: 0, stone: 1, brick: 2, wood: 3, office: 4, cozy: 5, leaf: 6, glow: 7, metal: 8, neon: 9,
  falls: 10, lava: 11, crystal: 12, cloth: 13, tile: 14, rock: 15, snow: 16, holo: 17, screen: 18,
  glass: 19, grass: 20, road: 21, sand: 22, skin: 23, gold: 24, marble: 25, pond: 26, haze: 27,
};

// Light behaviours shared by lights, glows and rays.
export const MODE = { steady: 0, candle: 1, blink: 2, pulse: 3, strobe: 4, chase: 5, breathe: 6, faulty: 7 };

export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(a + (b - a + 1) * next());
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.sign = () => (next() < 0.5 ? -1 : 1);
  next.fork = () => rng(Math.floor(next() * 4294967296));
  return next;
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return h >>> 0;
}

export function rgb(c) {
  return typeof c === 'number' ? [(c >> 16) & 255, (c >> 8) & 255, c & 255] : c;
}
export function mixColor(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return [Math.round(x[0] + (y[0] - x[0]) * t), Math.round(x[1] + (y[1] - x[1]) * t), Math.round(x[2] + (y[2] - x[2]) * t)];
}
export function shade(c, f) {
  const v = rgb(c);
  return [Math.max(0, Math.min(255, Math.round(v[0] * f))), Math.max(0, Math.min(255, Math.round(v[1] * f))), Math.max(0, Math.min(255, Math.round(v[2] * f)))];
}

function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
  return s / n;
}

const STRIDE = 32;

// Math.hypot step for step, to the last bit, but without the slow call into the engine. Every vertex needs it.
export function hypot3(x, y, z) {
  const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), max = a > b ? (a > c ? a : c) : b > c ? b : c;
  if (max === 0) return 0;
  const p = x / max, q = y / max, r = z / max;
  const s1 = p * p, t2 = q * q, s2 = s1 + t2, t3 = r * r - (s2 - s1 - t2);
  return Math.sqrt(s2 + t3) * max;
}

export class Kit {
  constructor(seed, palette) {
    this.r = rng(seed);
    this.pal = palette;
    this.cap = 1 << 17; // most worlds fit without growing twice
    this.buf = new ArrayBuffer(this.cap * STRIDE);
    this.f = new Float32Array(this.buf);
    this.i8 = new Int8Array(this.buf);
    this.u8 = new Uint8Array(this.buf);
    this.n = 0;
    this.idx = new Uint32Array(1 << 18);
    this.ni = 0;
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.stack = [];
    this.lights = [];
    this.glows = [];
    this.rays = [];
    this.actors = [{ anim: [], parent: -1, start: 0, count: 0, runs: [] }];
    this.current = 0;
    this.runStart = 0;
    this.limit = 900000;
  }

  // --- transforms -------------------------------------------------------
  push() { this.stack.push(this.m.slice()); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  translate(x, y, z) {
    const m = this.m;
    m[3] += m[0] * x + m[1] * y + m[2] * z;
    m[7] += m[4] * x + m[5] * y + m[6] * z;
    m[11] += m[8] * x + m[9] * y + m[10] * z;
    return this;
  }
  _mul(b) {
    const a = this.m, o = a.slice();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[3 + c] + a[r * 4 + 2] * b[6 + c];
    }
    this.m = o;
    return this;
  }
  rotateY(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, 0, s, 0, 1, 0, -s, 0, c]); }
  rotateX(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([1, 0, 0, 0, c, -s, 0, s, c]); }
  rotateZ(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, -s, 0, s, c, 0, 0, 0, 1]); }
  scale(x, y = x, z = x) { return this._mul([x, 0, 0, 0, y, 0, 0, 0, z]); }
  // Runs fn in a local frame at (x,y,z), turned by ry and scaled by s.
  at(x, y, z, ry, s, fn) {
    this.push(); this.translate(x, y, z);
    if (ry) this.rotateY(ry);
    if (s !== 1) this.scale(s);
    fn(this); this.pop();
    return this;
  }
  point(x, y, z) {
    const m = this.m;
    return [
      m[0] * x + m[1] * y + m[2] * z + m[3],
      m[4] * x + m[5] * y + m[6] * z + m[7],
      m[8] * x + m[9] * y + m[10] * z + m[11],
    ];
  }
  size() { const m = this.m; return (this.outer || 1) * (Math.cbrt(Math.abs(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]))) || 1); }

  // --- materials --------------------------------------------------------
  // a: main colour, b: second colour (windows, mortar, stripes, light), amount 0..1 (lit share or
  // brightness), sway 0..1 (wind), s: texture scale (bigger number = finer detail)
  mat(type, a, b = a, amount = 0.5, sway = 0, s = 1) {
    return { t: MAT[type] ?? 0, a: rgb(a), b: rgb(b), e: Math.round(255 * Math.min(1, amount)), w: Math.round(127 * Math.min(1, sway)), s };
  }

  // --- raw geometry -----------------------------------------------------
  _grow() {
    this.cap *= 2;
    const nb = new ArrayBuffer(this.cap * STRIDE);
    new Uint8Array(nb).set(this.u8);
    this.buf = nb; this.f = new Float32Array(nb); this.i8 = new Int8Array(nb); this.u8 = new Uint8Array(nb);
  }
  vert(x, y, z, nx, ny, nz, u, v, m, swayScale = 1) {
    if (this.n >= this.cap) this._grow();
    const M = this.m, o = this.n * 8, b = this.n * STRIDE;
    const f = this.f;
    f[o] = M[0] * x + M[1] * y + M[2] * z + M[3];
    f[o + 1] = M[4] * x + M[5] * y + M[6] * z + M[7];
    f[o + 2] = M[8] * x + M[9] * y + M[10] * z + M[11];
    f[o + 3] = u * m.s; f[o + 4] = v * m.s;
    const ax = M[0] * nx + M[1] * ny + M[2] * nz, ay = M[4] * nx + M[5] * ny + M[6] * nz, az = M[8] * nx + M[9] * ny + M[10] * nz;
    const l = 127 / (hypot3(ax, ay, az) || 1);
    this.i8[b + 20] = ax * l; this.i8[b + 21] = ay * l; this.i8[b + 22] = az * l; this.i8[b + 23] = m.w * swayScale;
    const c = this.u8;
    c[b + 24] = m.a[0]; c[b + 25] = m.a[1]; c[b + 26] = m.a[2]; c[b + 27] = m.t;
    c[b + 28] = m.b[0]; c[b + 29] = m.b[1]; c[b + 30] = m.b[2]; c[b + 31] = m.e;
    return this.n++;
  }
  face(a, b, c) {
    if (this.ni + 3 > this.idx.length) {
      const ni = new Uint32Array(this.idx.length * 2); ni.set(this.idx); this.idx = ni;
    }
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }
  // Flat polygon from 3 or 4 points; uv in metres along its edges unless given.
  poly(p, m, uv) {
    const [a, b] = p, d = p[p.length - 1];
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
    const fx = d[0] - a[0], fy = d[1] - a[1], fz = d[2] - a[2];
    const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const le = hypot3(ex, ey, ez) || 1, lf = hypot3(fx, fy, fz) || 1;
    const id = p.map((q, i) => {
      const t = uv ? uv[i] : [((q[0] - a[0]) * ex + (q[1] - a[1]) * ey + (q[2] - a[2]) * ez) / le, ((q[0] - a[0]) * fx + (q[1] - a[1]) * fy + (q[2] - a[2]) * fz) / lf];
      return this.vert(q[0], q[1], q[2], nx, ny, nz, t[0], t[1], m);
    });
    for (let i = 2; i < p.length; i++) this.face(id[i - 1], id[i], id[0]);
  }

  // --- solids (x,z centred, y at the base) ------------------------------
  box(x, y, z, w, h, d, m, top = m) { this.frustum(x, y, z, w, d, w, d, h, m, top); }
  // Tapered box: bottom w0 x d0, top w1 x d1.
  frustum(x, y, z, w0, d0, w1, d1, h, m, top = m) {
    const a = w0 / 2, b = d0 / 2, c = w1 / 2, e = d1 / 2, t = y + h;
    const B = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]];
    const T = [[x - c, t, z + e], [x + c, t, z + e], [x + c, t, z - e], [x - c, t, z - e]];
    const wd = [w0, d0, w0, d0];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.poly([B[i], B[j], T[j], T[i]], m, [[0, 0], [wd[i], 0], [wd[i], h], [0, h]]);
    }
    if (c > 0.001 && e > 0.001) this.poly([T[0], T[1], T[2], T[3]], top);
    this.poly([B[3], B[2], B[1], B[0]], m);
  }
  // Cylinder, cone (r1 = 0) or tapered column with n sides.
  cyl(x, y, z, r0, r1, h, n, m, cap = m) {
    const smooth = n > 7, t = y + h, sl = (r0 - r1) / (h || 1);
    for (let i = 0; i < n; i++) {
      const p = (i / n) * 6.28318, q = ((i + 1) / n) * 6.28318, mid = (p + q) / 2;
      const cp = Math.cos(p), sp = Math.sin(p), cq = Math.cos(q), sq = Math.sin(q);
      const np = smooth ? [cp, sl, sp] : [Math.cos(mid), sl, Math.sin(mid)], nq = smooth ? [cq, sl, sq] : np;
      const w = (6.28318 * Math.max(r0, r1)) / n;
      const a = this.vert(x + cp * r0, y, z + sp * r0, ...np, i * w, 0, m);
      const b = this.vert(x + cq * r0, y, z + sq * r0, ...nq, (i + 1) * w, 0, m);
      const c = this.vert(x + cq * r1, t, z + sq * r1, ...nq, (i + 1) * w, h, m);
      const d = this.vert(x + cp * r1, t, z + sp * r1, ...np, i * w, h, m);
      this.face(b, c, a);
      if (r1 > 0.001) {
        this.face(c, d, a);
        if (cap) {
          const e = this.vert(x, t, z, 0, 1, 0, 0, 0, cap);
          const f = this.vert(x + cp * r1, t, z + sp * r1, 0, 1, 0, cp * r1, sp * r1, cap);
          const g = this.vert(x + cq * r1, t, z + sq * r1, 0, 1, 0, cq * r1, sq * r1, cap);
          this.face(e, g, f);
        }
      }
    }
  }
  cone(x, y, z, r, h, n, m) { this.cyl(x, y, z, r, 0, h, n, m); }
  // Surface of revolution from [[radius, y], ...] bottom to top.
  lathe(x, y, z, profile, n, m) {
    const rows = profile.length; const ids = [];
    let v = 0;
    for (let j = 0; j < rows; j++) {
      const [r, h] = profile[j];
      const p = profile[Math.max(0, j - 1)], q = profile[Math.min(rows - 1, j + 1)];
      const dr = q[0] - p[0], dh = q[1] - p[1];
      if (j) v += Math.hypot(r - profile[j - 1][0], h - profile[j - 1][1]);
      const row = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 6.28318, c = Math.cos(a), s = Math.sin(a);
        row.push(this.vert(x + c * r, y + h, z + s * r, c * dh, -dr, s * dh, (i / n) * 6.28318 * Math.max(r, 0.5), v, m));
      }
      ids.push(row);
    }
    for (let j = 0; j + 1 < rows; j++) for (let i = 0; i < n; i++) {
      this.face(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); this.face(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]);
    }
  }
  // Ellipsoid centred at (x,y,z); from/to choose a latitude band (0 bottom .. 1 top).
  sphere(x, y, z, rx, m, { ry = rx, rz = rx, n = 12, rows = 8, from = 0, to = 1 } = {}) {
    const ids = [];
    for (let j = 0; j <= rows; j++) {
      const t = (from + (to - from) * (j / rows)) * Math.PI, sy = -Math.cos(t), sr = Math.sin(t), row = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 6.28318, c = Math.cos(a) * sr, s = Math.sin(a) * sr;
        row.push(this.vert(x + c * rx, y + sy * ry, z + s * rz, c / rx, sy / ry, s / rz, (i / n) * 6.28 * rx, t * ry, m));
      }
      ids.push(row);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      this.face(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); this.face(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]);
    }
  }
  dome(x, y, z, r, m, opt = {}) { this.sphere(x, y, z, r, m, { from: 0.5, rows: 5, ...opt }); }
  // Lumpy ball: boulders (jag .3) or tree crowns (jag .2 with leaf).
  blob(x, y, z, r, m, { ry = r, jag = 0.22, n = 9, rows = 6 } = {}) {
    const q = this.r() * 100, ids = [];
    for (let j = 0; j <= rows; j++) {
      const t = (j / rows) * Math.PI, sy = -Math.cos(t), sr = Math.sin(t), row = [];
      for (let i = 0; i <= n; i++) {
        const a = ((i % n) / n) * 6.28318, c = Math.cos(a) * sr, s = Math.sin(a) * sr;
        const k = 1 - jag + 2 * jag * noise2(c * 2.1 + s * 1.3 + q, sy * 2.3 + s * 1.9 + q);
        row.push([x + c * r * k, y + sy * ry * k, z + s * r * k]);
      }
      ids.push(row);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const a = ids[j][i], b = ids[j][i + 1], c = ids[j + 1][i + 1], d = ids[j + 1][i];
      if (j > 0) this.poly([a, b, c], m, [[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]]);
      if (j < rows - 1) this.poly([a, c, d], m, [[a[0], a[1]], [c[0], c[1]], [d[0], d[1]]]);
    }
  }
  // Gable roof with the ridge along x; walls under it are yours. over = eave overhang.
  gable(x, y, z, w, h, d, m, over = 0.4, endMat = m) {
    const a = w / 2 + over, b = d / 2 + over, t = y + h, lo = y - (over * h) / (d / 2);
    this.poly([[x - a, lo, z + b], [x + a, lo, z + b], [x + a, t, z], [x - a, t, z]], m);
    this.poly([[x + a, lo, z - b], [x - a, lo, z - b], [x - a, t, z], [x + a, t, z]], m);
    this.poly([[x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, t, z]], endMat);
    this.poly([[x - w / 2, y, z - d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, t, z]], endMat);
  }
  hip(x, y, z, w, h, d, m, over = 0.4, ridge = 0.35) {
    this.frustum(x, y, z, w + over * 2, d + over * 2, w * ridge, 0.05, h, m);
  }
  // Curved East Asian roof tier with lifted corners.
  eaves(x, y, z, w, d, h, m, curl = 0.35) {
    const steps = 4, half = (i) => { const t = i / steps; return [w / 2 * (1 - t * 0.78) , d / 2 * (1 - t * 0.78), h * Math.pow(t, 1.7)]; };
    for (let i = 0; i < steps; i++) {
      const [a, b, p] = half(i), [c, e, q] = half(i + 1);
      const lift = i ? 0 : curl * h;
      const S = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
      for (const [x0, z0, x1, z1] of S) {
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        const A = [x + x0 * a, y + p + lift, z + z0 * b], B = [x + x1 * a, y + p + lift, z + z1 * b];
        const C = [x + x1 * c, y + q, z + z1 * e], D = [x + x0 * c, y + q, z + z0 * e];
        const N = [x + mx * a, y + p, z + mz * b], O = [x + mx * c, y + q, z + mz * e];
        this.poly([A, N, O, D], m); this.poly([N, B, C, O], m);
      }
    }
  }
  // Round bar between two points.
  strut(a, b, r, m, n = 4, r1 = r) { this.tube([a, b], r, m, n, r1); }
  // Bent tube through points, radius r tapering to r1.
  tube(pts, r, m, n = 5, r1 = r) {
    const rows = []; let v = 0, up = null;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], c = pts[i];
      let dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // Carry the frame along the path so bends never twist.
      let [ux, uy, uz] = up || (Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
      let sx = uy * dz - uz * dy, sy = uz * dx - ux * dz, sz = ux * dy - uy * dx;
      const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
      ux = dy * sz - dz * sy; uy = dz * sx - dx * sz; uz = dx * sy - dy * sx; up = [ux, uy, uz];
      if (i) v += Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1], c[2] - pts[i - 1][2]);
      const R = r + (r1 - r) * (i / (pts.length - 1 || 1)), row = [];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * 6.28318, ca = Math.cos(a), sa = Math.sin(a);
        const nx = sx * ca + ux * sa, ny = sy * ca + uy * sa, nz = sz * ca + uz * sa;
        row.push(this.vert(c[0] + nx * R, c[1] + ny * R, c[2] + nz * R, nx, ny, nz, k * R, v, m));
      }
      rows.push(row);
    }
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) {
      this.face(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1]); this.face(rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
    }
  }
  // Convex outline [[x,y],...] (counter-clockwise from the front) extruded from z0 (back) to z1 (front).
  extrude(outline, z0, z1, m, side = m) {
    const n = outline.length;
    const front = outline.map(([x, y]) => this.vert(x, y, z1, 0, 0, 1, x, y, m));
    const back = outline.map(([x, y]) => this.vert(x, y, z0, 0, 0, -1, x, y, m));
    for (let i = 2; i < n; i++) { this.face(front[0], front[i - 1], front[i]); this.face(back[0], back[i], back[i - 1]); }
    for (let i = 0; i < n; i++) {
      const [a, b] = outline[i], [c, d] = outline[(i + 1) % n];
      this.poly([[a, b, z1], [a, b, z0], [c, d, z0], [c, d, z1]], side);
    }
  }
  // Freestanding round arch: opening w wide and h tall, frame t thick, d deep.
  arch(x, y, z, w, h, d, t, m, n = 8) {
    const r = w / 2, s = Math.max(0, h - r), P = [[r, 0], [r, s]], Q = [[r + t, 0], [r + t, s]];
    for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI, c = Math.cos(a), q = Math.sin(a); P.push([r * c, s + r * q]); Q.push([(r + t) * c, s + (r + t) * q]); }
    P.push([-r, 0]); Q.push([-r - t, 0]);
    const f = z + d / 2, b = z - d / 2;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = Q[i], [cx, cy] = Q[i + 1], [ex, ey] = P[i + 1];
      this.poly([[x + ax, y + ay, f], [x + bx, y + by, f], [x + cx, y + cy, f], [x + ex, y + ey, f]], m);
      this.poly([[x + ex, y + ey, b], [x + cx, y + cy, b], [x + bx, y + by, b], [x + ax, y + ay, b]], m);
      this.poly([[x + ax, y + ay, b], [x + ax, y + ay, f], [x + ex, y + ey, f], [x + ex, y + ey, b]], m);
      this.poly([[x + bx, y + by, f], [x + bx, y + by, b], [x + cx, y + cy, b], [x + cx, y + cy, f]], m);
    }
  }
  // Ring standing in the xy plane.
  ring(x, y, z, r, thick, m, n = 28) {
    const pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28318; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); }
    this.tube(pts, thick, m, 5);
  }
  // Sagging cable or garland; each(point, i) is called at every step.
  cable(a, b, sag, r, m, n = 8, each) {
    const from = this.n, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      pts.push(p); if (each) each(p, i);
    }
    if (r > 0) { this.tube(pts, r, m, 3); this.tied(a, b, from); }
  }

  // Lets dev/audit.mjs check that both ends of a cable are fixed to something.
  tied(a, b, from) { if (Kit.cables) Kit.cables.push({ ends: [this.point(...a), this.point(...b)], from, to: this.n, actor: this.current }); }

  // --- light ------------------------------------------------------------
  // Real light on nearby surfaces. power ~1 lamp, ~4 bonfire, ~10 stadium; radius in metres.
  light(x, y, z, color, power = 1, radius = 14, mode = 'steady') {
    const p = this.point(x, y, z), s = this.size();
    this.lights.push({ p, c: rgb(color), e: power, r: radius * s, m: MODE[mode] ?? 0, a: this.current, h: this.r() });
  }
  // Soft halo sprite. size = halo radius in metres.
  glow(x, y, z, color, size = 1.5, mode = 'steady', strength = 1) {
    const p = this.point(x, y, z);
    this.glows.push({ p, c: rgb(color), s: size * this.size(), m: MODE[mode] ?? 0, e: strength, a: this.current, h: this.r() });
  }
  lamp(x, y, z, color, power = 1, radius = 14, mode = 'steady') {
    this.light(x, y, z, color, power, radius, mode); this.glow(x, y, z, color, 0.9 + power * 0.7, mode);
  }
  // Light shaft from a point along dir. sweep: {amp, speed, phase} swings it sideways (radians).
  ray(x, y, z, dir, length, w0, w1, color, { mode = 'steady', strength = 0.5, amp = 0, speed = 0.3, phase = this.r() * 6.28 } = {}) {
    const p = this.point(x, y, z), q = this.point(x + dir[0], y + dir[1], z + dir[2]), s = this.size();
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1;
    this.rays.push({ p, d: d.map((v) => v / l), l: length * s, w0: w0 * s, w1: w1 * s, c: rgb(color), e: strength, m: MODE[mode] ?? 0, a: this.current, amp, speed, phase, h: this.r() });
  }

  // --- moving parts -----------------------------------------------------
  // Everything drawn in fn moves together. Inside fn the origin is the current local origin.
  // anim: list of steps applied outermost first:
  //   { spin:[ax,ay,az], speed (rad/s), phase }        turn forever
  //   { swing:[ax,ay,az], amp, speed, phase }          rock back and forth
  //   { bob:[x,y,z], speed, phase }                    drift up and down by that vector
  //   { orbit:[rx,ry,rz], speed, phase, face }         ellipse, face = turn along it
  //   { path:[[x,y,z],...], speed (m/s), offset 0..1, loop, face }  follow points
  //   { drift:[x,y,z] (m/s), span (m), offset 0..1 }   fly past and wrap around
  //   { pulse: amount, speed, phase }                  grow and shrink
  actor(anim, fn) {
    this._closeRun();
    const parent = this.current, saved = this.m, outer = this.outer; this.outer = this.size();
    const id = this.actors.length;
    this.actors.push({ anim, parent, base: saved.slice(), runs: [] });
    this.current = id; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    fn(this);
    this._closeRun();
    this.outer = outer; this.m = saved; this.current = parent;
    return this;
  }
  // Like actor, but turning around the point (x,y,z), such as the pole of a flag. fn keeps the outer coordinates.
  hinge(x, y, z, anim, fn) {
    this.push(); this.translate(x, y, z);
    this.actor(anim, () => { this.translate(-x, -y, -z); fn(this); });
    return this.pop();
  }
  _closeRun() {
    if (this.ni > this.runStart) this.actors[this.current].runs.push([this.runStart, this.ni - this.runStart]);
    this.runStart = this.ni;
  }

  finish() {
    this._closeRun();
    // Pack each actor's indices contiguously so it draws in one call.
    const out = new Uint32Array(this.ni); let o = 0;
    const actors = this.actors.map((a) => {
      const start = o;
      for (const [s, c] of a.runs) { out.set(this.idx.subarray(s, s + c), o); o += c; }
      return { anim: a.anim, parent: a.parent, base: a.base || null, start, count: o - start };
    });
    return {
      vertices: this.buf.slice(0, this.n * STRIDE), indices: out.buffer, vertexCount: this.n,
      actors, lights: this.lights, glows: this.glows, rays: this.rays,
    };
  }
}
