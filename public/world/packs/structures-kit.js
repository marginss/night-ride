// Small building parts shared by the structure packs.
import { mixColor, shade } from '../kit.js';

export const TAU = Math.PI * 2;
export const tint = (k, c, t = 0.2) => mixColor(c, k.pal.ground, t);
export const lit = (k, c = k.pal.window, e = 0.55) => k.mat('glow', c, c, e);
export const wallMats = (k, type, c, t = 0.2) => { const a = tint(k, c, t); return [k.mat(type, a, shade(a, 0.62)), k.mat(type, shade(a, 1.25), shade(a, 0.8)), k.mat(type, shade(a, 0.6), shade(a, 0.4))]; };

// Flat panel facing the viewer.
export const pane = (k, x, y, z, w, h, m) => k.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], m);
// Window with frame, crossbar and sill.
export function win(k, x, y, z, w, h, m, frame) {
  pane(k, x, y - 0.12, z + 0.05, w + 0.34, h + 0.3, frame); pane(k, x, y, z + 0.1, w, h, m);
  pane(k, x, y, z + 0.15, 0.1, h, frame); pane(k, x, y + h * 0.55, z + 0.15, w, 0.1, frame); k.box(x, y - 0.25, z + 0.15, w + 0.6, 0.16, 0.4, frame);
}
const pointed = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.62], [w * 0.36, h * 0.8], [0, h], [-w * 0.36, h * 0.8], [-w / 2, h * 0.62]];
const rounded = (w, h, n = 6) => { const r = w / 2, p = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([r * Math.cos(a), h - r + r * Math.sin(a)]); } return p; };
// Pointed or round-headed opening, optionally with a frame and mullion.
export function lancet(k, x, y, z, w, h, m, frame, round) {
  const put = (s, dz, mm) => k.poly((round ? rounded : pointed)(w + s, h + s * 0.8).map(([a, b]) => [x + a, y + b - s * 0.25, z + dz]), mm);
  if (frame) put(0.45, 0.04, frame); put(0, 0.1, m);
  if (frame && w > 0.9) { pane(k, x, y, z + 0.15, 0.13, h * 0.92, frame); pane(k, x, y + h * 0.42, z + 0.15, w, 0.12, frame); }
}
export function disc(k, x, y, z, r, m, n = 14) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } k.poly(p, m); }
// Stained glass wheel.
export function rose(k, x, y, z, r, frame) {
  const { accent, accent2, window } = k.pal, cs = [accent, window, accent2];
  disc(k, x, y, z + 0.05, r * 1.12, frame, 20);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 0.82) / 12) * TAU; for (const [p, q, j] of [[0.3, 0.6, 0], [0.66, 0.98, 1]]) k.poly([[p, a], [q, a], [q, b], [p, b]].map(([s, t]) => [x + Math.cos(t) * r * s, y + Math.sin(t) * r * s, z + 0.12]), lit(k, cs[(i + j) % 3], 0.4)); }
  disc(k, x, y, z + 0.14, r * 0.24, lit(k, window, 0.7), 8);
}
// Steps falling towards the viewer from a landing at (y + n * rise), back edge z.
export function stairs(k, x, y, z, w, n, rise, run, m, side = m) {
  for (let i = 0; i < n; i++) {
    const t = y + rise * (n - i), a = z + run * i, b = a + run, c = w / 2;
    k.poly([[x - c, t, b], [x + c, t, b], [x + c, t, a], [x - c, t, a]], m); pane(k, x, t - rise, b, w, rise, side);
    for (const s of [-c, c]) k.poly([[x + s, y, a], [x + s, y, b], [x + s, t, b], [x + s, t, a]], side);
  }
}
export function lantern(k, x, y, z, c, s = 0.5, glow = 1.6, mode = 'candle') {
  k.sphere(x, y, z, s, lit(k, c, 0.5), { ry: s * 1.15, n: 7, rows: 4 }); const d = k.mat('wood', 0x2a1c20); k.cyl(x, y + s, z, s * 0.5, s * 0.4, s * 0.25, 5, d); k.cyl(x, y - s * 1.3, z, s * 0.35, s * 0.45, s * 0.25, 5, d);
  if (glow) k.glow(x, y, z, c, glow, mode, 0.6);
}
// Lantern on a string, rocking in the wind.
export const hung = (k, x, y, z, c, s = 0.4, drop = 0.6, glow = 1.4) => k.at(x, y, z, 0, 1, () => k.actor([{ swing: [0, 0, 1], amp: 0.13, speed: 1.1 + k.r() * 0.5, phase: k.r() * 6 }], () => { k.strut([0, 0, 0], [0, -drop, 0], 0.035, k.mat('wood', 0x2a1c20), 3); lantern(k, 0, -drop - s, 0, c, s, glow); }));
export function fire(k, x, y, z, s = 1, power = 2.2, radius = 16) {
  const c = [0xff5a1f, 0xffa032, 0xffe08a];
  for (let i = 0; i < 3; i++) k.at(x, y, z, 0, 1, () => k.actor([{ swing: [i % 2, 0, 1], amp: 0.12, speed: 5 + i * 2.3, phase: i * 2 }, { pulse: 0.16, speed: 7 + i * 3, phase: i }], () => k.cone((i - 1) * 0.08 * s, i * 0.06 * s, i * 0.12 * s, s * (0.5 - i * 0.13), s * (1.5 - i * 0.36), 5, lit(k, c[i], 0.45))));
  k.lamp(x, y + s * 0.8, z + s * 0.3, 0xff9a40, power, radius, 'candle');
}
export function flag(k, x, y, z, w, h, c) { k.at(x, y, z, 0, 1, () => k.actor([{ swing: [0, 1, 0], amp: 0.35, speed: 1.4, phase: k.r() * 6 }], () => k.poly([[0, h, 0], [0, 0, 0], [w, h * 0.5, 0]], k.mat('cloth', c, c, 0.3, 0.3)))); }
export function banner(k, x, y, z, w, h, c, c2 = c) { const m = k.mat('cloth', c, c2, 0.35, 0.12, 1.2 / w); k.poly([[x - w / 2, y, z], [x - w / 2, y - h, z], [x, y - h - w * 0.4, z], [x + w / 2, y - h, z], [x + w / 2, y, z]], m); }
export function column(k, x, y, z, r, h, m, cap = m, n = 8) { k.box(x, y, z, r * 2.7, r * 0.6, r * 2.7, cap); k.cyl(x, y + r * 0.6, z, r, r * 0.84, h - r * 1.5, n, m); k.cyl(x, y + h - r * 0.9, z, r * 0.84, r * 1.25, r * 0.4, n, cap); k.box(x, y + h - r * 0.5, z, r * 2.6, r * 0.5, r * 2.6, cap); }
export function cypress(k, x, z, h) { const c = tint(k, 0x1f4338, 0.2), m = k.mat('leaf', c, shade(c, 1.5), 0.5, 0.1); k.cyl(x, 0, z, 0.2, 0.15, h * 0.2, 4, k.mat('wood', 0x3b2b28)); k.blob(x, h * 0.54, z, h * 0.12, m, { ry: h * 0.47, jag: 0.16, n: 7, rows: 6 }); }
export function shrub(k, x, y, z, r, c = 0x2c5540) { const a = tint(k, c); k.blob(x, y, z, r, k.mat('leaf', a, shade(a, 1.5), 0.5, 0.15), { jag: 0.25, n: 7, rows: 4 }); }
export function rock(k, x, y, z, r, c = 0x666a78) { k.blob(x, y, z, r, k.mat('rock', tint(k, c, 0.3)), { ry: r * 0.75, jag: 0.32, n: 7, rows: 5 }); }
// Round shaft crowned by an onion or bulb; w = widest radius.
export function onion(k, x, y, z, w, h, m, tip, n = 14) {
  const p = [[0.62, 0], [0.8, 0.05], [1, 0.2], [1.02, 0.3], [0.88, 0.45], [0.55, 0.62], [0.25, 0.77], [0.08, 0.92], [0, 1]].map(([r, q]) => [r * w, q * h]); k.lathe(x, y, z, p, n, m);
  if (tip) { k.strut([x, y + h * 0.95, z], [x, y + h * 1.32, z], w * 0.045, tip, 4); k.sphere(x, y + h * 1.12, z, w * 0.11, tip, { n: 6, rows: 4 }); }
}
export function crescent(k, x, y, z, r, m) { const p = []; for (let i = 0; i <= 10; i++) { const a = -0.9 + (i / 10) * 4.9 + 0.0; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } k.tube(p, r * 0.16, m, 4); }
export function cross(k, x, y, z, h, m) { k.box(x, y, z, h * 0.13, h, h * 0.13, m); k.box(x, y + h * 0.6, z, h * 0.6, h * 0.13, h * 0.13, m); }
export function smoke(k, x, y, z, s = 1) { for (let i = 0; i < 4; i++) k.at(x, y, z, 0, 1, () => k.actor([{ bob: [0.25 * s * i, 0.35 * s, 0], speed: 0.5 + i * 0.1, phase: i }], () => k.glow(0.35 * i * i * s * 0.3, (0.6 + i * 1.3) * s, 0, k.pal.low, (0.7 + i * 0.5) * s, 'breathe', 0.16 - i * 0.025))); }
// Stone lantern with a burning heart.
export function toro(k, x, z, s = 1, y = 0, light = true, posts = true) {
  const m = k.mat('stone', tint(k, 0x7c8290, 0.25)); k.at(x, y, z, 0, s, () => { k.cyl(0, 0, 0, 0.55, 0.45, 0.3, 6, m); k.cyl(0, 0.3, 0, 0.2, 0.17, 1.1, 6, m); k.cyl(0, 1.4, 0, 0.25, 0.5, 0.25, 6, m); k.box(0, 1.65, 0, 0.5, 0.5, 0.5, lit(k, k.pal.window, 0.55)); if (posts) for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * 0.27, 1.65, b * 0.27, 0.1, 0.5, 0.1, m); k.cyl(0, 2.15, 0, 0.75, 0.12, 0.4, 6, m); k.sphere(0, 2.65, 0, 0.13, m, { n: 5, rows: 3 }); if (light) k.glow(0, 1.9, 0.3, k.pal.window, 1.5, 'candle', 0.7); });
}
// Wall pierced by one round (or pointed) opening; real depth, open behind. Origin bottom centre.
export function archBay(k, x, y, z, w, h, ow, oh, d, m, { inner = m, tip = 0, n = 6, back = true } = {}) {
  const r = ow / 2, s = oh - r - tip, f = z + d / 2, b = z - d / 2, P = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI, q = Math.sin(a); P.push([x + r * Math.cos(a), y + s + r * q + tip * Math.pow(q, 3)]); }
  for (const zz of back ? [f, b] : [f]) {
    for (const e of [-1, 1]) { const c = (w - ow) / 2; if (c > 0.01) k.poly([[x + e * (ow / 2 + c / 2) - c / 2, y, zz], [x + e * (ow / 2 + c / 2) + c / 2, y, zz], [x + e * (ow / 2 + c / 2) + c / 2, y + h, zz], [x + e * (ow / 2 + c / 2) - c / 2, y + h, zz]], m); }
    for (let i = 0; i < n; i++) { const [a, p] = P[i], [c, q] = P[i + 1]; k.poly([[a, p, zz], [c, q, zz], [c, y + h, zz], [a, y + h, zz]], m, [[a, p], [c, q], [c, y + h], [a, y + h]]); }
  }
  const S = [[x - r, y], ...P, [x + r, y]]; for (let i = 0; i + 1 < S.length; i++) k.poly([[S[i][0], S[i][1], f], [S[i + 1][0], S[i + 1][1], f], [S[i + 1][0], S[i + 1][1], b], [S[i][0], S[i][1], b]], inner);
}
// Bowl fire on a stand.
export function brazier(k, x, y, z, s = 1, power = 2, radius = 14, light = true) {
  const m = k.mat('metal', 0x3a3236); k.cyl(x, y, z, 0.35 * s, 0.14 * s, 0.9 * s, 6, m); k.cyl(x, y + 0.9 * s, z, 0.2 * s, 0.62 * s, 0.4 * s, 7, m);
  if (light) fire(k, x, y + 1.2 * s, z, 0.8 * s, power, radius); else { k.cone(x, y + 1.25 * s, z, 0.42 * s, 1.2 * s, 5, lit(k, 0xff9a3c, 0.4)); k.glow(x, y + 1.8 * s, z, 0xff8a30, 1.6 * s, 'candle', 0.7); }
}
