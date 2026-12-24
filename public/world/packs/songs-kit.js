// Shapes shared by the song packs: outlines, stroke lettering, neon, little people, cars, flames.
import { mixColor, shade } from '../kit.js';

export const TAU = Math.PI * 2;
export const tint = (k, c, t = 0.14) => mixColor(c, k.pal.ground, t);
// Matte paint with a little light of its own, so big props never sink into the dark.
export const soft = (k, c, e = 0.3, sway = 0) => { const a = tint(k, c, 0.1); return k.mat('cloth', a, a, e, sway); };
export const glowMat = (k, c, e = 0.4) => k.mat('glow', c, c, e);
export const tubeLight = (k, c, mode = 'steady') => k.mat('neon', c, c, { steady: 0.2, beat: 0.5, faulty: 0.95 }[mode]);
export const gold = (k, c = 0xf0b23f) => k.mat('gold', c);
export const chrome = (k, c = 0xaeb8cc) => k.mat('metal', tint(k, c, 0.1));

export function ell(x, y, rx, ry = rx, n = 20, a0 = 0, a1 = TAU) {
  const full = Math.abs(a1 - a0) >= TAU - 0.001, out = [];
  for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
  return out;
}
// Catmull-Rom curve through 2D or 3D points.
export function curve(p, steps = 5, closed = false) {
  const n = p.length, out = [], at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  if (!closed) out.push(p[n - 1].slice());
  return out;
}
export const flip = (p) => p.map(([x, y]) => [-x, y]).reverse();
export const scaleTo = (p, f, cx = 0, cy = 0, fy = f) => p.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * fy]);

const cuts = new WeakMap();
function cut(P) {
  if (cuts.has(P)) return cuts.get(P);
  let area = 0; const n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const id = P.map((_, i) => i); if (area < 0) id.reverse();
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), out = [];
  for (let guard = 0; id.length > 3 && guard < 4000; guard++) {
    let found = false;
    for (let i = 0; i < id.length; i++) {
      const ia = id[(i + id.length - 1) % id.length], ib = id[i], ic = id[(i + 1) % id.length], a = P[ia], b = P[ib], c = P[ic];
      if (cross(a, b, c) <= 1e-9) continue;
      if (id.some((j) => j !== ia && j !== ib && j !== ic && cross(a, b, P[j]) >= 0 && cross(b, c, P[j]) >= 0 && cross(c, a, P[j]) >= 0)) continue;
      out.push([ia, ib, ic]); id.splice(i, 1); found = true; break;
    }
    if (!found) id.splice(0, 1);
  }
  if (id.length === 3) out.push(id);
  cuts.set(P, out); return out;
}
// Flat shape of any simple outline, facing the camera.
export function card(k, P, z, m, sway = 1) { const id = P.map(([x, y]) => k.vert(x, y, z, 0, 0, 1, x, y, m, sway)); for (const [a, b, c] of cut(P)) k.face(id[a], id[b], id[c]); }
// The same with depth from z0 (back) to z1 (front).
export function plate(k, P, z0, z1, m, side = m) {
  card(k, P, z1, m); const n = P.length;
  for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % n]; k.poly([[a, b, z1], [a, b, z0], [c, d, z0], [c, d, z1]], side); }
}
// Pillow: rings shrink towards (cx,cy) while they rise by depth on the front.
export function puff(k, P, depth, m, { cx = 0, cy = 0, rings = 4, back = true, z = 0 } = {}) {
  for (const s of back ? [1, -1] : [1]) {
    const rows = [];
    for (let j = 0; j < rings; j++) { const t = j / rings, f = Math.cos(t * 1.5708), h = Math.sin(t * 1.5708) * depth * s; rows.push(P.map(([x, y]) => { const X = cx + (x - cx) * f, Y = cy + (y - cy) * f; return k.vert(X, Y, z + h, (x - cx) * f / 3, (y - cy) * f / 3, s * (0.15 + t * 3), X, Y, m); })); }
    const c = k.vert(cx, cy, z + depth * s, 0, 0, s, cx, cy, m), n = P.length;
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; if (j + 1 < rings) { k.face(rows[j][i], rows[j][q], rows[j + 1][q]); k.face(rows[j][i], rows[j + 1][q], rows[j + 1][i]); } else k.face(rows[j][i], rows[j][q], c); }
  }
}
export const lift = (P, z = 0) => P.map((p) => [p[0], p[1], z]);
// Glass tube bent along a flat outline.
export function neon(k, P, z, r, m, closed = false) { const q = lift(P, z); if (closed) q.push(q[0].slice()); k.tube(q, r, m, 4); }
// Round thing whose face looks at the camera: base at z, front at z + d.
export function disc(k, x, y, z, r, d, n, m, cap = m, r1 = r) { k.push(); k.translate(x, y, z); k.rotateX(Math.PI / 2); k.cyl(0, 0, 0, r, r1, d, n, m, cap); k.pop(); }
export function annulus(k, x, y, z, r0, r1, n, m, a0 = 0, a1 = TAU) {
  const row = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, c = Math.cos(a), s = Math.sin(a); row.push([k.vert(x + c * r0, y + s * r0, z, 0, 0, 1, c * r0, s * r0, m), k.vert(x + c * r1, y + s * r1, z, 0, 0, 1, c * r1, s * r1, m)]); }
  for (let i = 0; i < n; i++) { k.face(row[i][0], row[i][1], row[i + 1][1]); k.face(row[i][0], row[i + 1][1], row[i + 1][0]); }
}
export const quad = (k, x, y, z, w, h, m) => k.poly([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], m);
// Flat stroke between two points in the picture plane.
export function stroke(k, a, b, w, z, m, w1 = w) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l / 2, ny = dx / l / 2;
  k.poly([[a[0] + nx * w, a[1] + ny * w, z], [a[0] - nx * w, a[1] - ny * w, z], [b[0] - nx * w1, b[1] - ny * w1, z], [b[0] + nx * w1, b[1] + ny * w1, z]], m);
}
// Square bar with depth, ends reach past the corner so letters join.
export function bar(k, a, b, w, z0, z1, m, side = m) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = ((b[0] - a[0]) / l) * w * 0.5, uy = ((b[1] - a[1]) / l) * w * 0.5, A = [a[0] - ux, a[1] - uy], B = [b[0] + ux, b[1] + uy];
  plate(k, [[A[0] + uy, A[1] - ux], [B[0] + uy, B[1] - ux], [B[0] - uy, B[1] + ux], [A[0] - uy, A[1] + ux]], z0, z1, m, side);
}

// --- lettering: strokes on a 4 x 6 grid, digit pairs are x,y ------------
const FONT = {
  A: '000416364440 0343', B: '00063645443303 3342413000', C: '4536160501103041', D: '00062644422000', E: '46060040 0333', F: '460600 0333', G: '45361605011030414323', H: '0006 4046 0343', I: '1030 2026 1636', J: '4641301001', K: '0006 460340', L: '060040', M: '0006234640', N: '00064046', O: '160501103041453616', P: '00063645443303', Q: '160501103041453616 2240', R: '00063645443303 2340', S: '453616050413334241301001', T: '0646 2620', U: '060110304146', V: '062046', W: '0610233046', X: '0046 0640', Y: '062346 2320', Z: '06460040',
  0: '160501103041453616 1135', 1: '152620 1030', 2: '05163645440040', 3: '0516364544334241301001 1333', 4: '30360242', 5: '460604344341301001', 6: '4536160501103041423303', 7: '064620', 8: '163645443313040516 13020110304142 4233', 9: '0110304145361605041343',
  '!': '2622 2120', '?': '05163645443322 2120', '-': '1333', '+': '0343 2521', '.': '2021', "'": '2624', '&': '40051626250201102042', $: '453616050413334241301001 2620', '*': '20040516253645 4420', ':': '2425 2122', '/': '0046',
};
export const textWidth = (s, h) => (s.length * 5.5 - 1.5) * h / 6;
// Calls fn(points, letterIndex) for every pen stroke of the text, centred on cx with its foot at y.
export function letters(str, cx, y, h, fn) {
  const s = h / 6, x0 = cx - textWidth(str, h) / 2;
  [...str.toUpperCase()].forEach((ch, i) => { for (const line of (FONT[ch] || '').split(' ')) { if (!line) continue; const p = []; for (let j = 0; j + 1 < line.length; j += 2) p.push([x0 + (i * 5.5 + +line[j]) * s, y + +line[j + 1] * s]); fn(p, i); } });
}
export function neonText(k, str, cx, y, z, h, m, r = h * 0.055) { letters(str, cx, y, h, (p) => neon(k, p, z, r, m)); }
export function flatText(k, str, cx, y, z, h, m, w = h * 0.13) { letters(str, cx, y, h, (p) => { for (let i = 0; i + 1 < p.length; i++) stroke(k, p[i], p[i + 1], w, z, m); }); }
// Text that is always lit but cheap, on a dark board with a frame.
export function signBoard(k, str, cx, y, z, h, c, { back = 0x161723, frame = c, mode = 'steady', pad = 0.45, bold = false } = {}) {
  const w = textWidth(str, h) + h * pad * 2.4, H = h * (1 + pad * 1.7); k.box(cx, y, z - 0.3, w, H, 0.5, k.mat('metal', tint(k, back)));
  const m = tubeLight(k, c, mode); if (bold) flatText(k, str, cx, y + h * pad * 0.85, z + 0.03, h, m, h * 0.18); else neonText(k, str, cx, y + h * pad * 0.85, z + 0.15, h, m, h * 0.06);
  if (frame) neon(k, [[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2, y + H], [cx - w / 2, y + H]], z + 0.05, 0.09, tubeLight(k, frame), true);
  return [w, H];
}
// Row of bulbs along a line; every few of them run as a chase.
export function bulbs(k, P, step, s, c, closed = false, chase = 3, z = 0) {
  const m = glowMat(k, c, 0.62), q = closed ? [...P, P[0]] : P; let n = 0, left = 0;
  for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = left; for (; d < l; d += step) { const t = d / l, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; quad(k, x, y, z, s, s, m); if (chase && n++ % chase === 0) k.glow(x, y, z + 0.1, c, s * 2.4, 'chase', 0.7); } left = d - l; }
}

// --- people ---------------------------------------------------------------
const BODY = [[-0.1, 0], [-0.02, 0], [0, 0.42], [0.03, 0], [0.11, 0], [0.12, 0.45], [0.16, 0.78], [0.11, 0.83], [0.035, 0.85], [0.07, 0.9], [0.065, 0.97], [0, 1], [-0.065, 0.97], [-0.07, 0.9], [-0.035, 0.85], [-0.11, 0.83], [-0.16, 0.78], [-0.12, 0.45]];
const GOWN = [[-0.24, 0], [0.24, 0], [0.1, 0.52], [0.13, 0.78], [0.09, 0.83], [0.035, 0.85], [0.1, 0.8], [0.09, 0.97], [0, 1], [-0.08, 0.97], [-0.1, 0.8], [-0.035, 0.85], [-0.09, 0.83], [-0.13, 0.78], [-0.1, 0.52]];
const BUST = [[-0.17, 0], [0.17, 0], [0.17, 0.74], [0.1, 0.83], [0.035, 0.85], [0.07, 0.9], [0.065, 0.97], [0, 1], [-0.065, 0.97], [-0.07, 0.9], [-0.035, 0.85], [-0.1, 0.83], [-0.17, 0.74]];
const shapes = { body: BODY, gown: GOWN, bust: BUST };
// Silhouette of height h. arms: [left, right] as [shoulder angle, elbow angle] measured from hanging down.
export function person(k, x, y, z, h, m, { kind = 'body', arms = [[0.25, 0.1], [0.25, 0.1]], sway = 1 } = {}) {
  k.push(); k.translate(x, y, z); k.scale(h, h, 1); card(k, shapes[kind], 0, m, sway);
  arms.forEach((a, i) => { if (!a) return; const s = i ? 1 : -1, p = [s * 0.13, 0.79], q = [p[0] + s * Math.sin(a[0]) * 0.19, p[1] - Math.cos(a[0]) * 0.19], e = [q[0] + s * Math.sin(a[1]) * 0.18, q[1] - Math.cos(a[1]) * 0.18]; stroke(k, p, q, 0.07, 0.02, m); stroke(k, q, e, 0.055, 0.02, m); });
  k.pop();
  return arms.map((a, i) => { if (!a) return null; const s = i ? 1 : -1; return [x + h * s * (0.13 + Math.sin(a[0]) * 0.19 + Math.sin(a[1]) * 0.18), y + h * (0.79 - Math.cos(a[0]) * 0.19 - Math.cos(a[1]) * 0.18), z]; });
}

// --- fire, stands, cars ---------------------------------------------------
export function flame(k, x, y, z, h, { c = 0xff7a22, c2 = 0xffd873, power = 1.6, radius = 18, light = true } = {}) {
  const P = [[0.02, 0], [0.13, 0.06], [0.2, 0.2], [0.17, 0.4], [0.09, 0.64], [0.03, 0.85], [0, 1]].map(([a, b]) => [a * h, b * h]);
  k.push(); k.translate(x, y, z);
  k.actor([{ swing: [0, 0, 1], amp: 0.07, speed: 3.1, phase: x }, { pulse: 0.05, speed: 7.3, phase: x * 2 }], () => { k.lathe(0, 0, 0, P, 9, glowMat(k, c, 0.4)); k.lathe(0, h * 0.03, h * 0.11, P.map(([a, b]) => [a * 0.62, b * 0.66]), 8, glowMat(k, c2, 0.62)); k.lathe(0, h * 0.02, h * 0.18, P.map(([a, b]) => [a * 0.3, b * 0.34]), 6, glowMat(k, 0xfff6dd, 0.8)); });
  k.pop(); if (light) k.light(x, y + h * 0.5, z + h * 0.4, c2, power, radius, 'candle'); k.glow(x, y + h * 0.4, z + h * 0.2, c, h * 0.95, 'candle', 0.6);
}
// Theatre lamp on the floor pointing up at the prop.
export function uplight(k, x, z, c, power = 2, radius = 20, aim = 0) { k.box(x, 0, z, 1, 0.7, 0.8, k.mat('metal', 0x20232f)); k.glow(x, 0.9, z, c, 1.4, 'steady', 0.8); k.light(x, 2.4, z + 0.6, c, power, radius); if (aim) k.ray(x, 0.8, z, [-x * 0.03 * aim, 1, -0.2], 22, 0.3, 3.4, c, { strength: 0.2 }); }
export function stanchion(k, x, z, h = 1.6) { const g = gold(k); k.cyl(x, 0, z, h * 0.22, h * 0.2, h * 0.08, 8, g); k.cyl(x, 0, z, h * 0.05, h * 0.05, h, 5, g); k.sphere(x, h * 1.05, z, h * 0.1, glowMat(k, 0xffc65c, 0.15), { n: 6, rows: 4 }); return [x, h * 0.92, z]; }
export function velvet(k, P, h = 1.6, c = 0xc01838) { const m = soft(k, c, 0.75); let last = null; for (const [x, z] of P) { const t = stanchion(k, x, z, h); if (last) k.cable(last, t, h * 0.3, h * 0.055, m, 6); last = t; } }
export function wheel(k, x, y, z, r, d, dark, rim) { disc(k, x, y, z - d / 2, r, d, 12, dark); disc(k, x, y, z + d / 2, r * 0.62, 0.05, 10, rim); disc(k, x, y, z + d / 2 + 0.05, r * 0.2, 0.05, 6, dark); }
// Saloon seen from the side, nose towards +x. kind: limo, hearse, sedan.
export function car(k, { L = 10, paint = 0x12131c, kind = 'limo', inside = 0xffc27a, W = 2.5, beam = true } = {}) {
  const b = k.mat('metal', tint(k, paint, 0.06)), dark = k.mat('matte', 0x0a0b10), ch = chrome(k, 0xd5dcea), h = L / 2, f = h - 2.6, t = kind === 'hearse' ? -h + 0.25 : -h + 1.7;
  plate(k, [[-h, 0.5], [h, 0.5], [h + 0.08, 0.95], [h - 0.25, 1.18], [f, 1.36], [t, 1.36], [-h, 1.25]], -W / 2, W / 2, b);
  const top = kind === 'hearse' ? 2.55 : 2.2, roof = [[f - 0.1, 1.36], [f - 1.15, top - 0.08], [f - 1.7, top], [t + 0.8, top], [t + 0.15, top - 0.15], [t - (kind === 'hearse' ? 0 : 0.45), 1.36]]; plate(k, roof, -W / 2 + 0.12, W / 2 - 0.12, b);
  // glass with the cabin light behind it
  const gl = glowMat(k, inside, 0.05), gz = W / 2 - 0.09, n = Math.max(2, Math.round((f - t - 2) / 1.7)), x0 = t + 0.55, x1 = f - 1.25, step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) k.poly([[x0 + i * step + 0.09, 1.45, gz], [x0 + (i + 1) * step - 0.09 + (i === n - 1 ? 0.75 : 0), 1.45, gz], [x0 + (i + 1) * step - 0.09, top - 0.22, gz], [x0 + i * step + 0.09, top - 0.22, gz]], i % 3 === 1 ? glowMat(k, inside, 0.24) : gl);
  if (kind === 'hearse') { for (const s of [0, 1]) neon(k, curve([[x0 + step * (s + 0.15), 1.5], [x0 + step * (s + 0.55), 2.2], [x0 + step * (s + 0.85), 1.6]], 4), gz + 0.04, 0.045, ch); }
  k.box(0, 1.24, W / 2, L * 0.93, 0.07, 0.05, ch); k.box(0, 0.56, W / 2, L * 0.72, 0.1, 0.06, ch); k.box(h + 0.05, 0.6, 0, 0.16, 0.26, W, ch); k.box(-h - 0.04, 0.6, 0, 0.16, 0.26, W, ch);
  for (const x of [h - 1.5, -h + 1.75]) wheel(k, x, 0.52, W / 2 - 0.12, 0.54, 0.36, dark, ch);
  for (const s of [-1, 1]) { k.box(h + 0.04, 0.86, s * W * 0.36, 0.12, 0.24, 0.5, glowMat(k, 0xfff0c8, 0.9)); k.box(-h - 0.03, 0.86, s * W * 0.36, 0.1, 0.24, 0.5, glowMat(k, 0xff2a34, 0.6)); }
  k.glow(h + 0.2, 0.95, W * 0.4, 0xfff0c8, 1.5); k.glow(-h - 0.2, 0.95, W * 0.4, 0xff2a34, 0.9);
  if (beam) { k.ray(h, 0.95, W * 0.3, [1, -0.05, 0], 14, 0.2, 2, 0xffecc0, { strength: 0.4 }); k.light(h + 3, 1, W * 0.5, 0xffecc0, 1.4, 9); }
}
// Facade with lit windows.
export function house(k, x, z, w, h, d, c, { share = 0.6, trim = shade(c, 1.35), cornice = 0.5 } = {}) { k.box(x, 0, z, w, h, d, k.mat('cozy', tint(k, c), k.pal.window, share), k.mat('matte', shade(tint(k, c), 0.6))); if (cornice) k.box(x, h, z, w + cornice, cornice, d + cornice, k.mat('stone', tint(k, trim))); }
export const HEART = curve([[0, -1], [0.55, -0.45], [0.98, 0.12], [0.96, 0.62], [0.56, 0.9], [0.16, 0.74], [0, 0.44], [-0.16, 0.74], [-0.56, 0.9], [-0.96, 0.62], [-0.98, 0.12], [-0.55, -0.45]], 4, true);
export const STAR = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.42 : 1; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const at = (P, x, y, s, sy = s) => P.map(([a, b]) => [x + a * s, y + b * sy]);
// Round brilliant, point down: girdle radius r, tip at y.
export function brilliant(k, x, y, z, r, c, c2 = 0xffffff, n = 10) {
  const w = k.mat('crystal', shade(c, 0.5), shade(c2, 0.6), 0.3), g = k.mat('crystal', shade(c, 0.85), shade(c2, 0.8), 0.6), d = k.mat('crystal', shade(c, 0.24), shade(c2, 0.4), 0.1), pick = [w, g, d], ring = (q, h, off) => Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * TAU; return [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]; });
  const A = ring(r, r * 0.95, 0), B = ring(r, r * 1.03, 0), C = ring(r * 0.78, r * 1.28, 0.5), T = ring(r * 0.52, r * 1.42, 0), M = ring(r * 0.52, r * 0.42, 0.5), tip = [x, y, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.poly([tip, M[i], M[j]], pick[i % 3]); k.poly([M[i], A[i], A[j]], pick[(i + 1) % 3]); k.poly([M[i], A[j], M[j]], pick[(i + 2) % 3]); k.poly([A[i], A[j], B[j], B[i]], g); k.poly([B[i], B[j], C[i]], pick[(i + 1) % 3]); k.poly([C[i], B[j], C[j]], pick[i % 3]); k.poly([C[i], C[j], T[j]], pick[(i + 2) % 3]); k.poly([C[i], T[j], T[i]], g); }
  k.poly(T, g);
}
// Studio plinth of light under a floating or planted prop.
export function floorGlow(k, r, c, power = 2, y = 1.2, z = 0) { k.light(0, y, z + r * 0.6, c, power, r * 1.9); }
// Things meant for the water climb onto the shore when they were given land instead.
export function afloat(k, o) { const h = o.height ? o.height(o.x, o.z) : 0; if (o.surface !== 'none' && h < o.y) return true; if (h > o.y) k.translate(0, h - o.y, 0); return false; }
