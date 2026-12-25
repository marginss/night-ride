import { mixColor, shade } from '../kit.js';
import { TAU, tint, rich, close, foreground, ceiling, curb, never, only, drop, leafTones, puff, sprays, leafTri, ribbon, limbs, norm, fireflies, lantern, surface, NOPLANT } from './nature-parts.js';

// One tall specimen plus a few companions, with something alive glowing between them.
function grove(k, o, one, { gap = 7, max = 3, glow, h = 2.5, fly = 6, lamp = 0.45 } = {}) {
  const { r } = o; one(1, 0);
  const n = r.int(1, max); for (let i = 0; i < n; i++) { const x = (i % 2 ? -1 : 1) * gap * r.range(0.75, 1.25) * (1 + Math.floor(i / 2)), z = -r.range(1, 5); k.at(x, drop(k, o, x, z) - 0.2, z, r() * 6, r.range(0.55, 0.85), () => one(0.7, i + 1)); }
  const c = glow || k.pal.window; k.light(r.range(-2, 2), h, 4.5, c, 1.3, 15, 'candle');
  if (r.chance(lamp)) { const x = r.sign() * r.range(1.6, 3); k.strut([x, 0, 3.4], [x, 2.6, 3.4], 0.07, k.mat('wood', 0x3a2e2c), 4); k.strut([x, 2.5, 3.4], [x + 0.7, 2.5, 3.4], 0.05, k.mat('wood', 0x3a2e2c), 3); lantern(k, x + 0.65, 2.5, 3.4, c, 0.8, 0.25); }
  fireflies(k, 0, 0.6, 2.5, 13, 4, 5, fly, mixColor(0xe6ff9a, k.pal.accent2, 0.3), 0.32);
}

// --- pine family -----------------------------------------------------------
function conifer(k, r, h, w, tones, { tiers, pts = 6, bare = 0.1, droop = 0.34, sides = 4, extra = 0 }) {
  const lean = r.range(-0.03, 0.03) * h, [lo, mid, hi] = tones, bark = k.mat('wood', tint(k, 0x46342e));
  k.tube([[0, -0.4, 0], [lean * 0.4, h * 0.45, 0], [lean, h * 0.97, 0]], h * 0.024 + 0.06, bark, sides, 0.04);
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = h * (bare + (0.94 - bare) * Math.pow(t, 0.92)), R = w * Math.pow(1 - t, 0.82) * r.range(0.82, 1.14) + h * 0.018, ph = r() * TAU, dr = R * droop * (1.25 - t * 0.5) + h * 0.03, cx = lean * y / h;
    const top = k.vert(cx, y + R * 0.42 + h * 0.035, 0, 0, 0.8, 0, 0, 0, lo), ids = [];
    for (let j = 0; j < pts * 2; j++) { const a = ph + (j / (pts * 2)) * TAU, out = j % 2 === 0, q = out ? R * r.range(0.8, 1.15) : R * r.range(0.42, 0.6), c = Math.cos(a), s = Math.sin(a); ids.push(k.vert(cx + c * q, y - (out ? dr * r.range(0.7, 1.2) : dr * 0.1), s * q, c, 0.75, s, q, 0, out ? hi : lo)); }
    for (let j = 0; j < ids.length; j++) k.face(top, ids[j], ids[(j + 1) % ids.length]);
  }
  k.cone(lean, h * 0.93, 0, h * 0.02 + 0.05, h * 0.09, 3, mid);
  if (extra) for (let i = 0; i < extra; i++) { const t = Math.pow(r(), 1.3) * 0.9, a = r() * TAU, y = h * (bare + (0.9 - bare) * t), R = w * Math.pow(1 - t, 0.82), c = Math.cos(a), s = Math.sin(a), l = h * 0.05 * (1.2 - t); leafTri(k, [c * R * 0.7 - s * l * 0.5, y - R * 0.05, s * R * 0.7 + c * l * 0.5], [c * R * 0.7 + s * l * 0.5, y - R * 0.05, s * R * 0.7 - c * l * 0.5], [c * (R * 0.98 + l), y - R * droop - l * 0.4, s * (R * 0.98 + l)], [c, 0.6, s], r.chance(0.6) ? hi : mid); }
}
const PINES = [0x24584a, 0x1f4d52, 0x2f5f45, 0x3b6a58];
// Scots pine: long bare trunk, flat clouds of needles.
function scots(k, r, h, tones, full) {
  const x = r.range(-0.1, 0.1) * h, bark = k.mat('wood', tint(k, 0x7a4a38)); k.tube([[0, -0.3, 0], [x * 0.3, h * 0.4, 0], [x, h * 0.86, 0]], h * 0.028, bark, full ? 6 : 3, h * 0.012);
  const n = full ? 11 : 6; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = h * (0.55 + 0.42 * t), a = i * 2.4 + r(), d = h * 0.2 * (1 - t * 0.75), px = x * y / h + Math.cos(a) * d, pz = Math.sin(a) * d, R = h * r.range(0.1, 0.15) * (1.15 - 0.3 * t); if (i % 2 === 0) k.strut([x * y / h, y - h * 0.07, 0], [px, y, pz], h * 0.008, bark, 3); puff(k, px, y, pz, R, tones, { ry: R * 0.42, n: full ? 7 : 5, rows: full ? 4 : 3 }); sprays(k, px, y, pz, R, R * 0.42, full ? 22 : 6, h * 0.05, tones, { up: 0.3 }); }
}
function pine(k, o) {
  const { r } = o, tones = leafTones(k, r.pick(PINES), 0.1, 0.22, true); curb(k, o, 0.5);
  if (o.role === 'near') {
    if (o.layout === 'forest' && r.chance(0.7)) { const w = k.mat('wood', tint(k, 0x54403a)); k.tube([[0, -1, 0], [r.range(-0.2, 0.2), 6, 0], [0, 15, 0]], 0.3, w, 7, 0.17); for (let i = 0; i < 9; i++) { const a = r() * TAU, y = r.range(1.6, 11), l = r.range(0.5, 2); k.strut([0, y, 0], [Math.cos(a) * l, y + r.range(-0.4, 0.3), Math.sin(a) * l * 0.4], 0.05, w, 3, 0.02); if (y > 6.5) sprays(k, Math.cos(a) * l, y, 0, 0.8, 0.35, 16, 0.5, tones, { droop: 0.4 }); } return; }
    foreground(k, o); conifer(k, r, r.range(2.4, 4), r.range(0.9, 1.4), tones, { tiers: 9, pts: 9, bare: 0.08, extra: 70 }); return;
  }
  if (!rich(o)) {
    if (r.chance(0.14) && o.layout !== 'alpine') return scots(k, r, r.range(9, 15), tones, close(o));
    const slim = r.chance(0.4), h = r.range(7, 16) * (slim ? 1.08 : 1); return conifer(k, r, h, h * (slim ? r.range(0.13, 0.18) : r.range(0.2, 0.28)), tones, { tiers: close(o) ? 17 : 11, pts: close(o) ? 11 : 7, sides: close(o) ? 7 : 4, extra: close(o) ? 170 : 0, bare: r.range(0.06, 0.18), droop: r.range(0.24, 0.5) });
  }
  grove(k, o, (s) => { const h = r.range(16, 23) * s, t = leafTones(k, r.pick(PINES), 0.1, 0.2, true); if (r.chance(0.2)) scots(k, r, h, t, true); else conifer(k, r, h, h * r.range(0.17, 0.25), t, { tiers: 17, pts: s === 1 ? 11 : 8, bare: r.range(0.05, 0.14), sides: 7, extra: s === 1 ? 190 : 60, droop: r.range(0.26, 0.46) }); }, { gap: 5.5, max: 4 });
}

// --- broadleaf family ------------------------------------------------------
// crown shapes: [width/height, crown base, lumps spread]
function broadleaf(k, r, h, { w = 0.42, base = 0.3, tones, bark, trunk = 0.035, lumps = 5, n = 5, rows = 4, leaf = 42, size = 0.075, fork = 0, top = 1, sides = 3, flat = 0.72, up = 0.15 }) {
  const lx = r.range(-0.05, 0.05) * h, cy = h * (base + 1) / 2, H = h * (1 - base) / 2, W = h * w; let e = [lx, h * (base + 0.16), 0];
  k.tube([[0, -0.4, 0], [lx * 0.3 + r.range(-0.02, 0.02) * h, h * base * 0.6, 0], e], h * trunk * 1.25, bark, sides, h * trunk * 0.62);
  const L = []; for (let i = 0; i < lumps; i++) {
    const t = lumps > 1 ? i / (lumps - 1) : 0.5, a = i * 2.4 + r() * 0.8, up1 = -0.62 + 1.25 * t * top, d = Math.sqrt(Math.max(0, 1 - up1 * up1)) * 0.62, q = (0.62 - 0.17 * Math.abs(t - 0.3)) * r.range(0.82, 1.15);
    L.push([lx + Math.cos(a) * d * W, cy + up1 * H * 0.72, Math.sin(a) * d * W * 0.85, W * q, H * q * flat * 1.12]);
  }
  for (let i = 0; i < fork; i++) { const l = L[i % L.length]; k.tube([[lx * 0.6, h * base * 0.75, 0], [(l[0] + lx) * 0.5, (l[1] + h * base) * 0.48, l[2] * 0.5], [l[0], l[1], l[2]]], h * trunk * 0.62, bark, sides, h * trunk * 0.2); }
  const per = Math.floor(leaf / lumps), T = Array.isArray(tones[0]) ? tones : [tones];
  for (const l of L) { const c = r.pick(T); puff(k, l[0], l[1], l[2], l[3], c, { ry: l[4], n, rows, jag: 0.2 }); sprays(k, l[0], l[1], l[2], l[3], l[4], per, h * size, c, { up }); }
  return L;
}
const fine = (o) => (close(o) ? { lumps: 12, n: 8, rows: 5, leaf: 420, size: 0.045, fork: 5, sides: 7 } : {});
const barkOf = (k, c) => k.mat('wood', tint(k, c, 0.25), undefined, 0.5, 0);
const GREENS = [0x3f6f45, 0x4f7a3c, 0x2f6350, 0x5f7f46, 0x3a5f3a];

function roundTree(k, o) {
  const { r } = o, c = r.pick(GREENS), shape = r.pick([{ w: 0.4, base: 0.28 }, { w: 0.3, base: 0.2, flat: 0.8 }, { w: 0.48, base: 0.38, flat: 0.62 }]); curb(k, o, 0.62);
  if (o.role === 'near') { foreground(k, o); const h = r.range(2.2, 3.2), t = leafTones(k, c); return broadleaf(k, r, h, { ...shape, tones: t, bark: barkOf(k, 0x4a3830), lumps: 7, n: 7, leaf: 220, size: 0.07, fork: 3, sides: 5 }); }
  if (!rich(o)) return broadleaf(k, r, r.range(6, 11), { ...shape, tones: leafTones(k, c), bark: barkOf(k, 0x4a3830), ...fine(o) });
  grove(k, o, (s) => broadleaf(k, r, r.range(12, 16) * s, { ...shape, tones: [leafTones(k, c), leafTones(k, shade(c, 1.16))], bark: barkOf(k, 0x54423a), lumps: 13, n: s === 1 ? 8 : 6, rows: s === 1 ? 5 : 4, leaf: s === 1 ? 620 : 240, size: 0.045, fork: 6, sides: s === 1 ? 7 : 5 }), { gap: 8, max: 2 });
}

function oak(k, o) {
  const { r } = o, c = r.pick([0x4a6a3a, 0x3d5f3c, 0x6a6a34, 0x8a6230]); curb(k, o, 0.55);
  if (!rich(o)) return broadleaf(k, r, r.range(7, 11), { w: r.range(0.55, 0.7), base: 0.24, flat: 0.7, tones: leafTones(k, c), bark: barkOf(k, 0x4b3a32), trunk: 0.05, lumps: 6, leaf: 36, size: 0.075, ...fine(o) });
  const h = r.range(13, 18), bark = barkOf(k, 0x5a473c), T = [leafTones(k, c, 0.12), leafTones(k, shade(c, 1.2), 0.12), leafTones(k, shade(c, 0.85), 0.12)], ends = [];
  k.tube([[0, -0.6, 0], [r.range(-0.3, 0.3), h * 0.12, 0], [r.range(-0.5, 0.5), h * 0.24, 0]], h * 0.085, bark, 9, h * 0.062);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r(); k.tube([[Math.cos(a) * h * 0.02, h * 0.1, Math.sin(a) * h * 0.02], [Math.cos(a) * h * 0.08, h * 0.02, Math.sin(a) * h * 0.08], [Math.cos(a) * h * 0.19, -0.4, Math.sin(a) * h * 0.19]], h * 0.035, bark, 5, 0.1); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r(); limbs(k, [0, h * 0.21, 0], norm([Math.cos(a), r.range(0.35, 1), Math.sin(a) * 0.8]), h * 0.27, h * 0.036, 2, bark, { spread: 0.75, lift: 0.2, bend: 0.4, min: 0.06 }, ends); }
  for (const e of ends) { const R = h * r.range(0.085, 0.135) * (e[3] ? 1.1 : 1), t = r.pick(T); puff(k, e[0], e[1] + R * 0.3, e[2], R, t, { n: 7, ry: R * 0.68 }); sprays(k, e[0], e[1] + R * 0.3, e[2], R, R * 0.68, 11, h * 0.038, t); }
  k.light(2, 2.4, 5, k.pal.window, 1.5, 17, 'candle');
  const hang = ends.filter((e) => e[2] > -1 && e[1] < h * 0.7); for (let i = 0; i < Math.min(5, hang.length); i++) lantern(k, hang[i][0], hang[i][1], hang[i][2], r.pick([k.pal.window, k.pal.accent2]), 0.7, r.range(1.4, 2.8));
  if (r.chance(0.4)) { const x = h * 0.26; const rope = k.mat('matte', 0x8a7a66); k.actor([{ swing: [0, 0, 1], amp: 0.03, speed: 1 }], () => { for (const q of [-0.5, 0.5]) k.strut([x + q, h * 0.36, 1.2], [x + q, 1, 1.2], 0.035, rope, 3); k.box(x, 0.94, 1.2, 1.3, 0.1, 0.4, k.mat('wood', 0x7a5a40)); }); }
  fireflies(k, 0, 0.5, 3, 16, 4, 5, 7);
}

function birch(k, o) {
  const { r } = o, c = r.pick([0x7f9a4a, 0x9aa03c, 0xc79a35, 0x6a8f52]), white = k.mat('matte', tint(k, 0xd4d3cf, 0.12)), ink = k.mat('matte', 0x25232b); curb(k, o, 0.6);
  const one = (h, full, bare, lite) => {
    const lx = r.range(-0.07, 0.07) * h, w = h * (full ? 0.013 : 0.017) + 0.02, tones = leafTones(k, c, 0.3, 0.12), at = (t) => lx * t * t;
    k.tube([[0, -0.4, 0], [at(0.35), h * 0.35, 0], [at(0.7), h * 0.7, 0], [at(0.97), h * 0.97, 0]], w, white, full ? 6 : 3, 0.03);
    for (let i = 0; i < (full ? 16 : 5); i++) { const t = r.range(0.03, 0.7), q = w * (1 - t * 0.7) * 1.06, y = h * t, s = r.sign(), u = full ? r.range(0.05, 0.16) : 0.2; k.poly([[at(t) + s * q, y, q * 0.4], [at(t) - s * q * r.range(-0.2, 0.7), y + u * 0.3, q * 1.04], [at(t) + s * q, y + u, q * 0.4]], ink); }
    if (bare) return; const n = full ? 12 : 5;
    for (let i = 0; i < n; i++) { const t = 0.36 + 0.6 * (i / (n - 1)), a = i * 2.4 + r(), d = h * 0.12 * Math.sin(Math.PI * Math.min(1, (1.02 - t) * 1.35)) , x = at(t) + Math.cos(a) * d, z = Math.sin(a) * d, R = h * r.range(0.075, 0.115) * (1.25 - 0.5 * t); if (full) k.strut([at(t), h * t - h * 0.06, 0], [x, h * t, z], 0.05, white, 3, 0.02); puff(k, x, h * t, z, R, tones, { ry: R * 1.05, n: 5, rows: full ? 4 : 3 }); sprays(k, x, h * t - R * 0.2, z, R * 1.1, R * 1.4, full ? (lite ? 13 : 30) : 7, h * (full ? (lite ? 0.036 : 0.028) : 0.05), tones, { droop: 0.6, up: 0 }); }
  };
  if (o.role === 'near') { if (o.layout === 'forest') { one(15, true, true); return; } foreground(k, o); return one(r.range(3.6, 5), true); }
  if (!rich(o)) return one(r.range(8, 13), close(o), false, true);
  grove(k, o, (s) => one(r.range(13, 18) * (s === 1 ? 1 : 1.2), true, false, s !== 1), { gap: 3.4, max: 4 });
}

function willow(k, o) {
  const { r } = o, c = r.pick([0x6f8f4c, 0x5a8558, 0x86964a]), tones = leafTones(k, c, 0.25, 0.14); curb(k, o, 0.6);
  const strand = (x, y, z, l, w, m, seg) => { const dx = x * 0.24, dz = z * 0.24, p = []; for (let i = 0; i <= seg; i++) { const t = i / seg, u = 1 - Math.pow(1 - t, 2.4); p.push([x + dx * u, y - l * t + 0.12 * l * Math.sin(t * Math.PI), z + dz * u]); } ribbon(k, p, w, 0.01, m, { sway: 1, sway0: 0.15, n: norm([x, 1.2, z + 0.5]), mid: w * 0.7, dir: norm([Math.abs(z) > Math.abs(x) ? 1 : 0.45, 0, Math.abs(z) > Math.abs(x) ? 0.3 : 0.9]) }); };
  const one = (h, full) => {
    const lx = r.range(-0.1, 0.1) * h, bark = barkOf(k, 0x4b4038), R = h * r.range(0.42, 0.52); k.tube([[0, -0.4, 0], [lx, h * 0.25, 0], [lx * 0.6, h * 0.62, 0]], h * 0.055, bark, full ? 8 : 3, h * 0.03);
    if (full) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5; k.tube([[lx * 0.8, h * 0.42, 0], [Math.cos(a) * R * 0.45, h * 0.72, Math.sin(a) * R * 0.45], [Math.cos(a) * R * 0.85, h * 0.68, Math.sin(a) * R * 0.85]], h * 0.024, bark, 4, 0.06); }
    const n = full ? 8 : 4; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(), d = i ? R * 0.48 : 0; puff(k, Math.cos(a) * d, h * (i ? 0.77 : 0.86) * r.range(0.95, 1.05), Math.sin(a) * d, R * 0.42, tones, { ry: h * r.range(0.12, 0.18), n: full ? 7 : 5, rows: full ? 4 : 3 }); }
    const m = full ? (o.role === 'mid' ? 270 : 130) : 26; for (let i = 0; i < m; i++) { const a = i * 2.39996, d = R * 0.84 * Math.pow((i + 4) / (m + 4), 0.6) * r.range(0.88, 1.1), y = h * (1.03 - 0.4 * Math.pow(d / R, 2.4)) * r.range(0.92, 1); strand(Math.cos(a) * d, y, Math.sin(a) * d, (y - h * 0.03) * r.range(0.35, 1) * (0.35 + 0.65 * d / R), h * (full ? 0.022 : 0.045), tones[r.chance(0.3) ? 0 : r.chance(0.45) ? 2 : 1], full ? 5 : 3); }
  };
  if (o.role === 'near') { foreground(k, o); return one(r.range(2.6, 3.4), true); }
  if (!rich(o)) return one(r.range(6.5, 9.5), close(o));
  one(r.range(12, 16), true); k.light(0, 2.5, 5, k.pal.accent, 1.3, 16, 'breathe'); k.light(0, 3, 0, k.pal.window, 1, 12, 'candle'); fireflies(k, 0, 0.6, 3, 14, 5, 5, 12); if (r.chance(0.5)) k.at(5.5, drop(k, o, 5.5, 2), 2, 0, 1, () => { lantern(k, 0, 2.3, 0, k.pal.window, 0.8, 0.3); k.strut([0.6, 0, 0], [0.6, 2.4, 0], 0.07, bark2(k)); k.strut([0.6, 2.35, 0], [-0.1, 2.35, 0], 0.05, bark2(k)); });
}
const bark2 = (k) => k.mat('wood', 0x3a2e2c);

function blossom(k, o, colors, { trunk = 0x4a3036, petals = true, wide = 0.55 } = {}) {
  const { r } = o, base = r.pick(colors), c = petals ? mixColor(base, k.pal.accent, 0.12) : base; curb(k, o, 0.62);
  const tones = (f) => { const b = shade(mixColor(c, k.pal.ground, 0.06), f); return [k.mat('leaf', shade(b, 0.55), shade(b, 0.8), 0.5, 0.18), k.mat('leaf', b, shade(b, 1.25), 0.5, 0.18), k.mat('leaf', shade(b, 1.22), shade(b, 1.5), 0.5, 0.18)]; };
  if (!rich(o)) return broadleaf(k, r, r.range(5.5, 8.5), { w: wide, base: 0.26, flat: 0.62, tones: tones(1), bark: barkOf(k, trunk), trunk: 0.036, lumps: 5, leaf: 33, fork: 1, size: 0.075, ...fine(o) });
  const near = o.role === 'near'; if (near) foreground(k, o);
  const one = (s) => {
    const h = (near ? r.range(2.4, 3.4) : r.range(9.5, 13)) * s, bark = barkOf(k, trunk), T = [tones(1), tones(1.15), tones(0.86)], ends = [], lx = r.range(-0.12, 0.12) * h, f = [lx, h * 0.24, 0];
    k.tube([[0, -0.4, 0], [lx * 0.2 + r.range(-0.03, 0.03) * h, h * 0.12, 0], f], h * 0.05, bark, 7, h * 0.034);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * 0.8; limbs(k, f, norm([Math.cos(a), r.range(0.6, 1.2), Math.sin(a) * 0.85]), h * r.range(0.22, 0.27), h * 0.024, 2, bark, { spread: 0.85, lift: 0.06, bend: 0.5, min: 0.03, sides: 4 }, ends); }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); ends.push([lx + Math.cos(a) * h * 0.16, h * r.range(0.66, 0.9), Math.sin(a) * h * 0.16, 1]); }
    for (const e of ends) { const R = h * r.range(0.115, 0.165), t = r.pick(T); puff(k, e[0], e[1] + R * 0.2, e[2], R, t, { ry: R * 0.6, n: 7 }); sprays(k, e[0], e[1] + R * 0.2, e[2], R * 1.04, R * 0.66, near ? 26 : s === 1 ? 7 : 2, h * (near ? 0.05 : 0.034), t, { up: 0.1 }); }
    if (!near) { if (s === 1) for (let i = 0; i < 60; i++) { const a = r() * TAU, d = h * 0.62 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.12 + drop(k, o, x, z), q = r.range(0.12, 0.3); leafTri(k, [x - q, y, z], [x + q, y, z + q * 0.5], [x, y + 0.05, z + q * 1.5], [0, 1, 0.2], T[0][2], 0, 0); }
      const low = ends.filter((e) => e[2] > 0 && e[1] > h * 0.45).slice(0, 4); if (s === 1) for (const e of low) if (r.chance(0.7)) lantern(k, e[0], e[1] - 0.2, e[2] + 0.4, r.pick([k.pal.window, k.pal.window, k.pal.accent2]), 0.75, r.range(1, 2)); }
  };
  if (near) return one(1);
  one(1); if (r.chance(0.45)) { const x = r.sign() * r.range(7, 10), z = -r.range(2, 5); k.at(x, drop(k, o, x, z), z, 1, 0.72, () => one(0.9)); }
  k.light(0, 1.6, 4.5, mixColor(c, 0xffe0c0, 0.55), 2, 17, 'candle'); k.light(0, 4, 0.5, mixColor(c, k.pal.window, 0.4), 1, 12); fireflies(k, 0, 0.6, 3, 14, 6, 5, 7, mixColor(c, 0xffffff, 0.35), 0.28);
}
const cherry = (k, o) => blossom(k, o, [0xf4a3c4, 0xf7bcd2, 0xec86b0, 0xf6d3dc]);
const maple = (k, o) => blossom(k, o, [0xc8432c, 0xd8662a, 0xe09a34, 0xa82c3a], { trunk: 0x4a3a36, petals: false, wide: 0.5 });

function deadTree(k, o) {
  const { r } = o, c = tint(k, r.pick([0x55505c, 0x6a6262, 0x463f4a]), 0.15), m = k.mat('wood', c, undefined, 0.5, 0), near = o.role === 'near'; curb(k, o, 0.6);
  const one = (h, full) => {
    const ends = []; const lean = r.range(-0.35, 0.35), d = norm([lean, 1, r.range(-0.15, 0.15)]);
    k.tube([[0, -0.5, 0], [d[0] * h * 0.1, h * 0.14, 0], [d[0] * h * 0.16, h * 0.28, 0]], h * 0.045, m, full ? 7 : 3, h * 0.032); const f = [d[0] * h * 0.16, h * 0.28, 0];
    if (full) for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); k.tube([[Math.cos(a) * h * 0.01, h * 0.09, Math.sin(a) * h * 0.01], [Math.cos(a) * h * 0.06, h * 0.015, Math.sin(a) * h * 0.06], [Math.cos(a) * h * 0.14, -0.3, Math.sin(a) * h * 0.14]], h * 0.022, m, 4, 0.04); }
    const o1 = { spread: 1, lift: 0.12, bend: 0.75, min: 0.03, sides: full ? 5 : 3, segs: full ? 3 : 2, shrink: 0.74 };
    if (full) for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); limbs(k, f, norm([Math.cos(a) * 0.8 + lean, 1, Math.sin(a) * 0.6]), h * 0.27, h * 0.026, 3, m, o1, ends); }
    else limbs(k, f, d, h * 0.3, h * 0.032, 2, m, o1, ends);
    for (const e of ends) if (!e[3]) for (let j = 0; j < (full ? 4 : 2); j++) { const a = r() * TAU, l = h * r.range(0.07, 0.14); leafTri(k, [e[0] - 0.05, e[1] - 0.05, e[2]], [e[0] + 0.05, e[1] + 0.05, e[2]], [e[0] + Math.cos(a) * l, e[1] + l * r.range(0, 0.9), e[2] + Math.sin(a) * l], [0, 0.5, 0.8], m, 0, 0); }
    return ends;
  };
  if (near) { foreground(k, o); return void one(r.range(3, 4.4), true); }
  if (!rich(o)) return void one(r.range(6, 11), close(o));
  const h = r.range(12, 18), ends = one(h, true), black = k.mat('matte', 0x0d0c12);
  // ravens with lit eyes
  for (const e of ends.filter((q) => q[3] >= 0 && q[2] > -2).slice(0, r.int(2, 5))) k.at(e[0], e[1] + 0.3, e[2], r.sign() * 0.6, 1.1, () => { k.sphere(0, 0.1, 0, 0.42, black, { ry: 0.28, rz: 0.24, n: 6, rows: 4 }); k.sphere(0.38, 0.36, 0, 0.19, black, { n: 5, rows: 4 }); k.poly([[0.52, 0.4, 0], [0.82, 0.32, 0], [0.52, 0.28, 0]], black); k.poly([[-0.3, 0.15, 0], [-0.95, -0.12, 0.05], [-0.35, -0.05, 0]], black); k.glow(0.45, 0.4, 0.17, 0xffb040, 0.13, 'blink', 0.7); });
  if (r.chance(0.6)) { const e = ends.find((q) => q[2] > 0 && q[1] < h * 0.75) || ends[0]; lantern(k, e[0], e[1], e[2], k.pal.window, 1, r.range(2, 4)); k.light(e[0], e[1] - 3.5, e[2] + 1, k.pal.window, 1.6, 15, 'candle'); }
  else k.light(0, 2, 4, k.pal.accent, 1.6, 15, 'breathe');
  const wisp = mixColor(k.pal.accent, 0xffffff, 0.35); for (let i = 0; i < 4; i++) k.at(r.range(-6, 6), r.range(1, 3), r.range(1, 5), 0, 1, () => k.actor([{ orbit: [1.6, 0.5, 1.2], speed: r.range(0.3, 0.6), phase: r() * 6 }], () => k.glow(0, 0, 0, wisp, 0.7, 'breathe', 0.8)));
}

// --- warm places -----------------------------------------------------------
// One arching frond with leaflets on both sides.
function frond(k, p, a, len, rise, sag, n, w, m, m2) {
  const c = Math.cos(a), s = Math.sin(a), at = (t) => [p[0] + c * len * t * (1 - 0.18 * t * t), p[1] + rise * len * Math.sin(t * 2) - sag * len * t * t * t, p[2] + s * len * t * (1 - 0.18 * t * t)];
  for (let i = 0; i < n; i++) {
    const t0 = 0.06 + (i / n) * 0.9, t1 = 0.06 + ((i + 1.25) / n) * 0.9, A = at(t0), B = at(Math.min(1, t1)), C = at(Math.min(1.08, t1 + 0.13)), l = w * Math.sin(Math.PI * Math.min(0.95, 0.2 + t0 * 0.8)) ;
    for (const q of [1, -1]) leafTri(k, A, B, [C[0] - s * l * q, C[1] - l * 0.55, C[2] + c * l * q], [c * 0.3 - s * q * 0.4, 0.9, s * 0.3 + c * q * 0.4], q > 0 ? m : m2, 0.2 + t0 * 0.5, 0.5 + t0 * 0.5);
  }
}
function palm(k, o) {
  const { r } = o, c = r.pick([0x4f8a4a, 0x3f7f55, 0x6a9048]), [lo, mid, hi] = leafTones(k, c, 0.7, 0.12), bark = k.mat('wood', tint(k, 0x7a604a), undefined, 0.5, 0, 1.5); curb(k, o, 0.72);
  const one = (h, full, lite) => {
    const lean = r.range(0.08, 0.34) * h * r.sign(), pts = [], N = full ? 9 : 3; for (let i = 0; i <= N; i++) { const t = i / N; pts.push([lean * t * t, h * t * (1 - 0.03 * t) - (i ? 0 : 0.5), 0]); }
    k.tube(pts, h * 0.02 + 0.1, bark, full ? 7 : 3, h * 0.011 + 0.06); const T = pts[N];
    if (full) { const ring = k.mat('wood', tint(k, 0x4f3d32)); for (let i = 1; i < 16; i++) { const t = i / 16; k.cyl(lean * t * t, h * t * (1 - 0.03 * t), 0, (h * 0.02 + 0.1) * (1.16 - 0.4 * t), (h * 0.02 + 0.1) * (1.05 - 0.4 * t), 0.09, 6, ring, null); } for (let i = 0; i < 5; i++) k.sphere(T[0] + Math.cos(i * 1.3) * 0.38, T[1] - 0.3, Math.sin(i * 1.3) * 0.38, 0.23, k.mat('wood', 0x5a3f2a), { n: 6, rows: 4 }); }
    const n = full ? (lite ? 10 : 15) : 9, L = h * (full ? 0.31 : 0.4) + 0.8; for (let i = 0; i < n; i++) { const top = i / n, a = i * 2.39996 + r() * 0.3; frond(k, T, a, L * r.range(0.85, 1.12), 0.42 * top + 0.02, 0.75 - 0.3 * top, full ? (lite ? 7 : 10) : 4, L * (full ? 0.25 : 0.3), top > 0.55 ? hi : mid, top > 0.3 ? mid : lo); }
    return T;
  };
  if (o.role === 'near') { foreground(k, o); return void one(r.range(2.2, 3.2), true, true); }
  if (!rich(o)) return void one(r.range(6.5, 12), close(o), true);
  const T = one(r.range(12, 17), true); const n = r.int(1, 3); for (let i = 0; i < n; i++) { const x = (i % 2 ? -1 : 1) * r.range(2.5, 6), z = -r.range(0, 4); k.at(x, drop(k, o, x, z), z, 0, 1, () => one(r.range(7, 13), true, true)); }
  k.light(0, 2, 4, k.pal.window, 1.6, 15, 'candle'); if (r.chance(0.6)) { const m = k.mat('matte', 0x1c1a22); k.cable([T[0] * 0.25, 5.5, 0.4], [-7, 4, 1], 1.1, 0.03, m, 9, (p, i) => i && k.glow(p[0], p[1] - 0.1, p[2], i % 2 ? k.pal.window : k.pal.accent, 0.5, 'breathe', 1)); k.strut([-7, -1, 1], [-7, 4.1, 1], 0.09, bark2(k)); }
  const [, fm] = leafTones(k, c, 0.5); for (let i = 0; i < 26; i++) { const a = r() * TAU; frond(k, [r.range(-5, 5), -0.1, r.range(0, 3)], a, r.range(1, 2), 0.5, 0.5, 5, 0.5, fm, lo); }
}

function baobab(k, o) {
  const { r } = o, full = rich(o), h = full ? r.range(15, 21) : r.range(7, 10), c = r.pick([0x6d7a42, 0x587846, 0x8a8440]), tones = leafTones(k, c, 0.1), bark = k.mat('wood', tint(k, 0x8a6a5c, 0.15), undefined, 0.5, 0, 0.6), w = h * r.range(0.11, 0.15);
  k.lathe(0, 0, 0, [[w * 1.3, -0.6], [w * 1.06, h * 0.06], [w * r.range(1.02, 1.15), h * 0.24], [w * 0.86, h * 0.44], [w * 0.62, h * 0.55]], full ? 16 : 6, bark);
  if (!full) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r() * 0.6, d = h * r.range(0.24, 0.4), y = h * r.range(0.76, 0.95), p = [Math.cos(a) * d, y, Math.sin(a) * d]; k.strut([Math.cos(a) * w * 0.35, h * 0.5, Math.sin(a) * w * 0.35], p, h * 0.03, bark, 3, h * 0.008); puff(k, p[0], y, p[2], h * 0.15, tones, { ry: h * 0.055, n: 5, rows: 3 }); sprays(k, p[0], y, p[2], h * 0.15, h * 0.06, 5, h * 0.07, tones, { up: 0.3 }); } return; }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r() * 0.4; k.tube([[Math.cos(a) * w * 0.75, h * 0.4, Math.sin(a) * w * 0.75], [Math.cos(a) * w * 1.08, h * 0.12, Math.sin(a) * w * 1.08], [Math.cos(a) * w * 1.9, -0.5, Math.sin(a) * w * 1.9]], h * 0.016, bark, 5, h * 0.014); }
  const ends = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r() * 0.5; limbs(k, [Math.cos(a) * w * 0.4, h * 0.5, Math.sin(a) * w * 0.4], norm([Math.cos(a), r.range(0.5, 1.3), Math.sin(a)]), h * 0.17, h * 0.027, 2, bark, { spread: 0.7, bend: 0.5, min: 0.05, sides: 5 }, ends); }
  for (const e of ends) if (!e[3] || r.chance(0.3)) { const R = h * r.range(0.05, 0.085); puff(k, e[0], e[1] + R * 0.3, e[2], R, tones, { ry: R * 0.5, n: 6 }); sprays(k, e[0], e[1] + R * 0.3, e[2], R, R * 0.5, 8, h * 0.032, tones, { up: 0.3 }); }
  k.lamp(w * 1.4, 1.2, w * 1.5, 0xffa050, 1.8, 17, 'candle'); k.light(-w * 1.8, 2.5, w * 1.6, k.pal.accent, 1.5, 15);
  const hang = ends.filter((e) => !e[3] && e[2] > 0); for (let i = 0; i < Math.min(7, hang.length); i++) lantern(k, ...hang[i].slice(0, 3), r.pick([k.pal.window, k.pal.accent]), 0.7, r.range(0.8, 2.6));
}

function acacia(k, o) {
  const { r } = o, full = o.role === 'mid', h = full ? r.range(9, 13) : r.range(5, 8), c = r.pick([0x5f7440, 0x74803e]), tones = leafTones(k, c, 0.1), bark = barkOf(k, 0x4a3a34), lx = r.range(-0.14, 0.14) * h;
  k.tube([[0, -0.4, 0], [lx, h * 0.3, 0], [lx * 0.7, h * 0.5, 0]], h * 0.032, bark, full ? 6 : 3, h * 0.022);
  const n = full ? 15 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, d = h * 0.62 * Math.sqrt(i / n), y = h * (0.97 - 0.13 * (d / h) - r() * 0.1), x = lx + Math.cos(a) * d, z = Math.sin(a) * d * 0.9, R = h * r.range(0.17, 0.24) * (full ? 0.85 : 1); k.tube([[lx * 0.7, h * 0.48, 0], [(x + lx) * 0.5, h * 0.72, z * 0.45], [x, y, z]], h * 0.013, bark, 3, 0.04); puff(k, x, y, z, R, tones, { ry: R * 0.24, n: full ? 8 : 5, rows: full ? 4 : 3 }); sprays(k, x, y, z, R * 1.05, R * 0.28, full ? 40 : 4, h * (full ? 0.035 : 0.07), tones, { up: 0.3 }); }
  if (full) { k.light(1, 2, 4, 0xffa050, 1.7, 15, 'candle'); fireflies(k, 0, 0.5, 3, 14, 3, 4, 7); }
}

function bamboo(k, o) {
  const { r } = o, near = o.role === 'near', full = rich(o), [lo, mid, hi] = leafTones(k, r.pick([0x6f9a4a, 0x5a8f52, 0x8a9a48]), 0.5, 0.1), cane = r.pick([0x7fa056, 0x9aa65a, 0x5f8a50]), A = k.mat('wood', tint(k, cane, 0.12), undefined, 0.5, 0.12), B = k.mat('matte', tint(k, shade(cane, 1.4), 0.1), undefined, 0.5, 0.12);
  const n = near ? r.int(2, 4) : full ? 32 : 5, W = near ? 2 : full ? 13 : 3;
  for (let i = 0; i < n; i++) {
    const x = r.range(-W / 2, W / 2), z = near ? r.range(-0.6, 0.6) : r.range(-2.5, 2.5) * (full ? 1.6 : 1), h = near ? r.range(9, 13) : (full ? r.range(9, 17) : r.range(7, 12)), l = r.range(-0.16, 0.16) * h, w = near ? r.range(0.07, 0.11) : full ? 0.13 : 0.13, y0 = full && !near ? drop(k, o, x, z) : 0;
    const at = (t) => [x + l * t * t, y0 + h * t * (1 - 0.06 * t), z]; k.tube([at(-0.03), at(0.35), at(0.7), at(1)], w, A, near || close(o) ? 6 : 3, w * 0.35);
    if (near || full) for (let j = 1; j < (near ? 18 : 6); j++) { const t = j / (near ? 18 : 6), p = at(t); k.cyl(p[0], p[1], p[2], w * 1.2, w * 1.2, near ? 0.05 : 0.1, near ? 6 : 4, B, null); }
    const q = near ? 40 : close(o) ? 34 : full ? 15 : 11; for (let j = 0; j < q; j++) { const t = near ? r.range(0.5, 1) : r.range(0.38, 1.02), p = at(t), a = r() * TAU, d = r.range(0.3, near ? 1 : 1.5) * (1.3 - t * 0.6), s = near ? 0.38 : close(o) ? 0.55 : full ? 0.8 : 1.15, X = p[0] + Math.cos(a) * d, Z = p[2] + Math.sin(a) * d, Y = p[1] - d * 0.15; leafTri(k, [X, Y + s * 0.13, Z], [X, Y - s * 0.13, Z + 0.06], [X + Math.cos(a) * s, Y - s * r.range(0.2, 0.8), Z + Math.sin(a) * s], [Math.cos(a) * 0.4, 0.8, 0.5], r.pick([lo, mid, mid, hi, hi])); }
  }
  if (full && !near) { k.light(0, 2, 3, k.pal.window, 1.5, 14, 'candle'); k.light(-4, 6, 3, k.pal.accent, 0.9, 13, 'breathe'); for (const x of [-3.4, 2.6]) { k.box(x, 0, 4.2, 0.6, 0.5, 0.6, k.mat('stone', 0x777a86)); k.box(x, 0.5, 4.2, 0.4, 0.45, 0.4, k.mat('glow', k.pal.window, k.pal.window, 0.45)); k.hip(x, 0.95, 4.2, 0.6, 0.35, 0.6, k.mat('stone', 0x6a6d7a), 0.12, 0.2); k.glow(x, 0.7, 4.5, k.pal.window, 1.1, 'candle'); } fireflies(k, 0, 0.8, 3.5, 12, 4, 3, 8); }
}

// --- wet places ------------------------------------------------------------
function moss(k, r, x, y, z, l, m, seg = 3) { const w = l * 0.12 + 0.06, p = []; for (let i = 0; i <= seg; i++) p.push([x + r.range(-0.08, 0.08) * l, y - (l * i) / seg, z]); ribbon(k, p, w, 0.01, m, { sway: 0.9, sway0: 0.1, mid: w * 0.5 }); }

function mangrove(k, o) {
  const { r } = o, near = o.role === 'near' || close(o), full = rich(o) || near; surface(k, o);
  const tones = leafTones(k, r.pick([0x3f7048, 0x4d7a4a, 0x356a58]), 0.12), bark = barkOf(k, 0x5a4a44), h = o.role === 'near' ? 2.6 : near ? r.range(5, 8) : full ? r.range(10, 14) : r.range(5, 8), y0 = h * r.range(0.26, 0.34);
  const n = full ? 17 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.4, d = h * r.range(0.16, 0.36), c = Math.cos(a), s = Math.sin(a); k.tube(full ? [[c * 0.06 * h * 0.3, y0 * r.range(0.9, 1.4), s * 0.02 * h], [c * d * 0.5, y0 * 0.92, s * d * 0.5], [c * d * 0.85, y0 * 0.5, s * d * 0.85], [c * d, -1.6, s * d]] : [[0, y0 * 1.1, 0], [c * d * 0.7, y0 * 0.7, s * d * 0.7], [c * d, -1.2, s * d]], h * 0.014 + 0.03, bark, full ? 5 : 3, 0.04); }
  if (!full) { broadleaf(k, r, h, { w: 0.52, base: 0.5, flat: 0.8, tones, bark, trunk: 0.03, lumps: 4, leaf: 28, n: 5, rows: 3, size: 0.085 }); return; }
  k.tube([[0, y0, 0], [r.range(-0.4, 0.4), h * 0.5, 0], [0, h * 0.66, 0]], h * 0.04, bark, 7, h * 0.025); const ends = []; for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); limbs(k, [0, h * r.range(0.4, 0.6), 0], norm([Math.cos(a), 0.6, Math.sin(a)]), h * 0.24, h * 0.02, near ? 1 : 2, bark, { bend: 0.5, sides: 4 }, ends); }
  const mo = k.mat('leaf', tint(k, 0x74806a), tint(k, 0x8a9a80), 0.5, 1); for (const e of ends) { const R = h * r.range(0.09, 0.13); puff(k, e[0], e[1], e[2], R, tones, { ry: R * 0.6, n: 6 }); sprays(k, e[0], e[1], e[2], R, R * 0.6, near ? 4 : 13, h * 0.04, tones); if (r.chance(0.4)) moss(k, r, e[0], e[1], e[2] + R * 0.6, h * r.range(0.1, 0.22), mo); }
  if (!near) { k.light(0, 1.5, 2.5, k.pal.accent, 1.7, 14, 'breathe'); glowcaps(k, r, 9, h * 0.32, 0.4, y0 * 0.6); fireflies(k, 0, 0.6, 3, 12, 5, 5, 10); }
}
// Little luminous mushrooms stuck on wood and mud.
export function glowcaps(k, r, n, w, s, h = 0.3) { const c = r.pick([k.pal.accent, k.pal.accent2]), m = k.mat('glow', c, c, 0.4), st = k.mat('matte', 0xbfb6a8); for (let i = 0; i < n; i++) { const x = r.range(-w, w), z = r.range(-w, w) * 0.6 + 0.6, y = r() * h, q = s * r.range(0.6, 1.3); k.strut([x, y - 0.3, z], [x, y + q * 0.8, z], q * 0.12, st, 3); k.cone(x, y + q * 0.65, z, q * 0.55, q * 0.45, 6, m); if (i % 3 === 0) k.glow(x, y + q * 0.8, z, c, q * 2.4, 'breathe', 0.7); } }

// Slim Mediterranean columns, or swollen bald cypress hung with moss in the swamp.
function cypress(k, o) {
  const { r } = o; if (o.layout === 'swamp') return bald(k, o); curb(k, o, 0.55);
  const c = r.pick([0x24523f, 0x2f5a40, 0x1f4a46]), one = (h, full) => {
    const t = leafTones(k, c, 0.14, 0.2), w = h * r.range(0.075, 0.1), n = full ? 9 : 6; k.cyl(0, -0.4, 0, h * 0.018, h * 0.018, h * 0.1, full ? 6 : 3, barkOf(k, 0x4a3830));
    for (let i = 0; i < n; i++) { const q = i / (n - 1), y = h * (0.12 + 0.78 * q), R = w * Math.pow(Math.sin(Math.PI * (0.22 + 0.72 * q)), 0.8) * r.range(0.92, 1.1) + 0.05; puff(k, r.range(-0.1, 0.1) * w, y, 0, R, t, { ry: h * 0.1, n: full ? 7 : 5, rows: 4, jag: 0.15 }); }
    const m = full ? 170 : 36; for (let i = 0; i < m; i++) { const q = r(), y = h * (0.06 + 0.86 * q), a = r() * TAU, R = w * Math.pow(Math.sin(Math.PI * (0.2 + 0.74 * q)), 0.8), l = h * (full ? 0.035 : 0.075), cx = Math.cos(a), s = Math.sin(a); leafTri(k, [cx * R - s * l * 0.25, y, s * R + cx * l * 0.25], [cx * R + s * l * 0.25, y, s * R - cx * l * 0.25], [cx * (R + l * 0.25), y + l * 1.3, s * (R + l * 0.25)], [cx, 0.3, s], r.pick(t)); }
    leafTri(k, [-w * 0.3, h * 0.92, 0], [w * 0.3, h * 0.92, 0], [0, h * 1.04, 0], [0, 0.6, 0.8], t[2]);
  };
  if (o.role === 'near') { foreground(k, o); return one(r.range(2.4, 3.4), true); } if (!rich(o)) return one(r.range(8, 13), false);
  const n = r.int(4, 6), h = r.range(12, 17); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r.range(3.2, 4), z = r.range(-1.5, 0.5); k.at(x, drop(k, o, x, z), z, 0, 1, () => one(h * r.range(0.8, 1.05), true)); }
  for (const x of [-5, 0, 5]) k.lamp(x + r.range(-0.4, 0.4), 0.7 + drop(k, o, x, 3), 3, k.pal.window, 0.8, 11, 'candle');
}
function bald(k, o) {
  const { r } = o, near = o.role === 'near', full = rich(o) || close(o), h = near ? 13 : rich(o) ? r.range(15, 21) : r.range(9, 15), bark = barkOf(k, 0x6a5a56), tones = leafTones(k, r.pick([0x5a7048, 0x6f6a40, 0x4a6a50]), 0.15), w = near ? 0.38 : h * 0.045; surface(k, o);
  const lx = r.range(-0.05, 0.05) * h; k.lathe(0, 0, 0, [[w * 2.6, -1.6], [w * 1.9, h * 0.03], [w * 1.1, h * 0.12], [w * 0.75, h * 0.3], [w * 0.5, h * 0.72], [w * 0.15, h]], full ? 9 : 4, bark);
  if (full) for (let i = 0; i < 7; i++) { const a = i * 0.9 + r() * 0.4; k.tube([[Math.cos(a) * w * 0.8, h * 0.14, Math.sin(a) * w * 0.8], [Math.cos(a) * w * 1.9, h * 0.02, Math.sin(a) * w * 1.9], [Math.cos(a) * w * 3.2, -1.4, Math.sin(a) * w * 3.2]], w * 0.35, bark, 4, w * 0.3); }
  const mo = k.mat('leaf', tint(k, 0x7c8874), tint(k, 0x9aa890), 0.5, 1), n = near ? 6 : full ? 13 : 5;
  for (let i = 0; i < n; i++) { const t = near ? r.range(0.4, 0.8) : 0.45 + 0.52 * (i / (n - 1)), a = i * 2.4 + r(), d = h * (near ? 0.14 : 0.24) * (1.25 - t) * 1.5, x = Math.cos(a) * d, z = Math.sin(a) * d * (near ? 0.3 : 0.8), y = h * t; k.strut([0, y - h * 0.02, 0], [x, y, z], w * 0.22, bark, 3, 0.03); const R = h * 0.1 * (1.3 - t * 0.5) * (near ? 0.4 : 1); puff(k, x, y + R * 0.1, z, R, tones, { ry: R * 0.32, n: full ? 7 : 5, rows: 3 }); sprays(k, x, y, z, R, R * 0.35, full ? 16 : 3, h * (full ? 0.035 : 0.06), tones, { up: 0.2 }); for (let j = 0; j < (full ? 5 : 2); j++) moss(k, r, x * r.range(0.4, 1.2), y - 0.1, z + R * r.range(-0.5, 0.8), h * r.range(0.07, 0.2) * (near ? 0.5 : 1), mo, 2); }
  if (rich(o) && !near) { k.light(0, 1.5, 3, k.pal.accent, 1.7, 15, 'breathe'); glowcaps(k, r, 8, w * 2.6, 0.4, h * 0.1); fireflies(k, 0, 0.6, 3, 13, 6, 5, 11); for (let i = 0; i < 6; i++) { const x = r.range(-5, 5); k.cone(x, -0.8, r.range(1, 4), 0.35, r.range(1.3, 2.6), 5, bark); } }
}

// --- dry places ------------------------------------------------------------
function saguaro(k, r, h, full, m, rib, bloom) {
  const n = full ? 10 : 5, w = h * r.range(0.055, 0.072), dome = (x, y, z, q) => { const c = full ? 10 : 5; k.sphere(x, y, z, q, m, { ry: q * 1.1, n: c, rows: full ? 3 : 2, from: 0.5 }); };
  const col = (pts, a) => { k.tube(pts, a, m, n, a * 0.92); const e = pts[pts.length - 1]; dome(e[0], e[1], e[2], a * 0.92); if (full) { for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; k.tube(pts.map((p) => [p[0] + Math.cos(t) * a * 0.97, p[1], p[2] + Math.sin(t) * a * 0.97]), 0.045, rib, 3); } for (let i = 0; i < 6; i++) { const t = i * 1.05; k.sphere(e[0] + Math.cos(t) * a * 0.6, e[1] + a * 0.72, e[2] + Math.sin(t) * a * 0.6, a * 0.26, bloom, { n: 5, rows: 3 }); } } };
  col([[0, -0.4, 0], [0, h * 0.5, 0], [r.range(-0.02, 0.02) * h, h, 0]], w); const arms = full ? r.int(3, 5) : r.int(1, 3);
  for (let i = 0; i < arms; i++) { const s = i % 2 ? -1 : 1, a = (i % 2 ? Math.PI : 0) + r.range(-0.7, 0.7), y = h * r.range(0.32, 0.55), d = w * r.range(3, 4.4), u = h * r.range(0.18, 0.36), c = Math.cos(a), q = Math.sin(a); col([[c * w * 0.6, y, q * w * 0.6], [c * d * 0.85, y + w * 0.35, q * d * 0.85], [c * d, y + w * 1.4, q * d], [c * d, y + u, q * d]], w * 0.68); }
}
function pear(k, r, s, m, bloom, full) { // prickly pear paddles
  const pad = (x, y, z, q, a, d) => { const c = Math.cos(a), n = Math.sin(a), pts = full ? 9 : 6, ids = [], N = [n * 0.5, 0.3, 0.9]; for (let i = 0; i < pts; i++) { const t = (i / pts) * TAU, u = Math.sin(t) * q * 0.62, v = q * (1 - Math.cos(t)); ids.push(k.vert(x + u * c - v * n * 0.6, y + v, z + u * 0.3 + (d % 2) * 0.06, ...N, u, v, m)); } for (let i = 2; i < pts; i++) k.face(ids[0], ids[i - 1], ids[i]); const T = [x - 2 * q * n * 0.6, y + 2 * q * 0.92, z]; if (d) for (const e of [-1, 1]) if (r.chance(0.86)) pad(T[0] + e * q * 0.35, T[1] - q * 0.2, z + e * 0.1, q * r.range(0.68, 0.85), a - e * r.range(0.3, 0.8), d - 1); else if (full) k.sphere(T[0], T[1], T[2], q * 0.2, bloom, { n: 5, rows: 3 }); };
  for (let i = 0; i < 3; i++) pad((i - 1) * s * 1.1, -0.1, r.range(-0.3, 0.3), s * r.range(0.8, 1.1), (1 - i) * 0.4, 2);
}
function cactus(k, o) {
  const { r } = o, near = o.role === 'near', g = r.pick([0x4f7f55, 0x5f8a58, 0x47796a]), m = k.mat('matte', tint(k, g, 0.12)), rib = k.mat('matte', tint(k, shade(g, 1.35), 0.1)), bl = r.pick([0xff7fb0, 0xffd06a, 0xfff0e0]), bloom = k.mat('glow', bl, bl, 0.12);
  if (o.role === 'scatter') { if (r.chance(0.55)) return saguaro(k, r, r.range(3.5, 7.5), close(o), m, rib, bloom); return pear(k, r, r.range(0.5, 0.9), m, bloom, close(o)); }
  if (near) foreground(k, o); if (near) return r.chance(0.5) ? saguaro(k, r, r.range(2.4, 3.6), true, m, rib, bloom) : pear(k, r, 0.55, m, bloom, true);
  saguaro(k, r, r.range(9, 12), true, m, rib, bloom); k.at(-5.5, drop(k, o, -5.5, -1), -1, 1, 0.62, () => saguaro(k, r, 9, true, m, rib, bloom)); k.at(4.8, drop(k, o, 4.8, 1.5), 1.5, 0, 1, () => pear(k, r, 0.95, m, bloom, true));
  for (let i = 0; i < 4; i++) { const x = r.range(-7, 7), z = r.range(1, 4), q = r.range(0.4, 0.8); k.sphere(x, drop(k, o, x, z) + q * 0.6, z, q, m, { n: 9, rows: 5, ry: q * 0.9 }); k.sphere(x, drop(k, o, x, z) + q * 1.45, z, q * 0.3, bloom, { n: 6, rows: 3 }); }
  k.light(0, 3, 5, k.pal.accent, 1.4, 15); k.lamp(2.2, 0.7, 3.4, 0xffa050, 1, 12, 'candle');
}
function joshua(k, o) {
  const { r } = o, full = rich(o), near = o.role === 'near', h = near ? r.range(2.4, 3.2) : full ? r.range(8, 11) : r.range(4.5, 7.5), m = barkOf(k, 0x6a5548), g = tint(k, r.pick([0x6f8a50, 0x7f8a4a]), 0.1), hi = k.mat('matte', shade(g, 1.35)), lo = k.mat('matte', shade(g, 0.7)), ends = []; if (near) foreground(k, o);
  limbs(k, [0, -0.3, 0], [r.range(-0.1, 0.1), 1, 0], h * (full ? 0.33 : 0.42), h * 0.05, full ? 3 : 1, m, { split: 2, spread: 0.95, lift: 0.35, bend: 0.35, shrink: 0.68, sides: full ? 6 : 3, min: h * 0.022, segs: full ? 3 : 2 }, ends);
  if (!full) ends.push([0, h * 0.42, 0, 0]);
  for (const e of ends) if (!e[3]) { const n = full ? 34 : 14, s = h * (full ? 0.085 : 0.15); for (let i = 0; i < n; i++) { const a = i * 2.4, sy = 1 - 1.5 * (i / n), sr = Math.sqrt(1 - Math.min(1, sy * sy)), d = [Math.cos(a) * sr, sy, Math.sin(a) * sr], q = s * 0.11; leafTri(k, [e[0] - Math.sin(a) * q, e[1], e[2] + Math.cos(a) * q], [e[0] + Math.sin(a) * q, e[1] + q, e[2] - Math.cos(a) * q], [e[0] + d[0] * s, e[1] + d[1] * s, e[2] + d[2] * s], [d[0], d[1] + 0.3, d[2]], sy > 0 ? hi : lo); } }
  if (full && !near) { k.light(0, 2.2, 4.5, k.pal.window, 1.6, 14, 'candle'); const c = k.mat('matte', tint(k, 0x8a7a50)); for (let i = 0; i < 60; i++) { const x = r.range(-7, 7), z = r.range(-3, 4), y = drop(k, o, x, z); leafTri(k, [x - 0.06, y, z], [x + 0.06, y, z], [x + r.range(-0.3, 0.3), y + r.range(0.3, 0.8), z], [0, 0.7, 0.7], c); } }
}

// --- heroes and wonders ----------------------------------------------------
function giantTree(k, o) {
  const { r } = o, h = r.range(36, 46), kind = r.pick(['lantern', 'spirit', 'home', 'lantern']), bark = k.mat('wood', tint(k, 0x6a5248, 0.18), undefined, 0.5, 0, 0.55), dark = k.mat('wood', tint(k, 0x44342f), undefined, 0.5, 0, 0.55), c = kind === 'spirit' ? mixColor(k.pal.accent, 0x4a8a70, 0.55) : r.pick([0x3f7048, 0x55803f, 0x2f6a58, 0xa8562e, 0xd88aa8]);
  const T = [leafTones(k, c, 0.1), leafTones(k, shade(c, 1.22), 0.1), leafTones(k, shade(c, 0.8), 0.1)], w = h * r.range(0.075, 0.095), tw = r.range(0.5, 1.1) * r.sign(), H = h * 0.4;
  // twisted trunk out of many strands
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6, q = w * (0.62 + 0.75 * Math.pow(1 - t, 3) - 0.16 * t), b = a + tw * t; pts.push([Math.cos(b) * q, H * t - 0.8, Math.sin(b) * q]); } k.tube(pts, w * r.range(0.32, 0.42), i % 3 ? bark : dark, 6, w * 0.25); }
  k.cyl(0, -0.5, 0, w * 0.9, w * 0.6, H, 9, dark);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + r() * 0.3, d = w * r.range(2.3, 4), c1 = Math.cos(a), s = Math.sin(a), b = a + r.range(-0.3, 0.3), y = drop(k, o, Math.cos(b) * d, Math.sin(b) * d); k.tube([[c1 * w * 0.9, h * r.range(0.09, 0.14), s * w * 0.9], [c1 * w * 1.5, h * 0.045, s * w * 1.5], [c1 * w * 2, h * 0.02 + y * 0.4, s * w * 2], [Math.cos(b) * d, y - 0.9, Math.sin(b) * d]], w * 0.34, i % 2 ? bark : dark, 6, 0.2); }
  const ends = [], n = 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.4; limbs(k, [Math.cos(a) * w * 0.3, H * r.range(0.86, 1), Math.sin(a) * w * 0.3], norm([Math.cos(a), r.range(0.35, 1.1), Math.sin(a) * 0.8]), h * 0.25, w * 0.32, 2, bark, { split: 2, spread: 0.7, lift: 0.12, bend: 0.45, min: 0.12, sides: 6 }, ends); }
  limbs(k, [0, H, 0], [0, 1, 0], h * 0.24, w * 0.4, 2, bark, { spread: 0.8, bend: 0.3, min: 0.12, sides: 6 }, ends);
  for (const e of ends) { const R = h * r.range(0.07, 0.11), t = r.pick(T); puff(k, e[0], e[1] + R * 0.3, e[2], R, t, { ry: R * 0.62, n: 8, rows: 5 }); sprays(k, e[0], e[1] + R * 0.3, e[2], R * 1.05, R * 0.68, 17, h * 0.023, t); if (!e[3]) { const a = r() * TAU, q = R * 0.8; puff(k, e[0] + Math.cos(a) * q, e[1] - R * 0.1, e[2] + Math.sin(a) * q, R * 0.62, t, { ry: R * 0.4, n: 6 }); sprays(k, e[0] + Math.cos(a) * q, e[1] - R * 0.1, e[2] + Math.sin(a) * q, R * 0.64, R * 0.42, 6, h * 0.022, t); } }
  // hanging vines, lights in the crown
  const low = ends.filter((e) => !e[3]).sort((a, b) => b[2] - a[2]), v = k.mat('leaf', shade(tint(k, c), 0.9), shade(tint(k, c), 1.4), 0.5, 1); for (const e of low.slice(0, 22)) for (let j = 0; j < 3; j++) moss(k, r, e[0] + r.range(-2, 2), e[1] - 0.6, e[2] + r.range(-1, 1.5), r.range(2, 7), v, 4);
  const cols = kind === 'spirit' ? [k.pal.accent, k.pal.accent2] : [k.pal.window, k.pal.window, k.pal.accent2]; let lit = 0;
  for (const e of low.slice(0, kind === 'spirit' ? 20 : 15)) { const col = r.pick(cols); if (kind === 'spirit') { k.at(e[0], e[1] - r.range(1.5, 4), e[2] + 1, 0, 1, () => k.actor([{ bob: [0.3, 0.7, 0], speed: r.range(0.4, 0.8), phase: r() * 6 }], () => { k.sphere(0, 0, 0, 0.3, k.mat('glow', col, col, 0.6), { n: 6, rows: 4 }); k.glow(0, 0, 0, col, 1.7, 'breathe', 0.8); })); } else lantern(k, e[0], e[1] - 0.4, e[2] + 1, col, r.range(1.1, 1.6), r.range(1.5, 6)); }
  for (const [x, y, z, p] of [[0, h * 0.52, w * 2.6, 2.4], [-h * 0.24, h * 0.5, w, 1.6], [h * 0.24, h * 0.52, w, 1.6]]) k.light(x, y, z, cols[lit++ % cols.length], p, h * 0.42, 'breathe');
  k.light(-w * 1.6, 2.5, w * 2.6, k.pal.window, 2.2, 20, 'candle'); k.light(w * 1.9, 3, w * 2.3, kind === 'spirit' ? k.pal.accent : k.pal.window, 1.8, 18, 'candle');
  if (kind === 'home') { // somebody lives in there
    const z = w * 1.12, wood = k.mat('wood', 0x7a4f34), win = k.mat('glow', k.pal.window, k.pal.window, 0.6); k.at(0, 0, z, 0, 1, () => { k.arch(0, 0, 0.35, 1.7, 3, 0.6, 0.3, wood); k.extrude([[-0.85, 0], [0.85, 0], [0.85, 2], [0.5, 2.7], [0, 2.95], [-0.5, 2.7], [-0.85, 2]], 0, 0.3, k.mat('wood', 0x8a3f34)); k.sphere(0, 2.1, 0.32, 0.26, win, { rz: 0.08, n: 8, rows: 4 }); for (let i = 0; i < 3; i++) k.box(0, -0.7 + i * 0.25, 1.5 - i * 0.4, 2.6 - i * 0.3, 0.25, 0.7, k.mat('stone', 0x7a7a84)); k.lamp(1.6, 2.3, 0.7, k.pal.window, 1, 9, 'candle'); });
    for (const [x, y] of [[-1.7, 6], [1.6, 8.2], [-0.4, 11], [1.9, 4.2]]) { const q = w * (0.98 - y * 0.012) * (1 - Math.abs(x) * 0.05); k.sphere(x, y, q * 0.98, 0.72, win, { rz: 0.25, n: 10, rows: 5 }); k.ring(x, y, q + 0.12, 0.78, 0.13, wood, 12); k.strut([x - 0.7, y, q + 0.24], [x + 0.7, y, q + 0.24], 0.06, wood, 3); k.strut([x, y - 0.7, q + 0.24], [x, y + 0.7, q + 0.24], 0.06, wood, 3); k.glow(x, y, q + 0.6, k.pal.window, 1.7, 'candle', 0.5); }
  } else glowcaps(k, r, 14, w * 2.2, 0.8, 1.4);
  fireflies(k, 0, 1, w * 2.4, h * 0.8, h * 0.45, 8, 16, mixColor(0xe6ff9a, k.pal.accent2, 0.35), 0.45);
}

// A tree that glows from inside: hanging strands with light at the ends.
function glowTree(k, o) {
  const { r } = o, full = rich(o) || close(o), h = rich(o) ? r.range(11, 16) : r.range(4.5, 7), a = r.pick([k.pal.accent, k.pal.accent2]), b = a === k.pal.accent ? k.pal.accent2 : k.pal.accent, bark = k.mat('wood', tint(k, 0x4a4460)), cap = k.mat('skin', mixColor(a, k.pal.ground, 0.55), a, 0.6, 0.08), hot = k.mat('glow', a, a, 0.35, 0.8), lx = r.range(-0.12, 0.12) * h;
  k.tube([[0, -0.4, 0], [lx, h * 0.3, 0], [lx * 0.4, h * 0.62, 0]], h * 0.05, bark, full ? 8 : 3, h * 0.025); const n = full ? 9 : 4;
  for (let i = 0; i < n; i++) { const t = i * 2.4 + r() * 0.5, d = i ? h * r.range(0.16, 0.34) : 0, y = h * (i ? r.range(0.62, 0.86) : 0.95), x = lx * 0.4 + Math.cos(t) * d, z = Math.sin(t) * d, R = h * r.range(0.1, 0.17); k.strut([lx * 0.6, h * 0.5, 0], [x, y, z], h * 0.018, bark, 3, 0.05); k.sphere(x, y - R * 0.1, z, R, cap, { ry: R * 0.55, n: full ? 14 : 6, rows: full ? 5 : 2, from: 0.42 });
    const m = full ? 16 : 5; for (let j = 0; j < m; j++) { const q = (j / m) * TAU, l = h * r.range(0.06, 0.22), sx = x + Math.cos(q) * R * 0.85, sz = z + Math.sin(q) * R * 0.85; ribbon(k, full ? [[sx, y, sz], [sx, y - l * 0.5, sz], [sx, y - l, sz]] : [[sx, y, sz], [sx, y - l, sz]], full ? 0.09 : 0.16, 0.01, hot, { sway: 1, sway0: 0.1 }); if (rich(o) && j % 4 === 0) k.glow(sx, y - l, sz, b, 0.5, 'breathe', 0.9); } }
  if (rich(o)) { k.light(0, h * 0.6, 3, a, 2.2, h * 1.1, 'breathe'); k.light(0, 1.6, 3.4, b, 1.3, 12, 'breathe'); glowcaps(k, r, 10, 4, 0.5, 0.3); fireflies(k, 0, 1, 3, 13, h * 0.8, 5, 10, mixColor(b, 0xffffff, 0.3), 0.35); } else k.glow(lx * 0.4, h * 0.8, 0, a, h * 0.4, 'breathe', 0.35);
}

// --- things that hang into view -------------------------------------------
function branchNear(kind) {
  return (k, o) => {
    const { r } = o, s = r.sign(), bark = barkOf(k, kind === 'cherry' ? 0x4a3036 : 0x4a3a34), c = kind === 'cherry' ? mixColor(r.pick([0xf4a3c4, 0xf7bcd2]), k.pal.accent, 0.12) : kind === 'maple' ? r.pick([0xc8432c, 0xe08a34]) : 0x2f6350;
    const b = c, tones = kind === 'pine' ? leafTones(k, c, 0.3) : [k.mat('leaf', shade(b, 0.55), shade(b, 0.8), 0.5, 0.3), k.mat('leaf', b, shade(b, 1.25), 0.5, 0.3), k.mat('leaf', shade(b, 1.2), shade(b, 1.5), 0.5, 0.3)];
    k.at(0, ceiling(k, o) - r.range(2.6, 3.4), 0, 0, 1, () => { const ends = [], L = r.range(1.3, 1.9); k.tube([[s * 9, 14, 0], [s * 5.4, 6.4, 0], [s * 3.2, 1.9, 0.1], [s * 0.8, 0.5, 0]], 0.2, bark, 6, 0.06); // rooted far above the frame
      for (const [x, y] of [[s * 3.2, 1.6], [s * 2, 1], [s * 0.8, 0.5]]) limbs(k, [x, y, 0], norm([-s, r.range(-0.7, 0.1), r.range(-0.3, 0.3)]), L * 0.7, 0.045, 1, bark, { spread: 0.7, lift: -0.12, bend: 0.4, min: 0.012, sides: 4 }, ends);
      for (const e of ends) { if (kind === 'pine') for (let i = 0; i < 60; i++) { const a = r() * TAU, l = r.range(0.2, 0.36), t = r.range(-0.5, 0.05); const x = e[0] - s * t, y = e[1] - t * 0.1; leafTri(k, [x, y + 0.015, e[2]], [x, y - 0.015, e[2]], [x + Math.cos(a) * l * 0.8 - s * l * 0.4, y + Math.sin(a) * l, e[2] + r.range(-0.15, 0.15)], [0, 0.6, 0.8], r.pick(tones)); } else sprays(k, e[0], e[1], e[2], 0.5, 0.32, 46, 0.17, tones); }
      if (kind === 'cherry' && r.chance(0.4)) lantern(k, s * 1.6, 0.9, 0.05, k.pal.window, 0.6, 0.5); });
  };
}
function vines(k, o) {
  const { r } = o, m = leafTones(k, r.pick([0x4d7a48, 0x3f7058]), 0.5), stem = k.mat('wood', 0x3a4434), c = r.pick([k.pal.accent, k.pal.accent2]), fl = k.mat('glow', c, c, 0.18, 0.5), n = r.int(3, 6), edge = ceiling(k, o);
  for (let i = 0; i < n; i++) { const x = r.range(-2, 2), z = r.range(-0.8, 0.8), l = r.range(1.6, 4.4), top = edge + 6, pts = []; for (let j = 0; j <= 7; j++) { const t = j / 7; pts.push([x + Math.sin(t * 5 + i) * 0.14, top - (l + 6) * t, z]); } ribbon(k, pts, 0.05, 0.02, stem, { sway: 0.4 });
    for (let j = 0; j < 30; j++) { const t = r.range(0.45, 1), p = pts[Math.floor(t * 7)], q = 0.13 + r() * 0.12, a = r() * TAU, y = p[1] - r() * 0.8; leafTri(k, [p[0], y + 0.05, z], [p[0], y - 0.05, z], [p[0] + Math.cos(a) * q * 1.6, y - q, z + Math.sin(a) * q], [0, 0.5, 0.9], r.pick(m), 0.4 * t, 0.5); if (j % 7 === 0) { k.sphere(p[0] + 0.05, y - 0.1, z + 0.1, 0.06, fl, { n: 5, rows: 3 }); k.glow(p[0], y - 0.1, z + 0.12, c, 0.22, 'breathe', 0.55); } } }
}

const HANG = only('forest', 'valley', 'terraces', 'swamp');
const T = (id, name, size, roles, tags, build, extra) => ({ id, name, size, roles, tags, ...extra, build });
export default [
  T('pine', 'Pines', [6, 14, 6], ['scatter', 'mid', 'near'], { forest: 1, snow: 0.7, mountain: 0.8, nature: 0.7, cozy: 0.3, winterholiday: 0.4 }, pine, never('dunes')),
  T('roundtree', 'Grove', [7, 9, 7], ['scatter', 'mid', 'near'], { nature: 0.8, rural: 0.8, forest: 0.6, cozy: 0.4, suburban: 0.5 }, roundTree, never('dunes', 'alpine')),
  T('oak', 'Old Oak', [16, 16, 14], ['scatter', 'mid'], { nature: 0.7, rural: 0.7, forest: 0.7, medieval: 0.4, childhood: 0.5, cozy: 0.4, lonely: 0.3 }, oak, never('dunes', 'alpine')),
  T('birch', 'Birches', [7, 14, 6], ['scatter', 'mid', 'near'], { forest: 0.8, nature: 0.6, melancholy: 0.5, snow: 0.35, rural: 0.3, light: 0.3 }, birch, never('dunes')),
  T('willow', 'Willow', [13, 13, 12], ['scatter', 'mid', 'near'], { melancholy: 0.9, nature: 0.6, water: 0.5, romance: 0.5, dreamy: 0.5, eastern: 0.3 }, willow, never('dunes', 'alpine')),
  T('cherry', 'Cherry Blossoms', [12, 10, 10], ['scatter', 'mid', 'near'], { flower: 1, eastern: 1, romance: 0.7, hope: 0.4, dreamy: 0.4, sacred: 0.3 }, cherry, never('dunes')),
  T('maple', 'Maples', [12, 11, 10], ['scatter', 'mid', 'near'], { forest: 0.6, eastern: 0.5, melancholy: 0.5, rural: 0.5, nature: 0.5, cozy: 0.4, suburban: 0.4 }, maple, never('dunes', 'alpine')),
  T('deadtree', 'Hanging Tree', [11, 14, 10], ['scatter', 'mid', 'near'], { spooky: 1, dark: 0.8, war: 0.5, lonely: 0.5, melancholy: 0.4, gothic: 0.5, danger: 0.3 }, deadTree, never()),
  T('baobab', 'Baobab', [16, 18, 14], ['scatter', 'mid'], { desert: 0.6, animal: 0.7, nature: 0.4, ancient: 0.5, travel: 0.3, childhood: 0.2 }, baobab, only('dunes', 'canyon', 'valley', 'coast', 'lake', 'skyisles')),
  T('acacia', 'Acacias', [13, 11, 10], ['scatter', 'mid'], { animal: 0.8, desert: 0.5, travel: 0.4, nature: 0.3, roadtrip: 0.2 }, acacia, only('dunes', 'canyon', 'valley', 'coast', 'lake')),
  T('palm', 'Palms', [11, 14, 8], ['scatter', 'mid', 'near'], { tropical: 1.1, desert: 0.35, luxury: 0.3, jungle: 0.4, retro: 0.3, ocean: 0.3 }, palm, never('alpine', 'forest')),
  T('bamboo', 'Bamboo Grove', [14, 15, 8], ['scatter', 'mid', 'near'], { eastern: 0.9, jungle: 0.6, sacred: 0.4, nature: 0.3, tropical: 0.3 }, bamboo, never('dunes', 'alpine', 'canyon')),
  T('mangrove', 'Mangroves', [10, 12, 10], ['scatter', 'mid', 'near'], { jungle: 0.9, tropical: 0.6, water: 0.5, danger: 0.3, spooky: 0.3, animal: 0.3 }, mangrove, { ...only('swamp'), floats: true }),
  T('cypress', 'Cypresses', [16, 15, 6], ['scatter', 'mid', 'near'], { romance: 0.3, ancient: 0.5, sacred: 0.4, luxury: 0.4, melancholy: 0.4, rural: 0.3, gothic: 0.4, jungle: 0.35, spooky: 0.4 }, cypress, { ...never('alpine', 'dunes', 'forest') }),
  T('cactus', 'Cactus Garden', [14, 11, 7], ['scatter', 'mid', 'near'], { desert: 1.1, roadtrip: 0.6, travel: 0.3, danger: 0.2, lonely: 0.2 }, cactus, only('dunes', 'canyon')),
  T('joshua', 'Joshua Trees', [10, 10, 9], ['scatter', 'mid', 'near'], { desert: 0.9, roadtrip: 0.8, lonely: 0.4, retro: 0.3, travel: 0.3 }, joshua, only('dunes', 'canyon', 'valley')),
  T('giantTree', 'Great Tree', [44, 44, 34], ['hero'], { magic: 0.9, fantasy: 0.9, nature: 0.9, forest: 0.8, sacred: 0.4, childhood: 0.4, dreamy: 0.5, jungle: 0.4, hope: 0.4 }, giantTree, never('dunes', 'street', 'alpine')),
  T('glowtree', 'Lumen Trees', [12, 13, 10], ['scatter', 'mid'], { magic: 0.9, alien: 0.9, fantasy: 0.6, dreamy: 0.6, light: 0.4, crystal: 0.2 }, glowTree, { not: ['undersea', 'street', 'rooftops', 'lavafield', 'floes', 'mirror', 'crater', 'alpine'] }),
  T('cherrybranch', 'Blossom Branch', [4, 4, 1], ['near'], { flower: 0.8, eastern: 0.9, romance: 0.7, hope: 0.3, dreamy: 0.3 }, branchNear('cherry'), { ...HANG, hang: true }),
  T('maplebranch', 'Autumn Branch', [4, 4, 1], ['near'], { forest: 0.4, melancholy: 0.5, eastern: 0.4, rural: 0.4, cozy: 0.3 }, branchNear('maple'), { ...HANG, hang: true }),
  T('pinebranch', 'Pine Bough', [4, 4, 1], ['near'], { forest: 0.7, mountain: 0.6, snow: 0.6, winterholiday: 0.5, cozy: 0.3 }, branchNear('pine'), { ...only('forest', 'valley', 'alpine', 'terraces'), hang: true }),
  T('vines', 'Hanging Vines', [4, 5, 2], ['near'], { jungle: 1, ruins: 0.5, magic: 0.4, forest: 0.4, tropical: 0.4, fantasy: 0.3 }, vines, { ...only('forest', 'swamp', 'terraces'), hang: true }),
];
