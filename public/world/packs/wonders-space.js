// Machines and settlements at the edge of the sky.
import { Clay, V, body, bright, person, steps, cottage, branches, mixColor, shade } from './wonders-sculpt.js';

const TAU = Math.PI * 2;
const hull = (k, c = 0xaab2c4) => k.mat('metal', body(k, c, 0.15));
const blinker = (k, x, y, z, s = 1, c = 0xff3a3a) => { k.sphere(x, y, z, 0.16 * s, bright(k, c, 1), { n: 5, rows: 3 }); k.glow(x, y, z, c, 1.5 * s, 'blink', 1); };
// Lattice mast with crossed braces.
function mast(k, x, y, z, w0, w1, h, n, m, t = 0.12) {
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = (w0 + (w1 - w0) * a) / 2, q = (w0 + (w1 - w0) * b) / 2, C = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (let j = 0; j < 4; j++) { const [u, v] = C[j], [c, d] = C[(j + 1) % 4], y0 = y + h * a, y1 = y + h * b; k.strut([x + u * p, y0, z + v * p], [x + u * q, y1, z + v * q], t, m, 3); k.strut([x + u * p, y0, z + v * p], [x + c * q, y1, z + d * q], t * 0.6, m, 3); k.strut([x + u * q, y1, z + v * q], [x + c * q, y1, z + d * q], t * 0.6, m, 3); } }
}
const panel = (k, x, y, z, w, d, tilt = 0.7) => { k.push(); k.translate(x, y, z); k.rotateX(tilt); k.box(0, 0, 0, w, 0.12, d, k.mat('glass', [22, 34, 74], [60, 110, 220], 0.35)); for (let i = 0; i <= 4; i++) k.box(-w / 2 + (w * i) / 4, 0.1, 0, 0.08, 0.06, d, hull(k)); k.pop(); };

// Half a ring of machinery around a captured little sun.
function dysonring(k, o) {
  const { r } = o, sky = o.role === 'sky', R = sky ? 15 : r.range(18, 21), sun = r.pick([0xffd890, k.pal.accent, k.pal.moon]), metal = hull(k, 0x8a94ac), darkM = hull(k, 0x3a4258), cy = sky ? 0 : R * 0.86, gap = r.range(0.12, 0.3);
  const band = (rad, w, n, skip, tilt, sp) => k.actor([{ spin: tilt, speed: sp }], () => { for (let i = 0; i < n; i++) { if (skip && i / n < skip) { if (i % 2) k.glow(Math.cos((i / n) * TAU) * rad, Math.sin((i / n) * TAU) * rad, 0, 0xffb050, 0.8, 'blink', 1); continue; } const a = (i / n) * TAU, b = ((i + 0.92) / n) * TAU, q = rad + 0.9 + 0.5 * (i % 3 === 0), P = (t, u, z) => [Math.cos(t) * u, Math.sin(t) * u, z];
    k.poly([P(a, rad, w), P(b, rad, w), P(b, rad, -w), P(a, rad, -w)], k.mat('office', body(k, 0x2a3044), sun, 0.55)); k.poly([P(a, q, w), P(b, q, w), P(b, q, -w), P(a, q, -w)], i % 4 ? metal : darkM); k.poly([P(a, rad, w), P(b, rad, w), P(b, q, w), P(a, q, w)], i % 3 ? metal : k.mat('office', body(k, 0x3a4258), k.pal.window, 0.7)); if (i % 6 === 0) { k.box(Math.cos(a) * (q + 1), Math.sin(a) * (q + 1) - 0.5, 0, 0.7, 1, w * 1.2, darkM); k.glow(Math.cos(a) * (q + 1), Math.sin(a) * (q + 1), w, k.pal.accent, 1, 'chase', 0.9); } } });
  k.push(); k.translate(0, cy, 0); k.rotateY(r.range(-0.75, 0.75)); k.rotateX(r.range(0.12, 0.4) * r.sign());
  band(R, 2, 60, gap, [0, 0, 1], 0.035); k.push(); k.rotateX(1.15); band(R * 0.72, 1, 44, 0, [0, 0, 1], -0.07); k.pop(); k.push(); k.rotateY(1.05); band(R * 0.52, 0.6, 34, r.chance(0.5) ? 0.2 : 0, [0, 0, 1], 0.12); k.pop(); k.pop();
  k.push(); k.translate(0, cy, 0); k.actor([{ pulse: 0.03, speed: 1.1 }], () => { k.sphere(0, 0, 0, R * 0.2, bright(k, sun, 0.75), { n: 16, rows: 10 }); k.glow(0, 0, 0, sun, R * 0.95, 'breathe', 0.55); }); k.light(0, 0, 2, sun, 6, R * 2.4); for (let i = 0; i < 4; i++) k.actor([{ spin: [0, 0, 1], speed: 0.05 }], () => { const a = i * 1.57; k.ray(0, 0, 0, [Math.cos(a), Math.sin(a), 0], R * 1.6, 0.5, 3, sun, { strength: 0.3 }); }); k.pop();
  if (!sky) { for (const e of [-1, 1]) { mast(k, e * R * 0.62, 0, -2, 5, 2.4, cy * 0.42, 4, darkM, 0.25); k.box(e * R * 0.62, 0, -2, 8, 2, 7, k.mat('office', body(k, 0x3a4258), k.pal.window, 0.6)); } k.box(0, 0, 0, R * 1.5, 0.8, 8, darkM); for (let i = 0; i < 9; i++) k.glow((i - 4) * R * 0.17, 1, 4.2, k.pal.accent, 0.9, 'chase', 1); }
}

// A wheel in the sky with someone home behind every window.
function spacestation(k, o) {
  const { r } = o, w = hull(k, 0xb8c0d0), d = hull(k, 0x566078), lit = k.mat('office', body(k, 0x8a94a8), k.pal.window, 0.8), rings = r.int(1, 2), R = r.range(9, 12), spokes = r.int(3, 6);
  k.push(); k.scale(1.7); k.rotateZ(r.range(-0.4, 0.4)); k.rotateX(r.range(0.5, 0.95)); k.rotateY(r.range(-0.5, 0.5));
  k.push(); k.rotateX(Math.PI / 2);
  k.actor([{ spin: [0, 0, 1], speed: 0.1 }], () => { for (let q = 0; q < rings; q++) { const z = rings > 1 ? (q - 0.5) * 6 : 0, n = 30; k.ring(0, 0, z, R, 1.05, w, 36); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.push(); k.translate(Math.cos(a) * R, Math.sin(a) * R, z); k.rotateZ(a); k.box(0.2, -0.55, 0, 2.1, 1.1, 1.3, i % 5 === 0 ? d : lit); if (i % 5 === 0) { k.box(1.6, -0.3, 0, 1.2, 0.6, 0.6, d); k.glow(2.3, 0, 0, i % 2 ? k.pal.accent : 0xff4040, 0.9, 'blink', 1); } k.pop(); } for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; k.strut([0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z], 0.42, w, 6); } } });
  k.pop();
  k.lathe(0, -7, 0, [[0, 0], [1.4, 0.2], [1.9, 2], [1.9, 5], [2.7, 6], [2.7, 8.4], [1.9, 9.4], [1.9, 11.5], [1, 13], [0.5, 15], [0, 15.2]], 14, w); k.cyl(0, -1, 0, 2.75, 2.75, 1.6, 14, lit); k.strut([0, 8, 0], [0, 12, 0], 0.09, d, 3); blinker(k, 0, 12, 0, 1.2);
  for (const e of [-1, 1]) { k.strut([0, -5, 0], [e * 13, -5, 0], 0.2, d, 4); for (let i = 0; i < 3; i++) { const x = e * (4.6 + i * 3.6); k.box(x, -5.05, 0, 3.1, 0.12, 7.4, k.mat('glass', [22, 34, 78], [80, 130, 240], 0.5)); for (let j = 0; j < 4; j++) k.box(x, -4.95, -2.7 + j * 1.8, 3.1, 0.05, 0.1, d); } }
  k.glow(0, -7.4, 0, k.pal.accent2, 3.5, 'breathe', 0.8); k.light(0, 0, 6, k.pal.window, 2, 20); k.light(0, -9, 3, k.pal.accent2, 2, 18, 'breathe'); k.pop();
  k.actor([{ orbit: [18, 2, 9], speed: 0.13, face: true }], () => { k.push(); k.rotateZ(Math.PI / 2); k.cyl(0, -1, 0, 0.5, 0.4, 2, 7, w); k.cone(0, 1, 0, 0.4, 0.9, 7, w); k.pop(); k.glow(1.3, 0, 0, k.pal.accent, 1.2, 'steady', 1); });
}

// A listening bowl; every few seconds the sky answers.
function radiodish(k, o) {
  const { r } = o, big = o.role !== 'mid', S = big ? 1.5 : 0.78, n = big ? 1 : 1, w = hull(k, 0xc4cad6), rib = hull(k, 0x6a748a), tone = r.pick([k.pal.accent, k.pal.accent2]);
  const dish = (x, z, R, tilt, yaw) => {
    k.push(); k.translate(x, 0, z); k.scale(S); k.cyl(0, 0, 0, 5, 4.4, 1.2, 12, k.mat('stone', body(k, 0x6a7080), body(k, 0x4a5060))); k.frustum(0, 1.2, 0, 6, 5, 3, 2.4, 5.5, k.mat('office', body(k, 0x78829a), k.pal.window, 0.45)); for (const e of [-1, 1]) k.strut([e * 2, 5, 0], [e * 1.7, 10, 0], 0.5, rib, 5);
    k.push(); k.translate(0, 9.8, 0); k.actor([{ swing: [0, 1, 0], amp: 0.3, speed: 0.12, phase: yaw }], () => { k.push(); k.rotateY(yaw); k.rotateX(Math.PI / 2 - tilt); const prof = []; for (let i = 0; i <= 7; i++) { const q = (i / 7) * R; prof.push([q, 0.9 + (q * q) / (R * 1.9)]); } k.lathe(0, 0, 0, prof, 28, w); k.lathe(0, -0.35, 0, prof, 14, rib);
      const top = prof[7][1]; k.push(); k.translate(0, top, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, R, 0.17, rib, 28); k.pop(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = prof[4]; k.strut([Math.cos(a) * 1.2, -0.6, Math.sin(a) * 1.2], [Math.cos(a) * R, top - 0.2, Math.sin(a) * R], 0.1, rib, 3); if (i % 2) k.glow(Math.cos(a) * R, top + 0.1, Math.sin(a) * R, tone, 0.8, 'chase', 0.9); }
      const F = R * 0.95 + 0.9; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; k.strut([Math.cos(a) * R * 0.72, prof[5][1], Math.sin(a) * R * 0.72], [0, F, 0], 0.14, rib, 3); } k.cyl(0, F - 0.6, 0, 0.8, 0.5, 1.3, 8, rib); k.sphere(0, F - 0.8, 0, 0.42, bright(k, tone, 1), { n: 7, rows: 5 }); k.glow(0, F - 0.8, 0, tone, 3.4, 'pulse', 0.9); k.light(0, F * 0.62, 0, tone, 3.2, R * 2, 'pulse'); k.sphere(0, -0.6, 0, 1.5, rib, { n: 9, rows: 6 });
      k.ray(0, F, 0, [0, 1, 0], 70, 0.5, 6, tone, { strength: 0.35, mode: 'pulse' }); for (let i = 0; i < 4; i++) k.actor([{ drift: [0, 5, 0], span: 40, offset: i / 4 }], () => { k.push(); k.translate(0, F + 21, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, 2.6 + i * 0.4, 0.07, bright(k, tone, 0.1), 22); k.pop(); });
      k.pop(); }); k.pop(); blinker(k, 2.4, 7.2, 1, 1); k.pop();
  };
  const t = r.range(0.75, 1.05); dish(0, 0, 9, t, r.sign() * r.range(0.35, 0.8)); if (big) for (const e of [-1, 1]) { k.push(); k.scale(0.42); dish(e * 48, -14, 9, t, e * 0.5); k.pop(); } k.lamp(-4 * S, 3 * S, 5 * S, 0xffb45e, 1.4, 15); person(k, 5 * S, 0, 6 * S, 1.7);
}

function rocketBody(k, r, style, H, a, b) { // stands on its own fins, origin at the engine bell
  const R = H * (style === 'retro' ? 0.13 : 0.085), A = k.mat('metal', a), B = k.mat('metal', b), n = 16;
  if (style === 'retro') { const P = (t) => R * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.8); for (let i = 0; i < 10; i++) k.lathe(0, H * 0.1, 0, [0, 0.34, 0.67, 1].map((f) => { const t = (i + f) / 10; return [P(t), t * H * 0.8]; }), n, i > 7 || i === 1 ? B : A); for (let i = 0; i < 3; i++) { const t = 0.42 + i * 0.16; k.push(); k.translate(0, H * (0.1 + t * 0.8), P(t) * 0.97); k.ring(0, 0, 0, R * 0.26, R * 0.06, B, 12); k.pop(); k.sphere(0, H * (0.1 + t * 0.8), P(t) * 0.92, R * 0.24, bright(k, k.pal.window, 0.7), { rz: 0.15, n: 9, rows: 6 }); k.glow(0, H * (0.1 + t * 0.8), P(t) + 0.2, k.pal.window, R * 0.6, 'steady', 0.6); }
    for (let i = 0; i < 4; i++) { k.push(); k.rotateY(0.4 + (i / 4) * TAU); k.extrude([[R * 0.55, H * 0.36], [R * 0.5, H * 0.14], [R * 1.7, 0], [R * 1.95, 0], [R * 1.75, H * 0.13]], -0.16, 0.16, B); k.sphere(R * 1.82, H * 0.03, 0, R * 0.16, A, { ry: H * 0.07, n: 6, rows: 4 }); k.pop(); } k.strut([0, H * 0.88, 0], [0, H * 1.02, 0], 0.08, B, 4); }
  else { k.cyl(0, H * 0.05, 0, R, R, H * 0.5, n, A); k.cyl(0, H * 0.55, 0, R, R * 0.8, H * 0.05, n, B); k.cyl(0, H * 0.6, 0, R * 0.8, R * 0.8, H * 0.22, n, A); k.lathe(0, H * 0.82, 0, [[R * 0.8, 0], [R * 0.74, H * 0.05], [R * 0.45, H * 0.11], [R * 0.12, H * 0.15], [0, H * 0.17]], n, B); for (const y of [0.14, 0.3, 0.46, 0.7]) k.cyl(0, H * y, 0, R * (y > 0.6 ? 0.82 : 1.02), R * (y > 0.6 ? 0.82 : 1.02), H * 0.02, n, B);
    for (const e of [-1, 1]) { k.cyl(e * R * 1.75, H * 0.03, 0, R * 0.62, R * 0.62, H * 0.42, 12, A); k.cone(e * R * 1.75, H * 0.45, 0, R * 0.62, H * 0.1, 12, B); k.cyl(e * R * 1.75, 0, 0, R * 0.7, R * 0.4, H * 0.04, 10, B); } for (let i = 0; i < 4; i++) k.box(-R * 0.25, H * (0.2 + i * 0.065), R * 0.99, R * 0.5, H * 0.045, 0.1, B); }
  k.cyl(0, -H * 0.02, 0, R * 0.8, R * 0.4, H * 0.1, 10, hull(k, 0x3a4050)); return R;
}
const plume = (k, r, y, R, L, c) => { // layered column of fire below y
  for (let i = 0; i < 4; i++) k.actor([{ pulse: 0.012 + i * 0.008, speed: 13 + i * 5, phase: i }], () => { const q = 1 - i * 0.2, h = L * (1.15 - i * 0.2); k.lathe(0, y, 0, [[R * 0.2 * q, -h * 1.02], [R * 0.95 * q, -h * 0.86], [R * 0.86 * q, -h * 0.6], [R * 1.02 * q, -h * 0.36], [R * 0.74 * q, -h * 0.16], [R * 0.5 * q, 0]], 12, bright(k, mixColor(c, 0xfff6d8, i / 3), 0.1 + i * 0.25)); });
  k.glow(0, y - L * 0.2, 0, c, L * 0.5, 'candle', 0.7); k.glow(0, y - L * 0.8, 0, c, L * 0.7, 'candle', 0.7);
};
// Waiting for morning: fuel mist, floodlights and a ladder.
function rocket(k, o) {
  const { r } = o, style = r.chance(0.6) ? 'retro' : 'modern', H = r.range(26, 31), a = body(k, r.pick([0xd8dce6, 0xc8b8a8, 0xb0c4d0]), 0.1), b = body(k, r.pick([0xc23b3b, 0x2f5fa8, 0xd8892f, 0x2f8a78]), 0.08), st = k.mat('stone', body(k, 0x6a7080), body(k, 0x4a5060)), red = k.mat('metal', body(k, 0xa8463a, 0.1));
  k.cyl(0, 0, 0, 12, 11, 1, 16, st); k.cyl(0, 1, 0, 5, 5, 0.6, 12, hull(k, 0x3a4258)); k.push(); k.translate(0, 1.8, 0); const R = rocketBody(k, r, style, H, a, b); k.pop();
  const e = r.sign(), gx = e * (R * 2.4 + 3); mast(k, gx, 1, -1, 3.4, 2.6, H * 0.94, 9, red, 0.17); for (const t of [0.35, 0.62, 0.8]) { const y = 1 + H * t; k.box((gx + e * R) / 2, y, -1, Math.abs(gx) - R, 0.3, 1.2, red); k.glow(gx, y + 1, 0.8, 0xffb050, 1.6, 'steady', 0.8); k.box(gx, y, -1, 3.4, 0.3, 3.4, red); } blinker(k, gx, H * 0.96 + 1.6, -1, 1.6);
  for (const x of [-1, 1]) { const u = x * 15; mast(k, u, 0, 6, 1, 0.7, 9, 3, hull(k, 0x5a6278), 0.1); k.box(u, 9, 6, 2.2, 1, 0.6, bright(k, 0xfff0d0, 0.9)); k.glow(u, 9.5, 6.4, 0xfff0d0, 3, 'steady', 0.8); k.ray(u, 9.4, 6, [-x * 0.72, 0.42, -0.35], 24, 0.5, 5, 0xfff0d0, { strength: 0.35 }); k.light(u * 0.75, 9, 12, 0xfff0d0, 2.6, 26); }
  const mist = k.mat('cloth', mixColor(k.pal.low, 0xffffff, 0.5), mixColor(k.pal.low, 0xffffff, 0.4), 0.12, 0.7); for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 22; k.actor([{ pulse: 0.14, speed: 0.5 + r() * 0.4, phase: i }], () => k.blob(x, 1, r.range(2, 6), r.range(1.2, 2.5), mist, { ry: r.range(0.7, 1.4), n: 7, rows: 4 })); } k.light(0, 2.4, 6, k.pal.accent, 2.4, 18, 'breathe');
  k.cyl(-e * 13, 0, -3, 2.6, 2.6, 5, 12, k.mat('metal', a)); k.dome(-e * 13, 5, -3, 2.6, k.mat('metal', a), { n: 12, ry: 1.6 }); person(k, -e * 5, 0, 13, 1.8, { coat: 0xd8d8e0 }); person(k, -e * 7, 0, 13, 1.6, { lantern: 0 });
}
// The moment it leaves the ground.
function launchtower(k, o) {
  const { r } = o, H = r.range(17, 20), style = r.chance(0.65) ? 'modern' : 'retro', a = body(k, 0xe0e4ec, 0.06), b = body(k, r.pick([0xd8622f, 0x2f4fa8, 0x30343f]), 0.06), red = k.mat('metal', body(k, 0x9a4a3a, 0.12)), fire = r.pick([0xff8a30, 0xffa040, k.pal.accent]), e = r.sign(), st = k.mat('stone', body(k, 0x6a7080), body(k, 0x4a5060));
  k.box(0, 0, 0, 22, 1.6, 14, st); k.box(0, 1.6, 0, 9, 1.4, 8, hull(k, 0x3a4258)); mast(k, e * 8.5, 1.6, -2, 4.4, 3, 30, 9, red, 0.2); k.box(e * 8.5, 31.6, -2, 4, 0.5, 4, red); k.strut([e * 8.5, 32, -2], [e * 8.5, 37, -2], 0.12, red, 3); blinker(k, e * 8.5, 37, -2, 2);
  for (const y of [11, 19, 26]) k.push().translate(e * 8.5, y, -2).rotateY(-0.7 * e).at(-e * 3, 0, 0, 0, 1, () => { k.box(0, 0, 0, 5, 0.35, 1.2, red); k.glow(-e * 2.4, 0.5, 0.6, 0xffb050, 1.1, 'blink', 0.9); }).pop();
  k.actor([{ bob: [0.15, 3, 0], speed: 0.22 }], () => { k.push(); k.translate(0, 18, 0); const R = rocketBody(k, r, style, H, a, b); k.pop(); plume(k, r, 18, R * 1.2, 14, fire); if (style === 'modern') for (const x of [-1, 1]) { k.push(); k.translate(x * R * 1.75, 0, 0); plume(k, r, 18, R * 0.6, 9, fire); k.pop(); } k.light(0, 13, 5, fire, 5, 44, 'candle'); });
  for (let i = 0; i < 34; i++) { const s = r.sign(), d = Math.pow(r(), 0.8) * 20, h = 2.2 + 3.6 * Math.sin(Math.min(1, d / 14) * 2.6) * r(), c = mixColor(mixColor(fire, 0xffe8d0, 0.4), mixColor(k.pal.mid, 0x9098a8, 0.5), Math.min(1, d / 15)); k.actor([{ pulse: 0.12, speed: 0.6 + r(), phase: r() * 6 }, { bob: [0.6, 0.4, 0], speed: 0.4, phase: i }], () => k.blob(s * d, h * 0.5, r.range(-5, 6), r.range(1.6, 3.4), k.mat('cloth', shade(c, 0.6), shade(c, 0.56), 0.3 * Math.max(0, 1 - d / 13)), { n: 8, rows: 5, jag: 0.24 })); }
  k.light(-13, 5, 11, fire, 2, 24, 'candle'); k.light(13, 5, 11, fire, 2, 24, 'candle');
}

const ico = (() => { const t = 1.618, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; let T = f.map((a) => a.map((i) => v[i])); for (let s = 0; s < 1; s++) T = T.flatMap(([a, b, c]) => { const p = V.norm(V.add(a, b)), q = V.norm(V.add(b, c)), w = V.norm(V.add(c, a)); return [[a, p, w], [p, b, q], [w, q, c], [p, q, w]]; }); return T; })();
function geodesic(k, x, y, z, R, m, t = 0.12) { const seen = new Set(); for (const T of ico) for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3]; if (a[1] < -0.05 && b[1] < -0.05) continue; const key = [a, b].map((p) => p.map((q) => q.toFixed(2)).join()).sort().join('|'); if (seen.has(key)) continue; seen.add(key); k.strut([x + a[0] * R, Math.max(y, y + a[1] * R), z + a[2] * R], [x + b[0] * R, Math.max(y, y + b[1] * R), z + b[2] * R], t, m, 3); } }
// A forest kept under glass, the last warm place for miles.
function biodome(k, o) {
  const { r } = o, R = r.range(15, 18), fr = hull(k, 0xb0bac8), warm = r.pick([0xffd890, 0xffc0a0, 0xffe0b8]), leaf = [[86, 138, 82], [70, 122, 90], [150, 130, 70], [176, 104, 124]], wood = k.mat('wood', 0x6a4c38);
  k.cyl(0, 0, 0, R * 1.06, R * 1.02, 1.6, 30, k.mat('office', body(k, 0x7a849a), k.pal.window, 0.5)); k.cyl(0, 1.55, 0, R * 0.98, R * 0.98, 0.2, 24, k.mat('grass', [66, 106, 66], warm));
  geodesic(k, 0, 1.6, 0, R, fr, 0.13);
  const tree = (x, z, h, w) => { k.tube([[x, 1.6, z], [x + 0.3, 1.6 + h * 0.5, z], [x, 1.6 + h, z]], 0.32, wood, 5, 0.18); const c = k.mat('leaf', r.pick(leaf), warm, 0.5, 0.12); for (let i = 0; i < 3; i++) k.blob(x + r.range(-1, 1) * w * 0.5, 1.6 + h + r.range(-0.3, 0.8) * w * 0.6, z + r.range(-1, 1) * w * 0.4, w * r.range(0.6, 0.9), c, { n: 7, rows: 5 }); };
  tree(0, 0, R * 0.5, R * 0.34); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r(), q = R * r.range(0.4, 0.68); tree(Math.cos(a) * q, Math.sin(a) * q, r.range(3, 5.6), r.range(1.7, 2.8)); }
  for (let i = 0; i < 22; i++) { const a = r() * TAU, q = R * r.range(0.3, 0.85), x = Math.cos(a) * q, z = Math.sin(a) * q; k.sphere(x, 2, z, 0.3, bright(k, r.pick([k.pal.accent, k.pal.accent2, warm]), 0.2), { n: 5, rows: 3 }); }
  for (let i = 0; i < 9; i++) k.actor([{ orbit: [r.range(2, R * 0.6), 0.8, r.range(2, R * 0.5)], speed: r.range(0.1, 0.3) * r.sign(), phase: r() * 6 }], () => k.glow(0, r.range(3, 9), 0, warm, 0.6, 'breathe', 1)); k.lamp(3, 4, 6, warm, 1.5, R * 1.3); k.light(-5, 7, 7, warm, 1.1, R * 1.3); k.glow(0, 6, 0, warm, R * 1.15, 'breathe', 0.22);
  for (const e of r.chance(0.6) ? [-1, 1] : [1]) { k.push(); k.translate(e * R * 1.5, 0, 0); k.rotateZ(Math.PI / 2); k.cyl(1.4, -R * 0.52, 0, 1.6, 1.6, R * 1.04, 10, hull(k)); k.pop(); const q = R * 0.36, x = e * R * 1.75; k.cyl(x, 0, 0, q * 1.05, q, 1.4, 14, k.mat('office', body(k, 0x7a849a), k.pal.window, 0.6)); k.dome(x, 1.4, 0, q, k.mat('glass', body(k, 0x6a88a0), k.pal.window, 0.9), { n: 14 }); k.glow(x, 2.6, q, k.pal.window, 2.4, 'steady', 0.5); }
  k.frustum(0, 0, R * 1.05, 4.2, 3, 3.6, 2.6, 3.4, hull(k)); k.box(0, 0.2, R * 1.05 + 1.5, 1.8, 2.4, 0.1, bright(k, warm, 0.6)); k.light(0, 2, R * 1.05 + 4, warm, 1.8, 13); person(k, 2.6, 0, R * 1.05 + 4, 1.8, { coat: 0xd0d4e0 });
}

// Round rooms, long tunnels, one flag and the Earth-coloured light of home.
function moonbase(k, o) {
  k.scale(1.18); const { r } = o, w = hull(k, 0x8a92a4), d = hull(k, 0x4a5470), lit = k.mat('office', body(k, 0xa0a8b8), k.pal.window, 0.75), spots = [];
  const dome = (x, z, R, y = 2) => { k.cyl(x, 0, z, R * 1.08, R, y, 18, lit); k.cyl(x, y, z, R * 1.04, R * 1.04, 0.4, 18, d); k.dome(x, y + 0.4, z, R, w, { n: 18, ry: R * 0.72 }); for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.41; k.box(x + Math.cos(a) * R * 0.9, y + R * 0.25, z + Math.sin(a) * R * 0.9, 0.9, 0.9, 0.5, bright(k, k.pal.window, 0.5)); } k.strut([x, y + R * 0.7, z], [x, y + R * 0.72 + 3, z], 0.07, d, 3); blinker(k, x, y + R * 0.72 + 3.2, z, 1); spots.push([x, z]); };
  dome(0, -3, 7.5, 2.6); dome(-15, 0, 4.6); dome(14, -4, 5.2); dome(-7, 8, 3); if (r.chance(0.6)) dome(22, 4, 3.2);
  for (let i = 1; i < spots.length; i++) { const a = spots[i === 4 ? 2 : 0], b = spots[i]; k.tube([[a[0], 1.5, a[1]], [b[0], 1.5, b[1]]], 1.15, w, 8); for (let j = 1; j < 5; j++) { const p = V.lerp([a[0], 1.5, a[1]], [b[0], 1.5, b[1]], j / 5); k.sphere(...p, 1.3, d, { n: 8, rows: 4, rx: 0.4 }); k.glow(p[0], 1.8, p[2] + 1.2, k.pal.accent, 0.8, 'steady', 0.8); } }
  for (let i = 0; i < 4; i++) { panel(k, -24 + i * 3.4, 2.4, -7 + (i % 2), 3, 4.4); k.strut([-24 + i * 3.4, 0, -7], [-24 + i * 3.4, 2.4, -7], 0.12, d, 3); }
  k.at(7.5, 0, 8, 0.3, 1, () => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; k.strut([Math.cos(a) * 1.6, 3, Math.sin(a) * 1.6], [Math.cos(a) * 3.6, 0.2, Math.sin(a) * 3.6], 0.12, d, 3); k.cyl(Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6, 0.6, 0.6, 0.2, 7, d); } k.cyl(0, 2, 0, 2.3, 2.3, 1.6, 8, k.mat('gold', body(k, 0xb88a40))); k.frustum(0, 3.6, 0, 3.4, 3, 2, 1.8, 2.6, w); k.box(0.6, 4.4, 1.35, 0.7, 0.7, 0.2, bright(k, k.pal.window, 0.8)); k.light(0, 2.5, 4, k.pal.window, 1.8, 12); });
  k.at(16, 0, 8, 0, 1, () => { k.strut([0, 0, 0], [0, 6, 0], 0.09, w, 4); k.poly([[0, 6, 0], [3.4, 5.9, 0.2], [3.4, 3.9, 0.3], [0, 4, 0]], k.mat('cloth', k.pal.accent, mixColor(k.pal.accent, 0xffffff, 0.5), 0.4)); });
  k.actor([{ path: [[-20, 0, 13], [-4, 0, 14], [10, 0, 13], [20, 0, 12]], speed: 1.6, loop: true, face: true }], () => { k.box(0, 0.8, 0, 3, 0.5, 1.8, d); k.box(0.3, 1.3, 0, 1.4, 1, 1.4, w); for (const x of [-1.1, 0, 1.1]) for (const z of [-1, 1]) k.sphere(x, 0.5, z, 0.5, k.mat('matte', 0x2a2c36), { rz: 0.2, n: 8, rows: 4 }); k.lamp(1.8, 1.2, 0, 0xfff0d0, 1.4, 12); k.ray(1.7, 1.1, 0, [1, -0.1, 0], 9, 0.2, 1.6, 0xfff0d0, { strength: 0.4 }); });
  person(k, 11.5, 0, 11, 1.8, { coat: 0xe0e4ee, light: true }); k.light(-10, 5, 8, k.pal.window, 2, 20); k.light(4, 8, 6, k.pal.accent2, 1.8, 24);
}

// A star freighter that never quite finished falling.
function crashedship(k, o) {
  const { r } = o, f = r.sign(), a = hull(k, r.pick([0x7a8498, 0x8a7c70, 0x66787a])), d = hull(k, 0x30364a), c2 = k.mat('metal', body(k, r.pick([0xa8482f, 0xc08a30, 0x3a6a9a]))), lit = k.mat('office', body(k, 0x4a5268), k.pal.window, 0.35), eng = r.pick([k.pal.accent, k.pal.accent2]);
  k.push(); k.scale(f, 1, 1);
  k.push(); k.translate(-2, 5, 0); k.rotateZ(-0.4); k.rotateY(0.22); k.rotateX(0.14);
  const S = [[-19, 3.6, 2.8], [-14, 4.8, 3.6], [-5, 4.6, 3.8], [3, 4.1, 3.4], [10, 3, 2.4], [17, 1.1, 1]]; // [x, half depth, half height]
  const sec = (s) => { const [x, w, h] = s; return [[x, h * 0.3, w], [x, h, w * 0.5], [x, h, -w * 0.5], [x, h * 0.3, -w], [x, -h * 0.5, -w], [x, -h, -w * 0.4], [x, -h, w * 0.4], [x, -h * 0.5, w]]; };
  for (let i = 0; i + 1 < S.length; i++) { const A = sec(S[i]), B = sec(S[i + 1]); for (let j = 0; j < 8; j++) { const e = (j + 1) % 8; if (i === 2 && (j === 0 || j === 7)) continue; k.poly([A[j], B[j], B[e], A[e]], j === 7 ? lit : (i + j) % 5 === 0 ? c2 : a); } if (i) for (let j = 0; j < 8; j++) k.strut(A[j], A[(j + 1) % 8], 0.22, d, 3); }
  for (let i = 0; i < 5; i++) { const x = -4.4 + i * 1.6; k.tube([[x, 3.4, 2], [x, 1.2, 3.9 + r.range(-0.3, 0.8)], [x, -1.8, 3.7]], 0.14, d, 4); } k.box(-1, -1.6, 0, 7, 0.4, 5, d); k.box(-1, 1, -3, 7, 2, 0.4, k.mat('screen', k.pal.accent, k.pal.accent2, 0.35)); k.light(-1, 0.6, 2.2, eng, 4, 13, 'faulty'); k.glow(-1, 0, 2.5, eng, 3.5, 'faulty', 0.6); // torn belly
  k.push(); k.translate(-6, 3.6, 0); k.frustum(0, 0, 0, 8, 4.6, 5, 3, 2.2, a); k.box(1.4, 0.7, 1.95, 4, 0.8, 0.3, bright(k, k.pal.window, 0.35)); k.strut([-2, 2, 0], [-3.4, 6.4, 0], 0.14, d, 4); blinker(k, -3.4, 6.4, 0, 1.4); k.pop();
  for (const [y, z, R] of [[1.4, 2.6, 1.6], [1.4, -2.6, 1.6], [-1.3, 0, 1.9]]) { k.push(); k.translate(-19, y, z); k.rotateZ(Math.PI / 2); k.cyl(0, 0, 0, R * 0.8, R * 1.25, 3.6, 12, d, null); k.cyl(0, 2.7, 0, R * 1, R * 1, 0.2, 12, bright(k, eng, 0.5)); k.pop(); k.glow(-22.4, y, z, eng, R * 2, 'faulty', 0.7); }
  for (const e of [-1, 1]) k.extrude([[-14, 0], [-4, 0], [-11, e > 0 ? 11 : 6], [-15, e > 0 ? 13 : 5]], -0.25, 0.25, e > 0 ? a : c2, d); k.pop();
  const rock = k.mat('rock', body(k, 0x5a5058)); for (let i = 0; i < 20; i++) { const t = i / 19, x = 6 + t * 16, z = (i % 2 ? 1 : -1) * r.range(2.5, 6.5) * (1 - t * 0.3); k.blob(x, 0, z, r.range(1, 2.6), rock, { jag: 0.35, n: 6, rows: 4 }); } for (let i = 0; i < 12; i++) { k.push(); k.translate(r.range(-20, 22), 0.3, r.range(4, 13)); k.rotateY(r() * 6); k.rotateZ(r.range(-0.6, 0.6)); k.box(0, 0, 0, r.range(0.8, 3), 0.2, r.range(0.6, 2), i % 3 ? a : c2); k.pop(); }
  for (let i = 0; i < 12; i++) k.actor([{ drift: [0.8, 2.2, 0], span: 19, offset: i / 12 }], () => k.glow(-5 + r.range(-0.8, 0.8), 17, 1, mixColor(k.pal.low, 0x707888, 0.6), r.range(2, 3.6), 'steady', 0.28)); for (let i = 0; i < 5; i++) k.glow(r.range(-7, 6), r.range(3, 8), 5, 0xffc060, 0.9, 'faulty', 1);
  k.light(-20, 12, 5, eng, 3, 22, 'faulty'); k.lamp(12, 1.2, 11, 0xff9040, 2.6, 20, 'candle'); k.cone(12, 0, 11, 0.7, 1.5, 5, bright(k, 0xffa040, 0.9)); person(k, 14, 0, 11, 1.8, { coat: 0xc8702f, lantern: 0 }); k.pop();
}

// They came down quietly and left the door open.
function ufoLanded(k, o) {
  const { r } = o, R = r.range(11, 14), m = hull(k, r.pick([0x98a4b4, 0x8a9a94, 0xa090a8])), d = hull(k, 0x3a4256), glow = r.pick([k.pal.accent, k.pal.accent2, 0x9dffb0]), y = 5.5;
  k.actor([{ bob: [0, 0.25, 0], speed: 0.7 }], () => {
    k.lathe(0, y, 0, [[0, -1.4], [R * 0.42, -1.4], [R * 0.6, -0.4], [R * 0.97, 1.2], [R, 1.6], [R * 0.95, 2], [R * 0.6, 3], [R * 0.4, 3.7]], 32, m); k.lathe(0, y, 0, [[R * 0.4, 3.7], [R * 0.42, 4.1], [R * 0.4, 4.3]], 24, d);
    k.dome(0, y + 4.2, 0, R * 0.38, k.mat('glass', mixColor(glow, 0x203040, 0.6), glow, 0.4), { n: 16, ry: R * 0.33 }); k.glow(0, y + 5, 1, glow, R * 0.6, 'breathe', 0.5); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.tube([[Math.cos(a) * R * 0.44, y + 3.65, Math.sin(a) * R * 0.44], [Math.cos(a) * R * 0.7, y + 2.75, Math.sin(a) * R * 0.7], [Math.cos(a) * R * 0.93, y + 2.06, Math.sin(a) * R * 0.93]], 0.12, d, 3); }
    k.actor([{ spin: [0, 1, 0], speed: 0.5 }], () => { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, c = i % 2 ? glow : k.pal.window; k.sphere(Math.cos(a) * R * 0.99, y + 1.6, Math.sin(a) * R * 0.99, 0.42, bright(k, c, 0.8), { n: 6, rows: 4 }); k.glow(Math.cos(a) * R * 1.02, y + 1.6, Math.sin(a) * R * 1.02, c, 1.5, 'chase', 0.9); } });
    k.push(); k.translate(0, y - 1.42, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, R * 0.3, 0.2, bright(k, glow, 0.9), 24); k.pop(); k.cyl(0, y - 1.55, 0, R * 0.16, R * 0.16, 0.14, 14, bright(k, glow, 0.8));
  });
  for (let i = 0; i < 3; i++) { const a = 0.5 + (i / 3) * TAU; k.strut([Math.cos(a) * R * 0.5, y - 0.6, Math.sin(a) * R * 0.5], [Math.cos(a) * R * 0.72, 0.2, Math.sin(a) * R * 0.72], 0.24, d, 5); k.cyl(Math.cos(a) * R * 0.72, 0, Math.sin(a) * R * 0.72, 1.1, 0.8, 0.35, 9, d); }
  k.push(); k.translate(0, 0, R * 0.42); k.poly([[-1.4, 0, 6.5], [1.4, 0, 6.5], [1.2, y - 1.2, 0], [-1.2, y - 1.2, 0]], m); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.glow(e * 1.4, 0.3 + (i / 6) * (y - 1.2), 6.5 - (i / 6) * 6.5, glow, 0.5, 'chase', 1); k.pop();
  k.ray(0, y - 1.3, R * 0.2, [0, -1, 0.35], 6.5, 1.4, 4, glow, { strength: 0.8, mode: 'breathe' }); k.light(0, 3, R * 0.3, glow, 3.4, 20, 'breathe'); k.light(0, 13, 10, k.pal.moon, 1, 20); k.light(-R, 7, 8, k.pal.window, 1.6, 18);
  const skin = k.mat('matte', mixColor(0x8a9a90, glow, 0.25)); for (const [x, h, wave] of [[r.range(-0.6, 0.6), 2.2, true], [r.range(4, 6) * r.sign(), 1.7, false]]) k.at(x, 0, R * 0.42 + 7.4 + r(), r.range(-0.4, 0.4), h / 2, () => { k.tube([[0, 0.7, 0], [0, 1.3, 0]], 0.16, skin, 5, 0.12); for (const e of [-1, 1]) { k.tube([[e * 0.08, 0.7, 0], [e * 0.12, 0, 0]], 0.06, skin, 4); k.tube(wave && e > 0 ? [[0.12, 1.2, 0], [0.42, 1.3, 0], [0.5, 1.75, 0]] : [[e * 0.12, 1.2, 0], [e * 0.3, 0.9, 0], [e * 0.28, 0.55, 0.05]], 0.045, skin, 4); k.sphere(e * 0.12, 1.62, 0.22, 0.085, k.mat('glow', [20, 24, 30], 0, 0.1), { ry: 0.12, n: 6, rows: 4 }); } k.sphere(0, 1.65, 0, 0.29, skin, { ry: 0.34, n: 9, rows: 6 }); });
  for (let i = 0; i < 40; i++) { const a = r() * TAU, q = R * r.range(1.02, 1.35); k.push(); k.translate(Math.cos(a) * q, 0.05, Math.sin(a) * q); k.rotateY(-a); k.rotateZ(-1.2); k.cone(0, 0, 0, 0.12, 1.4, 3, k.mat('grass', [70, 96, 58])); k.pop(); }
}

// A breathing city of holes; something moves from light to light.
function alienhive(k, o) {
  const { r } = o, s = 12, col = body(k, r.pick([0x6a5a78, 0x5a7068, 0x7a5a52]), 0.15), glow = r.pick([k.pal.accent, k.pal.accent2]), T = [[0, 0, 0.52, 2.5], [-0.95, 0.1, 0.36, 1.55], [0.9, -0.15, 0.4, 1.9], [0.38, 0.5, 0.24, 1.05], [-0.5, 0.55, 0.22, 0.85]], q = r() * 6;
  const c = new Clay(); for (const [x, z, w, h] of T) { const lx = r.range(-0.12, 0.12); c.form((a, y, b) => { const t = Math.max(0, Math.min(1, y / h)), W = w * (1.05 - 0.75 * t * t + 0.16 * Math.sin(y * 7.5 + x * 5 + q) * (1 - t * 0.5) + 0.35 * Math.max(0, 0.2 - t)); return Math.max((Math.hypot(a - x - lx * t * t * 2, b - z) - W) * 0.7, y - h); }, { b: 0.16 }); }
  c.limb([-0.9, 0.95, 0.05], [0, 1.25, 0], 0.09, 0.1, { b: 0.12 }).limb([0, 1.5, 0], [0.9, 1.35, -0.1], 0.08, 0.09, { b: 0.12 }).ball([0, -0.1, 0.1], [1.6, 0.22, 1], { b: 0.2 });
  const pores = []; for (let i = 0; i < 46; i++) { const [x, z, w, h] = T[i % 5], y = r.range(0.15, 0.93) * h, a = r.range(0.15, 3), t = y / h, W = w * (1.02 - 0.75 * t * t), p = [x + Math.cos(a) * W, y, z + Math.sin(a) * W], R = r.range(0.04, 0.1) * (1.2 - t * 0.5); if (pores.some((e) => V.len(V.sub(e[0], p)) < R + e[1] + 0.03)) continue; pores.push([p, R]); c.ball(p, [R, R * 1.25, R], { b: 0.04, cut: true }); }
  k.push(); k.scale(s); c.mesh(k, [-1.7, 0, -1], [1.7, 2.58, 1.15], 0.066, k.mat('skin', col, glow, 0.3), { crease: 0.85 }); pores.forEach(([p, R], i) => { k.sphere(p[0], p[1], p[2] - 0.03, R * 0.72, bright(k, i % 4 ? glow : k.pal.window, 0.5), { n: 6, rows: 4 }); if (i % 2) k.glow(p[0], p[1], p[2] + 0.04, i % 4 ? glow : k.pal.window, R * 2.4, 'breathe', 0.7); }); k.pop();
  const egg = k.mat('crystal', glow, k.pal.window, 0.7); for (let i = 0; i < 9; i++) { const x = r.range(-22, 22), z = r.range(9, 14), h = r.range(0.8, 1.6); k.actor([{ pulse: 0.05, speed: 1 + r(), phase: i }], () => { k.sphere(x, h, z, h * 0.8, egg, { ry: h * 1.25, n: 8, rows: 6 }); k.glow(x, h, z, glow, h * 2, 'breathe', 0.5); }); for (let j = 0; j < 4; j++) { const a = j * 1.57 + i; k.tube([[x + Math.cos(a) * h, 0, z + Math.sin(a) * h], [x + Math.cos(a) * h * 1.1, h, z + Math.sin(a) * h * 1.1], [x + Math.cos(a) * h * 0.4, h * 2.4, z + Math.sin(a) * h * 0.4]], 0.14, k.mat('skin', col), 4, 0.03); } }
  for (let i = 0; i < 8; i++) k.actor([{ orbit: [r.range(8, 20), 3, r.range(8, 13)], speed: r.range(0.12, 0.3) * r.sign(), phase: r() * 6, face: true }], () => { const y = r.range(6, 26); k.sphere(0, y, 0, 0.55, k.mat('skin', col, glow, 1), { ry: 0.3, rz: 0.3, n: 6, rows: 4 }); k.glow(-0.4, y, 0, glow, 1.3, 'breathe', 1); });
  k.light(-11, 9, 11, glow, 3, 24, 'breathe'); k.light(10, 13, 11, glow, 3, 24, 'breathe'); k.light(0, 25, 9, k.pal.window, 2, 20, 'breathe');
}

// A keeper's lamp on a drifting rock, in case anyone out there is lost.
function lighthouse_space(k, o) {
  const { r } = o, sky = o.role === 'sky', c = r.pick([0xb8433f, 0x2f6f96, 0xc8862f, 0x6a4a9a]), rock = k.mat('rock', body(k, r.pick([0x6a6070, 0x5a6878])), 0x3a3440), white = k.mat('brick', 0xd0d2dc, 0x9a9cab), band = k.mat('brick', body(k, c, 0.08), shade(c, 0.6)), iron = hull(k, 0x2a2f3c), y0 = sky ? 0 : 15;
  k.actor([{ bob: [0, 0.9, 0], speed: 0.33 }, { swing: [0, 0, 1], amp: 0.03, speed: 0.27 }], () => {
    k.push(); k.translate(0, y0, 0); k.rotateZ(r.range(-0.12, 0.12)); k.blob(0, -5.6, 0, 9, rock, { ry: 6, jag: 0.3, n: 14, rows: 9 }); k.blob(1, -10, 0, 5, rock, { ry: 6, jag: 0.35, n: 10, rows: 7 }); for (let i = 0; i < 6; i++) { const a = r() * 6.28; k.cyl(Math.cos(a) * 6, -1.5, Math.abs(Math.sin(a)) * 5, 0.9, 0.6, 0.6, 9, k.mat('rock', shade([90, 82, 96], 0.7)), k.mat('rock', [30, 26, 36])); }
    const H = 12, at = (t) => 2 - 0.75 * t; for (let i = 0; i < 6; i++) k.cyl(0, -0.4 + (H * i) / 6, 0, at(i / 6), at((i + 1) / 6), H / 6, 14, i % 2 ? white : band); for (let i = 0; i < 3; i++) k.box(0.3 * (i - 1), 1.8 + i * 3.2, at((2 + i * 3.2) / H) - 0.1, 0.55, 0.95, 0.3, bright(k, k.pal.window, 0.7)); k.cyl(0, H - 0.4, 0, 2, 2, 0.3, 14, iron); k.cyl(0, H, 0, 0.95, 0.95, 1.7, 10, bright(k, 0xffe9b0, 0.8)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.strut([Math.cos(a) * 1.9, H - 0.1, Math.sin(a) * 1.9], [Math.cos(a) * 1.9, H + 0.6, Math.sin(a) * 1.9], 0.05, iron, 3); k.strut([Math.cos(a), H, Math.sin(a)], [Math.cos(a), H + 1.7, Math.sin(a)], 0.06, iron, 3); } k.cone(0, H + 1.7, 0, 1.5, 1.4, 10, band);
    k.actor([{ spin: [0, 1, 0], speed: 0.4 }], () => { for (const s of [1, -1]) k.ray(0, H + 0.9, 0, [s, -0.02, 0], 62, 0.5, 6.5, 0xffe2a0, { strength: 0.55 }); }); k.lamp(0, H + 0.9, 0, 0xffe2a0, 3, 26); k.glow(0, H + 0.9, 0, 0xffe2a0, 5, 'breathe', 0.5);
    k.cyl(0, -1.6, 0, 7.6, 7, 1.2, 16, rock, k.mat('grass', body(k, [70, 104, 84]))); cottage(k, 4.4, -0.4, 1.4, 0.6, { ry: -0.25, roof: c, light: true }); k.strut([-4.4, -1, 1], [-4.4, 1.2, 1], 0.07, iron, 3); k.box(-4.4, 1.2, 1, 0.7, 0.45, 0.4, k.mat('metal', body(k, c))); k.glow(-4.4, 1.9, 1, k.pal.accent, 0.8, 'breathe', 0.9); person(k, -3, -0.4, 3, 1.3, { coat: 0x9a4a2f }); k.light(0, -5, 10, k.pal.accent2, 1.8, 18, 'breathe'); k.pop();
  });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.actor([{ spin: [0, 1, 0], speed: 0.05 }, { bob: [0, 1, 0], speed: 0.4, phase: i }], () => k.blob(Math.cos(a) * r.range(12, 16), y0 - 5 + r.range(-4, 5), Math.sin(a) * 11, r.range(0.4, 1.5), rock, { jag: 0.35, n: 6, rows: 4 })); }
}

export default [
  { id: 'dysonring', name: 'Dyson Ring', size: [42, 38, 24], roles: ['hero', 'sky'], tags: { space: 1.1, alien: 0.6, tech: 0.4 }, layouts: ['crater', 'skyisles', 'mirror'], rare: 0.25, build: dysonring },
  { id: 'spacestation', name: 'Space Station', size: [44, 36, 36], roles: ['sky'], tags: { space: 1.2, tech: 0.8, travel: 0.4, lonely: 0.4, cyber: 0.3 }, layouts: ['crater', 'skyisles', 'mirror', 'dunes', 'lavafield', 'rooftops', 'canyon'], rare: 0.6, build: spacestation },
  { id: 'radiodish', name: 'Listening Dish', size: [26, 30, 22], roles: ['hero', 'mid'], tags: { space: 0.9, tech: 1, lonely: 0.7, alien: 0.4, desert: 0.3, hope: 0.4, music: 0.2 }, not: ['undersea', 'street'], build: radiodish },
  { id: 'rocket', name: 'Rocket', size: [32, 36, 24], roles: ['hero'], tags: { space: 1.1, travel: 0.7, tech: 0.6, hope: 0.7, retro: 0.5, childhood: 0.5 }, not: ['undersea', 'forest', 'street'], build: rocket },
  { id: 'launchtower', name: 'Launch Tower', size: [38, 40, 18], roles: ['hero'], tags: { space: 1, epic: 0.8, tech: 0.8, fire: 0.6, industrial: 0.4, travel: 0.4, hope: 0.5 }, not: ['undersea', 'forest', 'street', 'skyisles'], build: launchtower },
  { id: 'biodome', name: 'Glass Garden Dome', size: [50, 18, 34], roles: ['hero'], tags: { space: 0.8, tech: 0.6, nature: 0.6, hope: 0.7, snow: 0.3, desert: 0.3, cozy: 0.4 }, build: biodome },
  { id: 'moonbase', name: 'Moonbase', size: [52, 14, 26], roles: ['hero'], tags: { space: 1.2, tech: 0.8, lonely: 0.5, alien: 0.3, snow: 0.2 }, layouts: ['crater', 'dunes', 'mirror', 'lavafield', 'alpine', 'floes', 'canyon'], build: moonbase },
  { id: 'crashedship', name: 'Crashed Starship', size: [44, 26, 22], roles: ['hero'], tags: { space: 0.9, alien: 0.7, ruins: 0.8, danger: 0.6, desert: 0.5, tech: 0.4, war: 0.4, lonely: 0.3 }, not: ['street', 'rooftops'], build: crashedship },
  { id: 'ufoLanded', name: 'Visitors', size: [30, 17, 28], roles: ['hero'], tags: { alien: 1.2, space: 0.7, rural: 0.4, spooky: 0.4, retro: 0.4, dreamy: 0.3, roadtrip: 0.3 }, not: ['undersea', 'street', 'rooftops'], build: ufoLanded },
  { id: 'alienhive', name: 'Breathing Hive', size: [42, 32, 26], roles: ['hero'], tags: { alien: 1.2, danger: 0.6, space: 0.5, jungle: 0.4, spooky: 0.5, abstract: 0.3 }, build: alienhive },
  { id: 'lighthouse_space', name: 'Lighthouse of the Stars', size: [24, 32, 20], roles: ['hero', 'sky'], tags: { space: 1, lonely: 0.9, dreamy: 0.9, hope: 0.8, abstract: 0.4, magic: 0.4, sky: 0.5 }, not: ['undersea'], rare: 0.5, build: lighthouse_space },
];
