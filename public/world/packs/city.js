// Skyscrapers and big apartment blocks, plus everything exported by city2 (streets) and city3 (landmarks, machines, fairground).
import { mixColor, shade } from '../kit.js';
import { tint, lit, neonMat, Q, B, slab, disc, skin, pane, text, board, neon, person, car, awning, door, room, wallWith, roofKit, tank, dish, aerial, acUnit, pavement, trafficGlow, far, wire, lampPost, WARM, CREAM, SHAPES } from './city-parts.js';
import streets from './city2.js';
import landmarks from './city3.js';

const back = (kind, build) => (k, o) => { if (o.role === 'back') { o.n0 = k.n; far(k, o, kind); } else build(k, o); };
const BODY = [0x3d4766, 0x4b4866, 0x35505f, 0x544a55, 0x42505a, 0x4a5574];
const high = (o, a, b, c, d) => (o.role === 'hero' ? o.r.range(c, d) : o.r.range(a, b));

// Tall lit entrance hall; the wall above starts at height h.
function lobby(k, r, w, d, h, col, warm = r.pick([0xffc88a, 0xffe2b8, 0xa8d8f0])) {
  const f = d / 2, n = Math.max(3, Math.round(w / 3.4));
  B(k, 0, 0, -1.4, w, h, d - 3, col); room(k, 0, 0.25, f - 0.4, w - 1, h - 0.7, 2.4, warm); B(k, 0, 0, -0.1, w, 0.25, d, col); slab(k, 0, h - 0.5, 0, w + 0.5, 0.6, d + 0.6, col);
  for (let i = 0; i <= n; i++) B(k, -w / 2 + 0.4 + ((w - 0.8) * i) / n, 0, f - 0.2, 0.55, h - 0.4, 0.5, col);
  const dk = k.mat('matte', 0x1c1a26), dx = r.range(-w / 4, w / 4); B(k, dx, 0.25, f - 2.2, 2.6, 1.05, 0.5, k.mat('marble', 0x8a8090)); person(k, r, dx, 0.7, f - 2.6, 1.7, { flat: true }); Q(k, dx - 1.6, h * 0.5, dx + 1.6, h * 0.5 + 0.9, f - 2.7, lit(k, k.pal.accent, 0.1));
  for (const s of [-1, 1]) { const px = dx + s * w * 0.3; if (Math.abs(px) < w / 2 - 1) { B(k, px, 0.25, f - 1.6, 0.5, 0.55, 0.4, dk); disc(k, px, 1.5, f - 1.5, 0.65, 7, k.mat('leaf', 0x24432f, 0x4a7a4a)); } }
  slab(k, 0, h * 0.62, f + 0.9, 4.2, 0.22, 2, k.mat('metal', 0x59607a), lit(k, warm, 0.3)); k.light(0, h * 0.5, f + 1.6, warm, 1.3, 15);
}
const mast = (k, x, y, z, h, m, blink = true) => { k.cyl(x, y, z, 0.28, 0.07, h, 5, m); for (const t of [0.35, 0.6]) k.cyl(x, y + h * t, z, 0.42, 0.42, 0.16, 5, m); if (blink) k.glow(x, y + h, z, 0xff4a4a, 1.5, 'blink'); };

function tower(k, o) {
  const { r } = o, w = r.range(12, 17), d = r.range(9, 12), h = high(o, 26, 60, 48, 78), base = tint(k, r.pick(BODY)), trim = k.mat('metal', shade(base, 1.55)), dark = k.mat('matte', shade(base, 0.7)), f = d / 2;
  const s = { type: 'office', base, cw: r.pick([1.2, 1.4, 1.7, 2.6]), ch: r.range(2.5, 3.2), mood: r.range(0.2, 0.75) }, lob = 5.2, kind = r.int(0, 5), c = r.pick([k.pal.accent, k.pal.accent2]);
  lobby(k, r, w, d, lob, k.mat('stone', shade(base, 1.2)));
  let top = h, tw = w;
  if (kind === 0) { // slab with a blind service core and one light line
    const cx = r.sign() * w * 0.32; skin(k, r, 0, lob, 0, w, h - lob, d, s); B(k, cx, lob, 0.35, w * 0.2, h - lob + 3, d, dark); Q(k, cx - 0.12, lob + 2, cx + 0.12, h + 2.4, f + 0.4, lit(k, k.pal.window, 0.3));
    for (let y = lob + 10; y < h; y += r.range(9, 15)) B(k, 0, y, 0, w + 0.3, 0.45, d + 0.3, trim);
  } else if (kind === 1) { // setbacks with terraces
    let y = lob, dd = d; const n = r.int(2, 4);
    for (let i = 0; i < n; i++) { const p = ((h - lob) / n) * r.range(0.85, 1.15); skin(k, r, 0, y, 0, tw, p, dd, s); y += p; B(k, 0, y, 0, tw + 0.5, 0.55, dd + 0.5, trim); if (i < n - 1) { for (let j = 0; j < 3; j++) k.blob(r.range(-tw / 2 + 1, tw / 2 - 1), y + 0.9, dd / 2 - 0.4, 0.7, k.mat('leaf', 0x24432f, 0x4a7a4a, 0.5, 0.05), { n: 5, rows: 3 }); Q(k, -tw / 2, y - 0.12, tw / 2, y, dd / 2 + 0.3, lit(k, CREAM, 0.1)); } tw *= r.range(0.68, 0.84); dd *= 0.86; }
    top = y;
  } else if (kind === 2) { // two shafts and a skybridge
    const a = w * 0.46, h2 = h * r.range(0.62, 0.85), q = r.sign(); skin(k, r, -q * (w - a) / 2, lob, 0, a, h - lob, d, s); skin(k, r, q * (w - a) / 2, lob, -0.5, a, h2 - lob, d - 1, { ...s, mood: s.mood * 0.6 });
    for (let y = lob + r.range(8, 12); y < h2 - 4; y += r.range(9, 14)) { slab(k, 0, y, 0, w * 0.1 + 1, 2.4, d * 0.4, trim, lit(k, k.pal.window, 0.2)); Q(k, -w * 0.05 - 0.4, y + 0.5, w * 0.05 + 0.4, y + 1.9, d * 0.2 + 0.05, lit(k, shade(k.pal.window, 0.8), 0)); }
    B(k, q * (w - a) / 2, h2, -0.5, a + 0.4, 0.7, d - 0.6, trim); roofKit(k, r, q * (w - a) / 2, h2 + 0.3, -0.5, a, d - 1, { rich: 0.2, tanks: 0.2 }); tw = a; k.push(); k.translate(-q * (w - a) / 2, 0, 0); mast(k, 0, h, 0, r.range(5, 11), trim); k.pop(); return trafficGlow(k, r, o, w, d);
  } else if (kind === 3) { // round tower with bright rings
    const R = w * 0.44; let y = lob; const n = r.int(4, 6); for (let i = 0; i < n; i++) { const p = (h - lob) / n; k.cyl(0, y, 0, R, R, p - 0.5, 18, k.mat('office', base, k.pal.window, r.pick([0.08, 0.2, 0.32, 0.6]) * (0.5 + s.mood), 0, 0.66), trim); k.cyl(0, y + p - 0.5, 0, R + 0.25, R + 0.25, 0.5, 18, i % 2 ? trim : lit(k, shade(c, 0.8), 0.05)); y += p; }
    k.cyl(0, y, 0, R * 0.7, R * 0.62, 3, 14, dark); mast(k, 0, y + 3, 0, r.range(5, 10), trim); return trafficGlow(k, r, o, w, d);
  } else if (kind === 4) { // vertical fins
    skin(k, r, 0, lob, 0, w, h - lob, d, s); const n = Math.round(w / 2.4); for (let i = 0; i <= n; i++) B(k, -w / 2 + (w * i) / n, lob - 0.4, f + 0.18, 0.34, h - lob + 2.4, 0.5, trim); Q(k, -w / 2, h + 0.4, w / 2, h + 1.6, f - 0.1, lit(k, shade(c, 0.6), 0), lit(k, c, 0.15)); k.glow(0, h + 1, f + 0.6, c, w * 0.5, 'breathe', 0.35);
  } else { // concrete balcony bands
    skin(k, r, 0, lob, 0, w, h - lob, d, { ...s, type: 'cozy', cw: 2.8, ch: 3.3 }); for (let y = lob; y < h; y += 3.3) B(k, 0, y, 0.25, w + 0.4, 0.85, d + 0.4, k.mat('stone', shade(base, 1.2)));
  }
  if (r.chance(0.45)) { B(k, 0, top, 0, tw * 0.55, 3.4, d * 0.5, dark); const word = r.pick(['NOVA', 'ORBIT', 'HALO', 'METRO', 'ATLAS', 'LUMEN', 'VEGA', 'ECHO']), px = Math.min(0.5, (tw * 0.8) / (word.length * 6)); text(k, word, 0, top + 3.7, d * 0.25, px, neonMat(k, c)); for (const x of [-1, 0, 1]) k.strut([x * tw * 0.22, top + 3, d * 0.2], [x * tw * 0.22, top + 3.8 + px * 6, d * 0.2], 0.07, trim, 3); k.glow(0, top + 5, d * 0.4, c, tw * 0.5, 'steady', 0.35); }
  else roofKit(k, r, 0, top, 0, tw, d * 0.8, { rich: 0.7, tanks: 0.25, body: shade(base, 1.1) });
  if (r.chance(0.55)) mast(k, tw * 0.28 * r.sign(), top, -1, r.range(5, 12), trim);
  trafficGlow(k, r, o, w, d);
}

function glasstower(k, o) {
  const { r } = o, w = r.range(11, 15), d = r.range(10, 12), h = high(o, 36, 66, 60, 92), base = tint(k, r.pick([0x3a5674, 0x33607a, 0x4a4f7e, 0x2f5c66]), 0.15), c = r.pick([k.pal.accent, k.pal.accent2, k.pal.window]), rib = k.mat('metal', shade(base, 1.7)), lob = 5.6, kind = r.int(0, 3);
  lobby(k, r, w, d, lob, k.mat('metal', shade(base, 1.2)), 0xcfeaff);
  const seg = r.int(7, 10), H = h - lob; const at = (t) => (kind === 0 ? [w * (1 - 0.45 * t * t), d * (1 - 0.45 * t * t), 0] : kind === 1 ? [w * 0.92, d * 0.92, t] : kind === 2 ? [w * (0.8 + 0.2 * Math.sin(t * 3.1)), d * (0.8 + 0.2 * Math.sin(t * 3.1)), 0] : [w, d, 0]);
  const spin = r.sign() * r.range(0.5, 1.1), ring = (t) => { const [a, b, q] = at(t), an = kind === 1 ? q * spin : 0, C = Math.cos(an), S = Math.sin(an), y = lob + H * t; return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const px = (sx * a) / 2, pz = (sz * b) / 2; return [px * C + pz * S, y, -px * S + pz * C]; }); };
  for (let i = 0; i < seg; i++) {
    const A = ring(i / seg), Z = ring((i + 1) / seg), busy = r() < 0.35 ? r.range(0.45, 0.8) : r.range(0.05, 0.25);
    for (const [p, q] of [[0, 1], [1, 2], [3, 0]]) {
      const u = 1.55 * Math.round(Math.hypot(A[p][0] - A[q][0], A[p][2] - A[q][2]) / 1.35), v0 = Math.round((H * i) / seg / 2.7) * 2.3, v1 = Math.round((H * (i + 1)) / seg / 2.7) * 2.3;
      k.poly([A[p], A[q], Z[q], Z[p]], k.mat('office', base, mixColor(k.pal.window, 0xcfe8ff, 0.3), busy * (q === 1 ? 1 : 0.6)), [[0, v0], [u, v0], [u, v1], [0, v1]]);
      const g = k.mat('metal', i % 2 ? shade(base, 1.5) : shade(base, 1.2)), O = (P) => [P[0] * 1.012, P[1], P[2] * 1.012]; k.poly([O(Z[p]), O(Z[q]), O([Z[q][0], Z[q][1] + 0.28, Z[q][2]]), O([Z[p][0], Z[p][1] + 0.28, Z[p][2]])], g);
    }
    for (const p of [0, 1]) k.strut(A[p], Z[p], 0.11, i > seg * 0.4 || kind === 1 ? neonMat(k, c) : rib, 3);
  }
  const T = ring(1), y = lob + H; if (kind === 3) { // sliced crown
    const tall = r.range(7, 13), q = r.sign(), X = (i) => (q > 0 ? T[i] : T[[1, 0, 3, 2][i]]); const E = [X(0)[0], y + tall, X(0)[2]], F = [X(3)[0], y + tall, X(3)[2]], g = k.mat('office', base, k.pal.window, 0.2);
    k.poly([X(0), X(1), E], g, [[0, 0], [9.3, 0], [0, 7]]); k.poly([X(1), X(2), F, E], k.mat('glass', shade(base, 1.3), k.pal.accent2, 0.35)); k.poly([X(3), X(0), E, F], g); k.strut(E, X(1), 0.13, neonMat(k, c), 3); k.glow(...E, 0xff4a4a, 1.4, 'blink');
  } else { k.poly(T, rib); const R = Math.abs(T[0][0]) * 1.1; k.frustum(0, y, 0, R, R, R * 0.7, R * 0.7, 3.4, k.mat('glass', shade(base, 1.4), c, 0.6), rib); k.light(0, y + 3, d * 0.4, c, 1.2, 16); mast(k, 0, y + 3.4, 0, r.range(7, 15), rib); }
  trafficGlow(k, r, o, w, d);
}

function artdeco(k, o) {
  const { r } = o, hero = o.role === 'hero', w = hero ? r.range(20, 26) : r.range(14, 17), d = hero ? 16 : 12, h = high(o, 34, 58, 62, 88), base = tint(k, r.pick([0x7a6a62, 0x8a7a68, 0x6a6474, 0x5c6a72]), 0.18), st = k.mat('stone', shade(base, 1.12), shade(base, 0.8)), tr = k.mat('stone', shade(base, 1.4)), g = k.mat('gold', mixColor(0xd8a850, k.pal.accent, 0.2));
  const up = r.chance(0.6) ? k.pal.window : r.pick([k.pal.accent, k.pal.accent2]), s = { type: 'office', base: shade(base, 0.9), cw: 1.35, ch: 2.9, mood: r.range(0.3, 0.7) };
  // street hall with bronze doors under a stepped arch
  const f = d / 2; B(k, 0, 0, 0, w, 7, d, st); for (const x of [-1, 1]) for (let i = 0; i < 2; i++) { const px = x * (w * 0.24 + i * w * 0.17); Q(k, px - 1, 0.8, px + 1, 4.6, f + 0.05, lit(k, 0xb87838, 0), lit(k, 0xffd090, 0.08)); for (const q of [-0.35, 0.35]) Q(k, px + q - 0.05, 0.8, px + q + 0.05, 4.6, f + 0.09, k.mat('metal', 0x2a2420)); awning(k, px, 5.1, f, 2.5, 0.8, 0.5, shade(up, 0.5), shade(up, 0.4)); }
  for (let i = 0; i < 3; i++) B(k, 0, 0, f + 0.15 + (2 - i) * 0.28, 5.6 - i * 1.1, 6.6 - i * 0.8, 0.5, i === 1 ? g : tr); Q(k, -1.35, 0, 1.35, 4, f + 1.02, lit(k, 0xc07a34, 0), lit(k, 0xffe0a0, 0.25)); for (const q of [-0.68, 0, 0.68]) Q(k, q - 0.06, 0, q + 0.06, 4, f + 1.05, k.mat('metal', 0x2a2018)); disc(k, 0, 4.7, f + 1.04, 0.5, 8, g); k.light(0, 3.4, f + 3, 0xffcf90, 1.5, 15);
  // shafts stepping inwards, with piers running up
  const n = r.int(3, 5); let y = 7, tw = w, td = d;
  for (let i = 0; i < n; i++) {
    const p = (h - 7) * (i ? r.range(0.7, 1) / n : 1.4 / n); skin(k, r, 0, y, 0, tw, p, td, s); const m = Math.max(2, Math.round(tw / 3.6));
    for (let j = 0; j <= m; j++) { const x = -tw / 2 + (tw * j) / m, e = j === 0 || j === m; B(k, x, y - 0.3, td / 2 + 0.1, e ? 1 : 0.5, p + (e ? 0.6 : 1.7), 0.7, j % 2 ? st : tr); }
    if (i < n - 1) for (const x of [-1, 1]) { const ux = x * tw * 0.4, m0 = lit(k, up, 0.25), m1 = k.mat('metal', 0x2a2f3e); for (const v of [-0.5, 0.5]) { k.poly([[ux + v - 0.1, y + p - 4.4, td / 2 + 0.5], [ux + v + 0.1, y + p - 4.4, td / 2 + 0.5], [ux + v + 0.04, y + p - 1.6, td / 2 + 0.5], [ux + v - 0.04, y + p - 1.6, td / 2 + 0.5]], m0); B(k, ux + v, y + p - 4.7, td / 2 + 0.4, 0.4, 0.3, 0.4, m1); } k.glow(ux, y + p - 3.8, td / 2 + 0.9, up, 3, 'steady', 0.42); }
    y += p; B(k, 0, y - 0.7, 0, tw + 0.4, 0.7, td + 0.4, tr); tw *= r.range(0.7, 0.82); td *= 0.84;
  }
  const kind = r.int(0, 2), R = Math.min(tw, td) * 0.5;
  if (kind === 0) { // sunburst arches
    let yy = y; for (let i = 0; i < 5; i++) { const q = R * (1 - i * 0.18), a = R * 0.95; k.lathe(0, yy, 0, [[q, 0], [q * 0.97, a * 0.3], [q * 0.82, a * 0.62]], 8, i % 2 ? g : tr); for (let j = 0; j < 3; j++) { const x = (j - 1) * q * 0.55; k.poly([[x - q * 0.2, yy + 0.1, q * 1.01], [x + q * 0.2, yy + 0.1, q * 1.01], [x, yy + a * 0.62, q * 0.93]], lit(k, up, 0.4)); } yy += a * 0.6; }
    k.cone(0, yy - 0.3, 0, R * 0.3, R * 2.6, 6, g); k.glow(0, yy - R * 0.8, R + 1, up, R * 2.2, 'steady', 0.4); k.glow(0, yy + R * 2.4, 0, 0xffffff, 1.2, 'breathe');
  } else if (kind === 1) { // stepped pyramid with a lantern room
    for (let i = 0; i < 4; i++) { const q = 2 * R * (1 - i * 0.2); B(k, 0, y + i * 1.7, 0, q, 1.7, q, i % 2 ? st : tr); Q(k, -q * 0.4, y + i * 1.7 + 0.15, q * 0.4, y + i * 1.7 + 0.5, q / 2 + 0.05, lit(k, up, 0.3)); } k.cyl(0, y + 6.8, 0, R * 0.42, R * 0.38, 2.6, 8, lit(k, up, 0.25)); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; k.strut([Math.cos(a) * R * 0.44, y + 6.8, Math.sin(a) * R * 0.44], [Math.cos(a) * R * 0.4, y + 9.4, Math.sin(a) * R * 0.4], 0.12, tr, 3); } k.cone(0, y + 9.4, 0, R * 0.6, 3, 8, g); mast(k, 0, y + 12, 0, 6, g); k.light(0, y + 8, R, up, 2, 18);
  } else { // copper hip roof
    k.frustum(0, y, 0, tw, td, 1.4, 1.4, tw * 1.05, k.mat('tile', tint(k, 0x3f7a70), 0x2a4a48)); for (const x of [-0.25, 0.25]) { B(k, x * tw, y + 0.4, td * 0.36, 1.3, 2, 1.6, st); Q(k, x * tw - 0.4, y + 0.8, x * tw + 0.4, y + 2, td * 0.36 + 0.85, lit(k, k.pal.window, 0.2)); } mast(k, 0, y + tw * 1.03, 0, r.range(6, 10), g); k.light(0, y + 1, td / 2 + 3, up, 1.6, 16);
    if (r.chance(0.5)) { disc(k, 0, y - 4.6, td / 0.84 / 2 + 0.75, 2, 16, lit(k, CREAM, 0.15)); const dk = k.mat('matte', 0x1a1620); k.ring(0, y - 4.6, td / 0.84 / 2 + 0.8, 2.05, 0.14, g, 16); Q(k, -0.08, y - 4.6, 0.08, y - 3, td / 0.84 / 2 + 0.85, dk); Q(k, 0, y - 4.7, 1.1, y - 4.5, td / 0.84 / 2 + 0.85, dk); }
  }
  trafficGlow(k, r, o, w, d);
}

function cybertower(k, o) {
  const { r } = o, hero = o.role === 'hero', w = hero ? r.range(22, 28) : r.range(14, 17), d = hero ? 17 : 12, h = high(o, 34, 60, 60, 92), base = tint(k, r.pick([0x39364e, 0x2f3f50, 0x443a4a]), 0.15), body = k.mat('metal', base), dk = k.mat('metal', shade(base, 0.6)), a = k.pal.accent, b = k.pal.accent2, f = d / 2, st = o.layout === 'street';
  const s = { type: 'office', base, cw: r.pick([1.15, 1.5, 2.2]), ch: r.range(2.3, 3), mood: r.range(0.25, 0.6) };
  // street level: shutters, stalls and pipes
  B(k, 0, 0, 0, w, 5, d, dk); const n = Math.floor(w / 4.6); for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n, c = r.pick([a, b, WARM, WARM]); if (r.chance(0.72)) { Q(k, x - 1.7, 0.2, x + 1.7, 3, f + 0.05, lit(k, shade(c, 0.35), 0), lit(k, shade(c, 0.9), 0)); for (let j = 0; j < 4; j++) Q(k, x - 1.4 + j * 0.8, 0.2, x - 0.95 + j * 0.8, r.range(0.8, 1.9), f + 0.1, k.mat('matte', 0x14121c)); slab(k, x, 3.1, f + 0.6, 3.8, 0.2, 1.2, body, lit(k, c, 0.2)); board(k, r.pick(['ラーメン', 'NOODLE', 'バー', 'CYBR', 'DATA', 'カラオケ', '24H', 'EYES', 'SYNTH']), x, 3.4, f + 0.3, 0.13, c, { glow: 0.35 }); } else { Q(k, x - 1.7, 0.1, x + 1.7, 3, f + 0.05, k.mat('metal', 0x59607a)); for (let y = 0.4; y < 3; y += 0.45) Q(k, x - 1.7, y, x + 1.7, y + 0.08, f + 0.08, dk); } }
  k.light(0, 3, f + 2, r.pick([a, b]), 1.4, 16);
  // stacked, shifted volumes
  let y = 5; const vols = []; const m = r.int(3, 5); let tw = w;
  for (let i = 0; i < m; i++) { const p = ((h - 5) / m) * r.range(0.8, 1.2), x = i ? r.range(-1, 1) * (w - tw) * 0.5 : 0, q = Math.min(d, d * r.range(0.82, 1)); skin(k, r, x, y, 0, tw, p, q, s); vols.push([x, y, tw, p, q / 2]); y += p; slab(k, x, y, 0, tw + 1.1, 0.8, q + 1.1, body, lit(k, shade(r.pick([a, b]), 0.6), 0)); if (r.chance(0.5)) Q(k, x - tw / 2 - 0.5, y + 0.3, x + tw / 2 + 0.5, y + 0.45, q / 2 + 0.58, neonMat(k, i % 2 ? a : b)); y += 0.8; tw *= r.range(0.74, 0.96); }
  for (const [x, yy, vw, p, q] of vols) { // greebles
    for (let i = 0; i < 3; i++) { const px = x + r.range(-vw / 2 + 0.6, vw / 2 - 0.6); B(k, px, yy, q + 0.15, r.range(0.25, 0.8), p * r.range(0.4, 1), 0.3, dk); }
    for (let i = 0; i < 4; i++) { const gx = x + r.range(-vw / 2 + 1, vw / 2 - 1), gy = yy + r.range(1, p - 2); B(k, gx, gy, q + 0.2, r.range(0.8, 2), r.range(0.5, 1.3), 0.5, body); if (r.chance(0.5)) Q(k, gx - 0.2, gy + 0.3, gx - 0.08, gy + 0.42, q + 0.5, lit(k, r.pick([0xff3a3a, b, 0x7dff9a]), 0.6)); }
  }
  // giant screen, vertical sign, landing pad
  const [sx, sy, sw, sp, sq] = st ? vols[0] : vols[r.int(0, Math.min(1, m - 2))], W = sw * r.range(0.36, 0.5), H = Math.min(sp * 0.8, W * r.range(1, 1.7)), qx = sx + r.sign() * (sw / 2 - W / 2 - 0.8), by = sy + (st ? 1.6 : sp - H - 0.8); B(k, qx, by - 0.3, sq + 0.25, W + 0.6, H + 0.6, 0.5, dk); poster(k, r, qx, by, sq + 0.55, W, H); k.light(qx, by + H / 2, sq + 5, a, 1.4, 20); k.glow(qx, by + H / 2, sq + 1.5, a, W * 0.9, 'steady', 0.2);
  const vx = qx > sx ? sx - sw / 2 + 0.9 : sx + sw / 2 - 0.9, word = r.pick(['ラーメン', 'ホテル', 'カラオケ', 'バース', 'NEXUS', 'TYRIA', 'ネオン']); board(k, word, vx, sy + 1.4, sq + 0.7, st ? 0.22 : 0.3, b, { vertical: true, glow: 0.4 });
  if (hero || r.chance(0.4)) { const [px, py, pw, pp, pq] = vols[m - 2], side = r.sign(), X = px + side * (pw / 2 + 2.4); k.cyl(X, py + pp * 0.4, pq - 2, 1, 3.6, 1.2, 10, body); k.cyl(X, py + pp * 0.4 + 1.2, pq - 2, 3.6, 3.6, 0.25, 12, dk); for (let i = 0; i < 6; i++) { const t = i * 1.047; Q(k, X + Math.cos(t) * 3.3 - 0.12, py + pp * 0.4 + 1.45, X + Math.cos(t) * 3.3 + 0.12, py + pp * 0.4 + 1.65, pq - 2 + Math.sin(t) * 3.3, lit(k, b, 0.7)); } k.glow(X, py + pp * 0.4 + 1.8, pq - 2, b, 3, 'breathe', 0.4); }
  for (let i = 0; i < 3 + (hero ? 3 : 0); i++) mast(k, vols[m - 1][0] + r.range(-tw / 2.4, tw / 2.4), y, r.range(-1, 1), r.range(4, 14), body, i < 2);
  if (r.chance(0.6)) { const t = vols[m - 1]; k.ray(t[0], y, 0, [r.range(-0.4, 0.4), 1, -0.2], 60, 0.5, 5, r.pick([a, b]), { strength: 0.25, amp: 0.35, speed: 0.2 }); }
  trafficGlow(k, r, o, w, d);
}
// Luminous advert painted with simple shapes.
export function poster(k, r, x, y, z, W, H, kind = r.int(0, 5)) {
  const x0 = x - W / 2, x1 = x + W / 2, a = k.pal.accent, b = k.pal.accent2, L = (c, e = 0) => lit(k, c, e), u = Math.min(W, H), p = (px, py) => [x + (px * u) / 2, y + H / 2 + (py * u) / 2];
  if (kind === 0) { // sun over water
    Q(k, x0, y, x1, y + H, z, L(shade(a, 0.95)), L(shade(mixColor(a, 0x20104a, 0.75), 0.9))); disc(k, x, y + H * 0.5, z + 0.03, u * 0.3, 18, L(0xffe0a0, 0.15)); Q(k, x0, y, x1, y + H * 0.4, z + 0.05, L(0x10204a), L(shade(b, 0.45))); for (let i = 0; i < 5; i++) { const w = u * (0.26 - i * 0.03); Q(k, x - w, y + H * (0.35 - i * 0.065), x + w, y + H * (0.365 - i * 0.065), z + 0.07, L(0xffe0a0, 0.05)); }
  } else if (kind === 1) { // face in profile, eyes closed
    Q(k, x0, y, x1, y + H, z, L(shade(b, 0.35)), L(shade(b, 0.9))); disc(k, ...p(0.15, 0.15), z + 0.02, u * 0.4, 16, L(shade(a, 0.7))); shape2(k, [[-0.1, -1], [0.55, -1], [0.45, -0.62], [0.62, -0.1], [0.45, 0.45], [0.05, 0.7], [-0.35, 0.4], [-0.4, 0], [-0.62, -0.12], [-0.42, -0.24], [-0.46, -0.5], [-0.12, -0.62]].map(([c, d]) => p(c * 0.95, d * 0.95)), z + 0.04, L(0x2a1838)); Q(k, ...p(-0.3, 0.1), ...p(-0.06, 0.15), z + 0.06, L(a, 0.3)); shape2(k, [p(-0.42, -0.34), p(-0.22, -0.4), p(-0.2, -0.32), p(-0.38, -0.28)], z + 0.06, L(a, 0.4));
  } else if (kind === 2) { // koi
    Q(k, x0, y, x1, y + H, z, L(0x0c2038), L(shade(b, 0.5))); neon(k, 'fish', x, y + H / 2, z + 0.12, u * 0.36, [a, 0xffffff], { thick: u * 0.018, glow: 0 }); for (let i = 0; i < 6; i++) disc(k, x0 + r.range(0.1, 0.9) * W, y + r.range(0.1, 0.9) * H, z + 0.05, u * 0.03, 6, L(b, 0.2));
  } else if (kind === 3) { // bottle or cup with a halo
    Q(k, x0, y, x1, y + H, z, L(shade(a, 0.3)), L(shade(a, 0.7))); disc(k, x, y + H / 2, z + 0.02, u * 0.38, 18, L(0xfff0d0, 0.05)); shape2(k, [[-0.2, -0.75], [0.2, -0.75], [0.22, 0.05], [0.08, 0.3], [0.08, 0.7], [-0.08, 0.7], [-0.08, 0.3], [-0.22, 0.05]].map(([c, d]) => p(c, d)), z + 0.05, L(shade(b, 0.4))); Q(k, ...p(-0.2, -0.5), ...p(0.2, -0.12), z + 0.07, L(a, 0.2));
  } else if (kind === 4) { // mountain and moon
    Q(k, x0, y, x1, y + H, z, L(shade(a, 0.75)), L(0x141a44)); disc(k, x + u * 0.2, y + H * 0.7, z + 0.02, u * 0.13, 14, L(0xfff4d8, 0.2)); shape2(k, [[x0, y], [x1, y], [x + W * 0.12, y + H * 0.6], [x - W * 0.12, y + H * 0.6]], z + 0.04, L(0x2a2f5c)); shape2(k, [[x - W * 0.235, y + H * 0.42], [x - W * 0.12, y + H * 0.36], [x, y + H * 0.42], [x + W * 0.1, y + H * 0.35], [x + W * 0.235, y + H * 0.42], [x + W * 0.12, y + H * 0.6], [x - W * 0.12, y + H * 0.6]], z + 0.06, L(0xe8f0ff));
  } else { Q(k, x0, y, x1, y + H, z, k.mat('screen', a, b, 0.2)); }
}
const shape2 = (k, pts, z, m) => k.poly(pts.map(([a, b]) => [a, b, z]), m);

function blockhouse(k, o) {
  const { r } = o, roof = o.layout === 'rooftops', w = r.pick([15, 16.5, 18]), d = 10.5, ch = 2.85, n = roof ? r.int(9, 15) : r.int(6, 9), h = 3.4 + n * ch, base = tint(k, r.pick([0x8a8a90, 0x7f8a92, 0x9a8c80, 0x747c8a]), 0.2), wall = k.mat('stone', base, shade(base, 0.8), 0.5, 0, 0.6), tr = k.mat('stone', shade(base, 1.25)), panels = r.pick([[0xc0683c, 0xd0a04a], [0x3f7a8a, 0x78a0a0], [0x8a4a5c, 0xb87a6a], [0x4f7a52, 0xa0a860], [k.pal.accent, k.pal.accent2]]).map((c) => tint(k, c, 0.3)), f = d / 2;
  B(k, 0, 0, 0, w, h, d, wall); const cols = Math.round(w / 3), cw = w / cols, stair = r.int(1, cols - 2), fr = k.mat('matte', shade(base, 1.45));
  for (let i = 1; i < cols; i++) Q(k, -w / 2 + i * cw - 0.05, 3.3, -w / 2 + i * cw + 0.05, h, f + 0.03, k.mat('matte', shade(base, 0.55))); for (let j = 1; j < n; j++) Q(k, -w / 2, 3.3 + j * ch, w / 2, 3.4 + j * ch, f + 0.03, k.mat('matte', shade(base, 0.55)));
  const px = -w / 2 + (stair + 0.5) * cw; for (let j = 0; j < n; j++) { const on = r.chance(0.8); Q(k, px - 0.55, 3.4 + j * ch + 0.5, px + 0.55, 3.4 + j * ch + 2.4, f + 0.06, on ? lit(k, 0x9fb08a, 0) : k.mat('metal', 0x2a3244), on ? lit(k, 0xe8f2c0, 0) : undefined); Q(k, px - 0.04, 3.4 + j * ch + 0.5, px + 0.04, 3.4 + j * ch + 2.4, f + 0.09, fr); }
  const balc = r.chance(0.5) ? 1 : 0; let tv = 0, party = r.int(0, n * cols);
  for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) {
    if (i === stair) continue; const x = -w / 2 + (i + 0.5) * cw, y = 3.4 + j * ch, b = (i + balc) % 2 === 0, on = r.chance(0.27);
    if (n > 10 && !on && !b) { Q(k, x - 0.75, y + 0.9, x + 0.75, y + 2.3, f + 0.05, k.mat('metal', 0x2a3244)); Q(k, x - 0.75, y + 1.7, x + 0.75, y + 1.78, f + 0.07, fr); continue; }
    if (on && r.chance(0.25) && tv++ < 3) { Q(k, x - 0.8, y + 0.85, x + 0.8, y + 2.35, f + 0.05, fr); Q(k, x - 0.7, y + 0.95, x + 0.7, y + 2.25, f + 0.08, lit(k, 0x3a5a9a, 0), lit(k, 0x7aa8f0, 0)); k.glow(x, y + 1.6, f + 0.5, 0x6a9af0, 1.6, 'candle', 0.4); }
    else pane(k, r, x, y + 0.9, f, b ? 1.9 : 1.5, 1.4, fr, { on, sill: false, bars: n < 10 });
    if (b) { const c = k.mat('matte', panels[(i >> 1) % 2 ^ (j % 3 === 0 ? 1 : 0)]); slab(k, x, y, f + 0.55, cw * 0.9, 0.95, 1.05, c, tr); const q = r(); if (q < 0.18) k.blob(x + r.range(-0.7, 0.7), y + 1.15, f + 0.8, 0.35, k.mat('leaf', 0x2f5a3a, 0x6a9a50, 0.5, 0.1), { n: 5, rows: 3 }); else if (q < 0.28) dish(k, x + 0.8, y + 0.8, f + 1, 0.7, tr); else if (q < 0.36) person(k, r, x, y + 0.3, f + 0.5, 1.7, { flat: true }); if (j * cols + i === party) for (let g = 0; g < 7; g++) { const t = g / 6; Q(k, x - cw * 0.42 + t * cw * 0.84 - 0.07, y + 1.05 - 0.4 * t * (1 - t), x - cw * 0.42 + t * cw * 0.84 + 0.07, y + 1.19 - 0.4 * t * (1 - t), f + 1.1, lit(k, r.pick([0xff6a5a, 0xffd070, 0x7ad0ff, 0x9aff8a]), 0.5)); } }
  }
  // entrance and ground floor
  slab(k, px, 2.65, f + 0.9, 3, 0.22, 1.9, tr, lit(k, 0xffe8b0, 0.2)); Q(k, px - 0.95, 0, px + 0.95, 2.5, f + 0.05, lit(k, 0xa89058, 0), lit(k, 0xffe8a8, 0.05)); for (const x of [-0.95, 0, 0.95]) Q(k, px + x - 0.06, 0, px + x + 0.06, 2.5, f + 0.08, k.mat('metal', 0x2a2f3e)); board(k, String(r.int(3, 118)), px + 1.7, 1.7, f + 0.1, 0.09, 0xf0f0ff, { lightbox: true, glow: 0.2, depth: 0.15 }); k.light(px, 2.4, f + 1.8, 0xffe0a0, 1, 11);
  const spray = [k.pal.accent, k.pal.accent2, 0xe0e0f0, 0x5aa0c0], gx = px > 0 ? -w * 0.28 : w * 0.28; for (let i = 0; i < 2; i++) text(k, r.pick(['LOVE', 'BERLIN', 'NACHT', '1UP', 'RIOT', 'KIEZ', 'MOND', 'FUX', 'TRAUM']), gx + r.range(-1.5, 1.5), 0.7 + i * 1.1, f + 0.06 + i * 0.02, r.range(0.1, 0.17), k.mat('matte', shade(r.pick(spray), 0.85)));
  for (let i = 0; i < cols; i++) { const x = -w / 2 + (i + 0.5) * cw; if (Math.abs(x - gx) > 3.4 && i !== stair) pane(k, r, x, 1, f, 1.4, 1.3, fr, { sill: false }); }
  roofKit(k, r, 0, h, 0, w, d, { rich: 0.8, tanks: 0, body: base }); for (const s of [-1, 1]) if (r.chance(0.6)) aerial(k, s * w * 0.35, h, 2, r.range(3, 5), tr);
  if (roof && r.chance(0.6)) { const c = r.pick([k.pal.accent, k.pal.accent2]); text(k, r.pick(['KOSMOS', 'NACHT', 'MOND', 'STERN', 'OPTIMA']), 0, h + 1.6, 1, 0.34, neonMat(k, c)); k.glow(0, h + 3, 2, c, 6, 'steady', 0.35); for (const x of [-4, -1.5, 1.5, 4]) k.strut([x, h, 0.8], [x, h + 4, 0.8], 0.06, tr, 3); }
  if (!roof) pavement(k, r, o, w, f, { n: 3, theme: 'calm', keep: [[px, 1.2]] }); trafficGlow(k, r, o, w, d);
}

const plinth = (k, o, w, d, h) => { // the building under a rooftop scene
  const { r } = o, base = tint(k, r.pick(BODY)); lobby(k, r, w, d, 4.6, k.mat('stone', shade(base, 1.2))); skin(k, r, 0, 4.6, 0, w, h - 4.6, d, { type: r.chance(0.5) ? 'cozy' : 'office', base, mood: r.range(0.2, 0.6), cw: 2.6, ch: 3.4 }); B(k, 0, h - 0.4, 0, w + 0.5, 0.6, d + 0.5, k.mat('stone', shade(base, 1.4))); trafficGlow(k, r, o, w, d); return h + 0.2;
};

function penthouse(k, o) {
  const { r } = o, w = r.range(15, 18), d = 13, y = plinth(k, o, w, d, o.layout === 'street' ? r.range(9, 12) : r.range(24, 38)), f = d / 2, wh = k.mat('marble', tint(k, 0xb8b4c4, 0.25)), dk = k.mat('metal', 0x2a2c3a), q = r.sign(), hw = w * 0.52, hx = -q * w * 0.2, c = r.pick([0xffc98a, 0xffdcae, k.pal.window]);
  // glass house with a real room in it
  room(k, hx, y + 0.1, 1, hw, 3, 3.6, c); const z = -2.2; B(k, hx + hw * 0.2, y + 0.1, z + 0.6, 2.6, 0.5, 0.9, k.mat('cloth', 0x6a4a5a, 0x6a4a5a, 0)); B(k, hx + hw * 0.2, y + 0.5, z + 0.2, 2.6, 0.5, 0.2, k.mat('cloth', 0x6a4a5a, 0x6a4a5a, 0)); poster(k, r, hx - hw * 0.22, y + 1.2, z - 0.3, 1.8, 1.2, r.pick([0, 4])); person(k, r, hx - hw * 0.05, y + 0.1, 0.1, 1.74); person(k, r, hx - hw * 0.14, y + 0.1, 0.2, 1.62);
  k.strut([hx + hw * 0.02, y + 3, -0.6], [hx + hw * 0.02, y + 2.3, -0.6], 0.03, dk, 3); k.sphere(hx + hw * 0.02, y + 2.2, -0.6, 0.28, lit(k, CREAM, 0.6), { n: 7, rows: 4 }); slab(k, hx, y + 3.1, -0.6, hw + 2.6, 0.32, 6, wh, lit(k, shade(c, 0.5), 0)); for (let i = 0; i <= 5; i++) B(k, hx - hw / 2 + (hw * i) / 5, y, 1, 0.11, 3.1, 0.11, dk); B(k, hx - q * 0.3, y + 3.4, -2, hw * 0.5, 2.5, 3, k.mat('marble', tint(k, 0x8f8aa0, 0.3))); pane(k, r, hx - q * 0.3, y + 3.9, -0.5, hw * 0.36, 1.5, dk, { on: true, sill: false });
  k.light(hx, y + 2, 2.6, c, 1.6, 16);
  // pool, deck, loungers, palms in pots
  const px = q * w * 0.3, pw = w * 0.3; B(k, px, y, 2.6, pw + 0.8, 0.5, 6, wh); k.poly([[px - pw / 2, y + 0.52, 5.3], [px + pw / 2, y + 0.52, 5.3], [px + pw / 2, y + 0.52, 0], [px - pw / 2, y + 0.52, 0]], lit(k, 0x4fd8e8, 0.15)); Q(k, px - pw / 2, y + 0.06, px + pw / 2, y + 0.46, 5.62, lit(k, 0x2aa0c0, 0), lit(k, 0x6ff0f8, 0.05)); k.light(px, y + 1.4, 3, 0x5fe0f0, 1.4, 12, 'breathe'); k.glow(px, y + 0.8, 5.4, 0x5fe0f0, 3, 'breathe', 0.4);
  for (const x of [-0.1, 0.12]) { const lx = x * w; B(k, lx, y + 0.25, 4.4, 0.65, 0.12, 1.5, k.mat('cloth', 0xe0d8d0, k.pal.accent, 0)); k.poly([[lx - 0.32, y + 0.37, 3.7], [lx + 0.32, y + 0.37, 3.7], [lx + 0.32, y + 0.95, 3.3], [lx - 0.32, y + 0.95, 3.3]], k.mat('cloth', 0xe0d8d0, k.pal.accent, 0)); }
  Q(k, -w / 2, y, w / 2, y + 0.25, f - 0.1, wh); for (let i = 0; i <= 8; i++) B(k, -w / 2 + 0.1 + ((w - 0.2) * i) / 8, y, f - 0.15, 0.07, 1.1, 0.07, dk); Q(k, -w / 2, y + 1.05, w / 2, y + 1.13, f - 0.1, k.mat('metal', 0x9aa0b4));
  for (const x of [-w / 2 + 0.9, w * 0.02, w / 2 - 0.9]) { k.cyl(x, y, f - 1, 0.35, 0.45, 0.7, 7, wh); const g = k.mat('leaf', 0x2a5240, 0x5a9a5a, 0.5, 0.25); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.poly([[x, y + 0.7, f - 1], [x + Math.cos(a) * 0.5, y + 1.7, f - 1 + Math.sin(a) * 0.5], [x + Math.cos(a + 0.3) * 0.95, y + 1.35, f - 1 + Math.sin(a) * 0.9]], g); } k.glow(x, y + 0.9, f - 0.5, c, 0.9, 'steady', 0.5); }
  const lx1 = w / 2 - 0.4; k.strut([lx1, y, f - 0.5], [lx1, y + 3.4, f - 0.5], 0.05, dk, 3); k.strut([-w / 2 + 0.4, y, f - 0.5], [-w / 2 + 0.4, y + 3.4, f - 0.5], 0.05, dk, 3); wire(k, [-w / 2 + 0.4, y + 3.3, f - 0.5], [lx1, y + 3.3, f - 0.5], 0.6, dk, 8); for (let i = 1; i < 16; i++) { const t = i / 16; Q(k, -w / 2 + 0.4 + (w - 0.8) * t - 0.07, y + 3.15 - 2.4 * t * (1 - t), -w / 2 + 0.4 + (w - 0.8) * t + 0.07, y + 3.3 - 2.4 * t * (1 - t), f - 0.45, lit(k, CREAM, 0.7)); }
}

function helipad(k, o) {
  const { r } = o, w = r.range(13, 16), d = 13, y = plinth(k, o, w, d, o.layout === 'street' ? 14 : r.range(28, 44)), m = k.mat('metal', 0x59607a), dk = k.mat('matte', 0x2f3444), R = 7.4, Y = y + 2.6;
  B(k, 0, y, -1, w * 0.4, 2.4, 5, k.mat('metal', 0x3a4158)); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; k.strut([Math.cos(a) * 4, y, Math.sin(a) * 4], [Math.cos(a) * 6.4, Y, Math.sin(a) * 6.4], 0.13, m, 4); }
  k.cyl(0, Y, 0, R - 0.4, R, 0.6, 24, dk); k.cyl(0, Y + 0.12, 0, R + 0.02, R + 0.04, 0.24, 24, lit(k, k.pal.accent, 0.15), null); const fl = (a, b, z0, z1, c) => k.poly([[a, Y + 0.64, z0], [b, Y + 0.64, z0], [b, Y + 0.64, z1], [a, Y + 0.64, z1]], lit(k, c, 0.05));
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, b = ((i + 0.7) / 28) * 6.283, p = (t, q) => [Math.cos(t) * q, Y + 0.64, Math.sin(t) * q]; k.poly([p(a, 5.2), p(b, 5.2), p(b, 5.7), p(a, 5.7)], lit(k, 0xffd060, 0.1)); } fl(-1.9, -1, 2.6, -2.6, 0xf4f4ff); fl(1, 1.9, 2.6, -2.6, 0xf4f4ff); fl(-1, 1, 0.5, -0.5, 0xf4f4ff);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = Math.cos(a) * 7, z = Math.sin(a) * 7; k.cyl(x, Y + 0.6, z, 0.16, 0.1, 0.22, 5, lit(k, i % 2 ? 0x7dffb0 : 0xffffff, 0.8)); if (z > -2) k.glow(x, Y + 0.8, z, i % 2 ? 0x7dffb0 : 0xe8f4ff, 1, i % 2 ? 'chase' : 'steady', 0.7); }
  k.light(0, Y + 3, 5, k.pal.accent2, 1.6, 15); const wx = -w * 0.45; k.strut([wx, y, 3], [wx, Y + 3.4, 3], 0.06, m, 4); k.actor([{ swing: [0, 1, 0], amp: 0.3, speed: 1 }], () => k.cone(wx + 1, Y + 3.1, 3, 0.01, 0.01, 4, m)); k.poly([[wx, Y + 3.4, 3], [wx, Y + 2.7, 3], [wx + 1.9, Y + 2.8, 3], [wx + 1.9, Y + 3.1, 3]], k.mat('cloth', 0xff8a3a, 0xf0f0f0, 0.25, 0.4));
  if (r.chance(0.75)) { // helicopter waiting, rotor idling
    const c = k.mat('metal', r.pick([0x28405c, 0x8a2f38, 0xc8ccd8])), q = r.sign(), P = Y + 0.65; k.at(0, P, 0, q > 0 ? 0.15 : Math.PI - 0.15, 1, () => {
      k.sphere(0, 1.7, 0, 1.75, c, { ry: 1.1, rz: 1, n: 10, rows: 7 }); k.sphere(0.75, 1.8, 0, 1.15, lit(k, 0x4a7a9a, 0), { ry: 0.85, rz: 1.02, n: 8, rows: 5 }); k.tube([[-1.2, 2, 0], [-3, 2.3, 0], [-5, 2.7, 0]], 0.42, c, 6, 0.14); k.poly([[-4.6, 2.6, 0], [-5.4, 2.7, 0], [-5.6, 4, 0], [-5, 3.8, 0]], c); for (const z of [-0.8, 0.8]) { k.strut([-1.4, 0.15, z], [1.6, 0.15, z], 0.07, m, 4); for (const x of [-0.6, 0.7]) k.strut([x, 0.15, z], [x, 0.9, z * 0.6], 0.05, m, 3); }
      k.cyl(0, 2.7, 0, 0.12, 0.12, 0.5, 6, m); k.push(); k.translate(0, 3.2, 0); k.actor([{ spin: [0, 1, 0], speed: 5 }], () => { k.box(0, 0, 0, 9.4, 0.07, 0.3, m); k.box(0, 0, 0, 0.3, 0.07, 9.4, m); }); k.pop(); k.glow(0.2, 0.7, 0.8, 0xff3a3a, 1, 'blink'); k.glow(-5.2, 3.9, 0, 0xffffff, 0.8, 'blink'); });
  }
}

function hotel(k, o) {
  const { r } = o, roof = o.layout === 'rooftops', w = r.range(13, 16), d = 11, n = roof ? r.int(8, 13) : r.int(4, 6), ch = 3.3, h = 5 + n * ch, base = tint(k, r.pick([0x8a5a50, 0x7a6a78, 0xa08870, 0x5a6a80])), wall = k.mat('brick', base, shade(base, 0.7)), tr = k.mat('stone', shade(mixColor(base, 0xd8c8b0, 0.5), 1.1)), f = d / 2, c = r.pick([k.pal.accent, k.pal.accent2]), name = r.pick(['HOTEL', 'HOTEL', 'ASTOR', 'RITZY', 'SAVOY', 'PALACE', 'ホテル']);
  B(k, 0, 4.8, 0, w, h - 4.8, d, wall); wallWith(k, -w / 2, w / 2, 0, 4.8, f, [[-w * 0.4, -1.6, 0.5, 3.8], [-1.4, 1.4, 0, 3.4], [1.6, w * 0.4, 0.5, 3.8]], tr); for (const s of [-1, 1]) k.poly([[(s * w) / 2, 0, f], [(s * w) / 2, 0, -f], [(s * w) / 2, 4.8, -f], [(s * w) / 2, 4.8, f]], tr); room(k, 0, 0, f - 0.1, w * 0.84, 3.9, 2.6, 0xffb868); // piano bar in the lobby
  B(k, w * 0.26, 0, f - 1.6, 1.9, 1, 0.9, k.mat('metal', 0x14121a)); k.poly([[w * 0.26 - 0.9, 1, f - 1.7], [w * 0.26 + 0.9, 1, f - 1.7], [w * 0.26 + 0.5, 1.9, f - 2.1], [w * 0.26 - 0.8, 1.8, f - 2.1]], k.mat('metal', 0x201c28)); person(k, r, w * 0.26 - 1.25, 0, f - 1.6, 1.7, { sit: true }); person(k, r, -w * 0.24, 0, f - 1.3, 1.7, { sit: true }); B(k, -w * 0.16, 0, f - 1.4, 0.7, 0.75, 0.6, k.mat('wood', 0x5a3a2c)); k.sphere(-w * 0.16, 1.05, f - 1.4, 0.18, lit(k, CREAM, 0.6), { n: 6, rows: 4 });
  for (const s of [-1, 1]) { Q(k, s * 0.04 - 0.06, 0, s * 0.04 + 0.06, 3.4, f, tr); k.cyl(s * 1.75, 0, f + 0.9, 0.35, 0.4, 0.6, 7, tr); k.sphere(s * 1.75, 1.15, f + 0.9, 0.55, k.mat('leaf', 0x24432f, 0x4a7a4a), { n: 7, rows: 5, ry: 0.65 }); }
  slab(k, 0, 3.6, f + 1.2, 5, 0.65, 2.6, k.mat('metal', 0x5a2430), lit(k, WARM, 0.25)); text(k, name, 0, 3.74, f + 2.52, 0.06, lit(k, CREAM, 0.5)); for (let i = 0; i < 13; i++) Q(k, -2.4 + i * 0.4 - 0.05, 3.62, -2.4 + i * 0.4 + 0.05, 3.7, f + 2.53, lit(k, CREAM, 0.7)); k.light(0, 3.2, f + 2.4, WARM, 1.5, 14); person(k, r, -0.9, 0, f + 1.3, 1.8, { coat: 0x7a2432 });
  const cols = Math.round(w / 2.9), cw = w / cols, skip = r.sign() > 0 ? cols - 1 : 0, fr = k.mat('matte', shade(tr.a, 1)); for (let j = 0; j < n; j++) { for (let i = 0; i < cols; i++) if (i !== skip) pane(k, r, -w / 2 + (i + 0.5) * cw, 5.7 + j * ch, f, 1.15, 1.75, fr, { on: r.chance(0.3), bars: n < 8, sill: n < 9 }); if (j % 4 === 3) B(k, 0, 5 + (j + 1) * ch - 0.2, f + 0.1, w + 0.2, 0.3, 0.5, tr); }
  const sx = -w / 2 + (skip + 0.5) * cw, nn = [...name].length, px = Math.min(0.26, (h * 0.62) / (nn * 8.4)); board(k, name, sx, 6.4, f + 0.65, roof ? px * 1.3 : px, c, { vertical: true, edge: k.pal.accent2 === c ? k.pal.accent : k.pal.accent2, mode: r.chance(0.25) ? 'faulty' : 'steady', glow: 0.5 }); k.light(sx, 9, f + 3, c, 1.2, 13); for (const y of [6.8, 9.5]) B(k, sx, y, f + 0.3, 0.15, 0.15, 0.6, tr);
  B(k, 0, h - 0.2, 0.2, w + 0.9, 0.55, d + 0.9, tr); roofKit(k, r, 0, h + 0.3, 0, w, d, { rich: 0.6, tanks: 0.6, party: 0.3 }); if (roof) { text(k, name === 'ホテル' ? 'HOTEL' : name, 0, h + 1.8, 2, 0.42, neonMat(k, c)); k.glow(0, h + 3.4, 3, c, 7, 'steady', 0.35); for (const x of [-4, -1.4, 1.4, 4]) k.strut([x, h, 1.8], [x, h + 4.6, 1.8], 0.07, tr, 3); } else pavement(k, r, o, w, f + 2, { n: 3, keep: [[0, 2.6]] }); trafficGlow(k, r, o, w, d);
}

function cityblock(k, o) { o.n0 = k.n; far(k, o, o.r.chance(0.45) ? 'low' : 'plain'); }

export default [
  { id: 'tower', name: 'Skyline', size: [15, 60, 12], roles: ['mid', 'back', 'hero'], tags: { city: 1, urban: 0.7, tech: 0.4, luxury: 0.3 }, layouts: ['street', 'rooftops', 'coast', 'mirror'], build: back('plain', tower) },
  { id: 'glasstower', name: 'Glass Tower', size: [14, 66, 12], roles: ['mid', 'back', 'hero'], tags: { city: 1, luxury: 0.7, tech: 0.6, urban: 0.5, light: 0.3 }, layouts: ['street', 'rooftops', 'coast', 'mirror'], build: back('plain', glasstower) },
  { id: 'artdeco', name: 'Deco Tower', size: [18, 70, 13], roles: ['mid', 'back', 'hero'], tags: { city: 1, luxury: 0.8, retro: 0.6, gold: 0.7, urban: 0.5, epic: 0.3 }, layouts: ['street', 'rooftops', 'coast', 'mirror'], build: back('deco', artdeco) },
  { id: 'cybertower', name: 'Megastructure', size: [18, 72, 13], roles: ['mid', 'back', 'hero'], tags: { cyber: 1.2, neon: 0.9, city: 0.8, tech: 0.8, urban: 0.4, danger: 0.3 }, layouts: ['street', 'rooftops', 'mirror', 'coast'], build: back('cyber', cybertower) },
  { id: 'cityblock', name: 'City Blocks', size: [14, 30, 9], roles: ['back'], tags: { city: 0.9, urban: 1, suburban: 0.6, neon: 0.4, party: 0.3, retro: 0.3 }, layouts: ['street', 'rooftops'], build: cityblock },
  { id: 'blockhouse', name: 'Tower Block', size: [17, 32, 11], roles: ['mid'], tags: { urban: 1, city: 0.7, melancholy: 0.6, lonely: 0.5, suburban: 0.4 }, layouts: ['street', 'rooftops'], build: blockhouse },
  { id: 'penthouse', name: 'Penthouse', size: [17, 34, 13], roles: ['mid'], tags: { luxury: 1.2, city: 0.7, party: 0.6, gold: 0.5, romance: 0.4 }, layouts: ['rooftops', 'street'], build: penthouse },
  { id: 'helipad', name: 'Helipad', size: [15, 40, 13], roles: ['mid'], tags: { luxury: 0.8, city: 0.7, travel: 0.4, danger: 0.4, vehicle: 0.4, tech: 0.4 }, layouts: ['rooftops', 'street'], rare: 0.7, build: helipad },
  { id: 'hotel', name: 'Grand Hotel', size: [15, 28, 12], roles: ['mid'], tags: { urban: 0.9, city: 0.8, romance: 0.6, luxury: 0.6, travel: 0.6, retro: 0.6, lonely: 0.3 }, layouts: ['street', 'rooftops'], build: hotel },
  ...streets, ...landmarks,
];
