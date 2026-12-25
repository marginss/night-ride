// Shared pieces for the city packs: facades, lettering, neon shapes, interiors, street furniture and roofs.
import { mixColor, shade, rng } from '../kit.js';
import { say } from './signs.js';

export const tint = (k, c, t = 0.2) => mixColor(c, k.pal.ground, t);
export const lit = (k, c, e = 0.1) => k.mat('glow', c, c, e);
export const neonMat = (k, c, mode = 'steady') => k.mat('neon', c, c, { steady: 0.1, chase: 0.5, faulty: 0.9 }[mode]);
export const WARM = 0xffb45e, CREAM = 0xffe0a8;

// Front-facing rectangle; t = material of the upper edge, for painted gradients.
export function Q(k, x0, y0, x1, y1, z, m, t = m) {
  const w = x1 - x0, h = y1 - y0;
  const a = k.vert(x0, y0, z, 0, 0, 1, 0, 0, m), b = k.vert(x1, y0, z, 0, 0, 1, w, 0, m), c = k.vert(x1, y1, z, 0, 0, 1, w, h, t), d = k.vert(x0, y1, z, 0, 0, 1, 0, h, t);
  k.face(b, c, a); k.face(c, d, a);
}
// Box without back and bottom: cheap trim for facades.
export function B(k, x, y, z, w, h, d, m, top = m) {
  const a = w / 2, b = d / 2, t = y + h;
  k.poly([[x - a, y, z + b], [x + a, y, z + b], [x + a, t, z + b], [x - a, t, z + b]], m);
  k.poly([[x + a, y, z + b], [x + a, y, z - b], [x + a, t, z - b], [x + a, t, z + b]], m);
  k.poly([[x - a, y, z - b], [x - a, y, z + b], [x - a, t, z + b], [x - a, t, z - b]], m);
  k.poly([[x - a, t, z + b], [x + a, t, z + b], [x + a, t, z - b], [x - a, t, z - b]], top);
}
// Slab whose underside shows (balconies, canopies).
export function slab(k, x, y, z, w, h, d, m, under = m) {
  B(k, x, y, z, w, h, d, m); const a = w / 2, b = d / 2;
  k.poly([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], under);
}
export function disc(k, x, y, z, r, n, m, squash = 1) {
  const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * squash, z]); }
  k.poly(p, m);
}
export const shape = (k, pts, z, m) => k.poly(pts.map(([x, y]) => [x, y, z]), m);

// --- facades ------------------------------------------------------------
// Window walls in calm blocks: whole bands of floors stay dark, a few are busy.
// s: { type: 'office'|'cozy', base, win, cw, ch (cell size in metres), mood 0..1, sides }
export function skin(k, r, x, y, z, w, h, d, s) {
  const cozy = s.type === 'cozy', uw = cozy ? 2.7 : 1.55, uh = cozy ? 3.1 : 2.3, mood = s.mood ?? 0.5, base = s.base, win = s.win ?? k.pal.window;
  const rows = Math.max(1, Math.round(h / (s.ch || uh * 1.4))), mats = new Map();
  const mat = (v) => { const e = Math.round(v * 24) / 24; if (!mats.has(e)) mats.set(e, k.mat(cozy ? 'cozy' : 'office', base, win, e)); return mats.get(e); };
  const share = () => { const q = r(); return Math.min(0.9, (q < 0.42 ? r.range(0.02, 0.09) : q < 0.8 ? r.range(0.14, 0.34) : r.range(0.45, 0.85)) * (0.45 + mood * 1.1)); };
  const wall = (len, nx, nz, at) => {
    const cols = Math.max(1, Math.round(len / (s.cw || uw * 1.3)));
    for (let j = 0; j < rows;) {
      const n = Math.min(rows - j, r.int(1, Math.max(2, Math.ceil(rows / 5)))), cut = cols > 3 && nz && r.chance(0.5) ? r.int(1, cols - 1) : cols;
      for (const [a, b] of cut < cols ? [[0, cut], [cut, cols]] : [[0, cols]]) {
        const m = mat(share()), [ax, az] = at(a / cols), [bx, bz] = at(b / cols), y0 = y + (h * j) / rows, y1 = y + (h * (j + n)) / rows;
        const p = k.vert(ax, y0, az, nx, 0, nz, a * uw, j * uh, m), q = k.vert(bx, y0, bz, nx, 0, nz, b * uw, j * uh, m), u = k.vert(bx, y1, bz, nx, 0, nz, b * uw, (j + n) * uh, m), v = k.vert(ax, y1, az, nx, 0, nz, a * uw, (j + n) * uh, m);
        k.face(q, u, p); k.face(u, v, p);
      }
      j += n;
    }
  };
  wall(w, 0, 1, (t) => [x - w / 2 + t * w, z + d / 2]);
  if (s.sides !== false) { wall(d, 1, 0, (t) => [x + w / 2, z + d / 2 - t * d]); wall(d, -1, 0, (t) => [x - w / 2, z - d / 2 + t * d]); }
  const a = w / 2, b = d / 2, t = y + h; k.poly([[x - a, t, z + b], [x + a, t, z + b], [x + a, t, z - b], [x - a, t, z - b]], k.mat('metal', shade(base, 0.8)));
}

// One real window with frame, sill and sometimes a curtain, a lamp or someone looking out.
export function pane(k, r, x, y, z, w, h, frame, { on = r.chance(0.4), color = k.pal.window, sill = true, bars = true } = {}) {
  const c = on ? mixColor(color, r.pick([0xffd9a0, 0xff9a5a, 0xffe8c8, color]), 0.45) : tint(k, 0x1a2134, 0.3), e = on ? r.range(0, 0.22) : 0;
  Q(k, x - w / 2 - 0.13, y - 0.13, x + w / 2 + 0.13, y + h + 0.13, z + 0.03, frame);
  if (on) Q(k, x - w / 2, y, x + w / 2, y + h, z + 0.06, lit(k, shade(c, 0.62), e), lit(k, c, e)); else Q(k, x - w / 2, y, x + w / 2, y + h, z + 0.06, k.mat('metal', c));
  if (on) {
    const q = r();
    if (q < 0.3) { const cm = lit(k, shade(mixColor(c, r.pick([0xb0405a, 0x4a6a9a, 0xc88a4a]), 0.4), 0.5), 0); Q(k, x - w / 2, y, x - w * 0.2, y + h, z + 0.08, cm); Q(k, x + w * 0.24, y, x + w / 2, y + h, z + 0.08, cm); }
    else if (q < 0.42) { const dk = k.mat('matte', 0x10101c); Q(k, x - 0.18, y, x + 0.18, y + h * 0.42, z + 0.08, dk); disc(k, x, y + h * 0.52, z + 0.08, 0.15, 6, dk); }
    else if (q < 0.55) Q(k, x - w / 2, y + h * 0.55, x + w / 2, y + h, z + 0.08, lit(k, shade(c, 0.55), 0));
    else if (q < 0.65) { const g = k.mat('leaf', 0x1f3a2a, 0x2f5a3a); disc(k, x + w * 0.2, y + h * 0.2, z + 0.08, w * 0.22, 6, g); }
  }
  if (bars) { Q(k, x - 0.05, y, x + 0.05, y + h, z + 0.1, frame); Q(k, x - w / 2, y + h * 0.55, x + w / 2, y + h * 0.55 + 0.09, z + 0.1, frame); }
  if (sill) B(k, x, y - 0.3, z + 0.14, w + 0.5, 0.17, 0.3, frame);
}

// --- lettering ----------------------------------------------------------
const COLS = {
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149493A', H: '7F0808087F', I: '417F41', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543',
  0: '3E5149453E', 1: '427F40', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E',
  ' ': '000000', '&': '3649552250', '-': '080808', '+': '08083E0808', '!': '5F', "'": '0503', '.': '40', '/': '2010080402', ':': '24', '*': '0E1F3E1F0E', '>': '08082A1C08', '<': '081C2A0808',
};
const ROWS = {
  ラ: '01110 00000 11111 00001 00001 00010 01100', ー: '00000 00000 00000 11111 00000 00000 00000', メ: '00001 00001 01010 00100 01010 10000 00000', ン: '00000 11000 00001 00001 00010 00100 11000', バ: '00101 00000 01010 01001 10001 10001 10001', ス: '00000 11111 00001 00010 00100 01010 10001', カ: '00100 11111 00101 00101 00101 01001 10010', オ: '00010 11111 00010 00110 01010 10010 00010', ケ: '01000 01111 10010 00010 00010 00010 00100', ホ: '00100 11111 00100 00100 10101 10101 00100', テ: '01110 00000 11111 00100 00100 00100 01000', ル: '01010 01010 01010 01010 01010 01011 10010', タ: '01111 01001 10101 00011 00010 00100 01000', コ: '00000 11111 00001 00001 00001 00001 11111', ヒ: '10000 10000 11111 10000 10000 10000 01111', ニ: '00000 01110 00000 00000 00000 00000 11111', ト: '01000 01000 01000 01100 01010 01000 01000', ネ: '00100 11111 00010 00100 01110 10101 00100', 大: '00100 00100 11111 00100 01010 01010 10001', 中: '00100 11111 10101 10101 11111 00100 00100', 山: '00100 00100 10101 10101 10101 10101 11111', 本: '00100 11111 00100 01110 10101 01110 00100', 日: '11111 10001 10001 11111 10001 10001 11111', 月: '01111 01001 01111 01001 01111 01001 10001', 王: '11111 00100 00100 11111 00100 00100 11111', 円: '11111 10101 10101 11111 10001 10001 10011',
};
const CACHE = new Map();
// Letter as [width, rects] in pixel units, y up.
function glyph(ch) {
  if (CACHE.has(ch)) return CACHE.get(ch);
  let on = [], w = 5;
  if (ROWS[ch]) on = ROWS[ch].split(' ').map((q) => [...q].map((c) => c === '1'));
  else { const hex = COLS[ch] || COLS[' ']; w = hex.length / 2; for (let j = 0; j < 7; j++) on.push(Array.from({ length: w }, (_, i) => !!((parseInt(hex.substr(i * 2, 2), 16) >> j) & 1))); }
  const rects = [];
  for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) if (on[j][i] && !(i && on[j][i - 1])) { let n = 1; while (i + n < w && on[j][i + n]) n++; const lone = n === 1 && ((j && on[j - 1][i]) || (j < 6 && on[j + 1][i])); if (!lone) rects.push([i, 6 - j, n, 1]); }
  for (let i = 0; i < w; i++) for (let j = 0; j < 7; j++) if (on[j][i] && !(j && on[j - 1][i])) { let n = 1; while (j + n < 7 && on[j + n][i]) n++; if (n > 1) rects.push([i, 7 - j - n, 1, n]); }
  const g = [w, rects]; CACHE.set(ch, g); return g;
}
export const textWidth = (str, px) => [...str].reduce((s, c) => s + glyph(c)[0] + 1, -1) * px;
// Letters centred on x with their base at y; m may be a list of materials cycled per letter.
export function text(k, str, x, y, z, px, m, { vertical = false, align = 0 } = {}) {
  const was = str; str = say(k.region, str); if (str.length > was.length) px *= was.length / str.length;
  const list = [...str], ms = Array.isArray(m) ? m : [m];
  let cx = vertical ? x : x - textWidth(str, px) * (0.5 + align / 2), cy = vertical ? y + (list.length - 1) * px * 8.4 : y;
  list.forEach((c, i) => {
    const [w, rects] = glyph(c), ox = vertical ? x - (w * px) / 2 : cx, q = ms[i % ms.length];
    for (const [a, b, n, h] of rects) Q(k, ox + a * px, cy + b * px, ox + (a + n) * px, cy + (b + h) * px, z, q);
    if (vertical) cy -= px * 8.4; else cx += (w + 1) * px;
  });
}
export function frame(k, x0, y0, x1, y1, z, t, m) { Q(k, x0, y0, x1, y0 + t, z, m); Q(k, x0, y1 - t, x1, y1, z, m); Q(k, x0, y0, x0 + t, y1, z, m); Q(k, x1 - t, y0, x1, y1, z, m); }
// Boxed sign with lettering. lightbox: bright panel with dark letters, otherwise neon letters on black.
export function board(k, str, x, y, z, px, c, { vertical = false, lightbox = false, edge = c, mode = 'steady', pad = 1.7, glow = 0.5, depth = 0.35 } = {}) {
  const was = str; str = say(k.region, str); if (str.length > was.length) px *= Math.max(0.6, was.length / str.length);
  const n = [...str].length, w = (vertical ? 5 * px : textWidth(str, px)) + pad * 2 * px, h = (vertical ? (n * 8.4 - 1.4) * px : 7 * px) + pad * 2 * px;
  slab(k, x, y, z, w, h, depth, k.mat('metal', 0x161824)); const f = z + depth / 2;
  if (lightbox) { Q(k, x - w / 2 + 0.06, y + 0.06, x + w / 2 - 0.06, y + h - 0.06, f + 0.02, lit(k, shade(c, 0.8), 0.02), lit(k, c, 0.12)); text(k, str, x, y + pad * px, f + 0.05, px, k.mat('matte', edge === c ? 0x14121c : edge), { vertical }); }
  else { text(k, str, x, y + pad * px, f + 0.05, px, neonMat(k, c, mode), { vertical }); if (edge !== null) frame(k, x - w / 2 + 0.05, y + 0.05, x + w / 2 - 0.05, y + h - 0.05, f + 0.03, Math.max(0.07, px * 0.45), neonMat(k, edge)); }
  if (glow) k.glow(x, y + h / 2, f + 0.4, c, Math.max(w, h) * 0.75, 'steady', glow * 0.6);
  return [w, h];
}

// --- neon drawings: polylines in a -1..1 box, first number picks the colour ---
const arc = (cx, cy, rx, ry, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const P2 = 6.28318;
const star = (n, R, q, t0 = 1.5708) => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = t0 + (i / (n * 2)) * P2, d = i % 2 ? q : R; return [Math.cos(a) * d, Math.sin(a) * d]; });
export const SHAPES = {
  cocktail: [[0, [[-0.8, 0.7], [0.8, 0.7], [0, -0.15], [-0.8, 0.7]]], [0, [[0, -0.15], [0, -0.9]]], [0, [[-0.45, -0.95], [0.45, -0.95]]], [1, [[-0.45, 0.4], [0.45, 0.4]]], [2, arc(0.35, 0.72, 0.2, 0.2, 0, P2, 8)], [1, [[-0.1, 0.3], [0.75, 1.1]]]],
  bowl: [[0, [[-0.95, 0], [0.95, 0]]], [0, arc(0, 0, 0.85, 0.8, Math.PI, P2, 8)], [1, [[-0.4, 0.2], [-0.55, 0.45], [-0.3, 0.7], [-0.45, 1]]], [1, [[0, 0.2], [-0.15, 0.45], [0.1, 0.7], [-0.05, 1]]], [2, [[0.25, 0.05], [0.95, 0.85]]], [2, [[0.45, 0.05], [1.1, 0.7]]]],
  heart: [[0, [[0, -0.9], [-0.85, 0.05], [-0.95, 0.5], [-0.6, 0.85], [-0.2, 0.75], [0, 0.4], [0.2, 0.75], [0.6, 0.85], [0.95, 0.5], [0.85, 0.05], [0, -0.9]]]],
  star: [[0, star(5, 1, 0.42)]], burst: [[0, star(8, 1, 0.45)], [1, star(8, 0.55, 0.3)]],
  palm: [[1, [[0.1, -1], [0.02, -0.4], [0.12, 0.25]]], ...[[-0.95, 0], [-0.8, 0.6], [-0.2, 0.95], [0.55, 0.9], [1, 0.45], [0.95, -0.1]].map(([x, y]) => [0, [[0.12, 0.25], [(0.12 + x) / 2, (0.25 + y) / 2 + 0.24], [x, y]]])],
  moon: [[0, [...arc(0, 0, 0.95, 0.95, 0.9, 5.4, 12), ...arc(0.32, 0, 0.72, 0.76, 5.1, 1.18, 9)]], [1, star(4, 0.28, 0.1).map(([x, y]) => [x + 0.5, y + 0.25])]],
  cup: [[0, [[-0.7, 0.25], [-0.55, -0.7], [0.4, -0.7], [0.55, 0.25], [-0.7, 0.25]]], [0, arc(0.6, -0.15, 0.32, 0.28, -1.6, 1.7, 6)], [1, [[-0.35, 0.45], [-0.5, 0.65], [-0.25, 0.85], [-0.4, 1.05]]], [1, [[0.1, 0.45], [-0.05, 0.65], [0.2, 0.85], [0.05, 1.05]]], [0, [[-0.85, -0.85], [0.65, -0.85]]]],
  note: [[0, [[-0.35, -0.6], [-0.35, 0.7], [0.65, 0.95], [0.65, -0.35]]], [0, arc(-0.58, -0.62, 0.25, 0.2, 0, P2, 7)], [0, arc(0.42, -0.38, 0.25, 0.2, 0, P2, 7)]],
  bolt: [[0, [[0.25, 1], [-0.55, -0.05], [0, -0.05], [-0.25, -1], [0.6, 0.2], [0.05, 0.2], [0.25, 1]]]],
  fish: [[0, [...arc(-0.1, 0, 0.7, 0.42, 0.35, 5.93, 12), [0.95, -0.45], [0.8, 0], [0.95, 0.45], [0.56, 0.14]]], [1, arc(-0.45, 0.1, 0.07, 0.07, 0, P2, 5)]],
  cat: [[0, [[-0.7, 0.2], [-0.75, 0.95], [-0.35, 0.6], [0.35, 0.6], [0.75, 0.95], [0.7, 0.2], [0.55, -0.45], [0, -0.75], [-0.55, -0.45], [-0.7, 0.2]]], [1, [[-0.4, 0.12], [-0.2, 0.12]]], [1, [[0.2, 0.12], [0.4, 0.12]]], [0, [[0, -0.15], [0, -0.3]]], [1, [[-0.95, -0.2], [-0.4, -0.25]]], [1, [[0.95, -0.2], [0.4, -0.25]]]],
  crown: [[0, [[-0.85, -0.6], [-0.95, 0.5], [-0.4, 0], [0, 0.8], [0.4, 0], [0.95, 0.5], [0.85, -0.6], [-0.85, -0.6]]], [1, [[-0.8, -0.8], [0.8, -0.8]]]],
  cactus: [[0, [[-0.18, -0.95], [-0.18, 0.75], [0, 0.95], [0.18, 0.75], [0.18, -0.95]]], [0, [[-0.18, -0.2], [-0.65, -0.1], [-0.65, 0.45]]], [0, [[0.18, 0], [0.65, 0.1], [0.65, 0.65]]], [1, [[-0.8, -0.95], [0.8, -0.95]]]],
  flamingo: [[0, [[0.45, 0.65], [0.25, 0.9], [0, 0.7], [0.15, 0.3], [-0.1, 0], [-0.55, 0.15], [-0.85, -0.05], [-0.4, -0.3], [0.1, -0.2], [0.25, 0.1]]], [1, [[0.45, 0.65], [0.6, 0.45]]], [0, [[-0.15, -0.25], [-0.1, -0.95], [0.1, -0.95]]], [0, [[-0.3, -0.28], [-0.45, -0.6], [-0.12, -0.62]]]],
  lips: [[0, [[-1, 0.1], [-0.35, 0.5], [0, 0.32], [0.35, 0.5], [1, 0.1], [0.4, -0.45], [0, -0.55], [-0.4, -0.45], [-1, 0.1]]], [1, [[-0.8, 0.08], [0, -0.05], [0.8, 0.08]]]],
  pin: [[0, [[-0.35, -0.95], [-0.5, -0.3], [-0.2, 0.3], [-0.28, 0.7], [0, 0.95], [0.28, 0.7], [0.2, 0.3], [0.5, -0.3], [0.35, -0.95], [-0.35, -0.95]]], [1, [[-0.22, 0.32], [0.22, 0.32]]], [1, [[-0.22, 0.45], [0.22, 0.45]]]],
  bear: [[0, arc(0, -0.05, 0.75, 0.7, 0, P2, 14)], [0, arc(-0.6, 0.62, 0.25, 0.25, 0, P2, 7)], [0, arc(0.6, 0.62, 0.25, 0.25, 0, P2, 7)], [1, arc(0, -0.25, 0.28, 0.2, 0, P2, 8)], [1, [[-0.32, 0.15], [-0.26, 0.2]]], [1, [[0.26, 0.2], [0.32, 0.15]]]],
};
export function neon(k, name, x, y, z, s, colors, { thick = 0.09, mode = 'steady', glow = 0.5 } = {}) {
  for (const [i, pts] of SHAPES[name]) k.tube(pts.map(([a, b]) => [x + a * s, y + b * s, z]), thick, neonMat(k, colors[i % colors.length], mode), 3);
  if (glow) k.glow(x, y, z + 0.4, colors[0], s * 1.5, 'steady', glow * 0.6);
}
// Arrow of running bulbs along points.
export function bulbs(k, pts, z, gap, c, mode = 'chase', size = 0.09) {
  const m = lit(k, c, 0.5); let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c1, d] = pts[i + 1], len = Math.hypot(c1 - a, d - b), q = Math.max(1, Math.round(len / gap)); for (let j = 0; j < q; j++) { const t = j / q, x = a + (c1 - a) * t, y = b + (d - b) * t; Q(k, x - size, y - size, x + size, y + size, z, m); if (mode && n++ % 3 === 0) k.glow(x, y, z + 0.1, c, 0.45, mode, 0.55); } }
}

// --- people and small things ---------------------------------------------
export function person(k, r, x, y, z, h = 1.72, { coat = r.pick([0x3a4058, 0x5a3440, 0x2f4a50, 0x6a5a48, 0x40304a, 0x8a4038]), sit = false, umbrella = false, flat = false } = {}) {
  const c = k.mat('matte', coat), leg = k.mat('matte', 0x1c1e2c), skin = k.mat('matte', r.pick([0xc89878, 0x8a6048, 0xd8b090, 0x6a4a3a])), hair = k.mat('matte', r.pick([0x1a1418, 0x3a2820, 0x8a6a40, 0x202030])), q = h / 1.72;
  if (flat) { Q(k, x - 0.24 * q, y, x + 0.24 * q, y + 1.38 * q, z, c); disc(k, x, y + 1.56 * q, z, 0.16 * q, 6, hair); return; }
  const b = sit ? 0.55 * q : 0.78 * q;
  if (sit) { B(k, x, y + 0.42 * q, z + 0.18, 0.36 * q, 0.18, 0.5, leg); B(k, x, y, z + 0.36, 0.3 * q, 0.42 * q, 0.14, leg); } else { B(k, x - 0.1 * q, y, z + 0.05, 0.14 * q, b, 0.16, leg); B(k, x + 0.11 * q, y, z - 0.08, 0.14 * q, b, 0.16, leg); }
  k.frustum(x, y + b - 0.12, z, 0.42 * q, 0.26, 0.46 * q, 0.26, 0.72 * q, c); k.cyl(x, y + b + 0.62 * q, z, 0.13 * q, 0.12 * q, 0.2 * q, 6, skin); k.cyl(x, y + b + 0.76 * q, z - 0.03, 0.15 * q, 0.1 * q, 0.13 * q, 6, hair);
  if (umbrella) { k.strut([x + 0.2, y + 1, z + 0.1], [x + 0.2, y + 2.2 * q, z + 0.1], 0.03, leg, 3); k.cone(x + 0.2, y + 2 * q, z + 0.1, 0.72, 0.34, 8, k.mat('cloth', umbrella, shade(umbrella, 0.8), 0.18)); }
}
// Side view car facing +x (dir 1) or -x.
export function car(k, r, x, y, z, dir = 1, { color = r.pick([0x8a2f38, 0x2f4a78, 0xb8b0a0, 0x3a4048, 0x2f6a60, 0xc09040, 0x51406a]), on = false, taxi = false, van = false } = {}) {
  // Yellow cabs belong to America.
  if (k.region && k.region !== 'america') { taxi = false; if (color === 0xc09040) color = 0x8a8f98; }
  const c = k.mat('metal', tint(k, taxi ? 0xe0a832 : color, 0.1)), dk = k.mat('metal', 0x12141e), gl = k.mat('metal', 0x33415c), l = van ? 4.9 : 4.4, X = (v) => x + v * dir, o = (pts) => (dir > 0 ? pts : pts.slice().reverse()).map(([a, b]) => [X(a), y + b]);
  k.extrude(o([[-l / 2, 0.34], [l / 2, 0.34], [l / 2, 0.78], [l / 2 - 0.35, 0.92], [-l / 2 + 0.1, 0.98], [-l / 2, 0.8]]), z - 0.86, z + 0.86, c);
  const cab = van ? [[-2.3, 0.95], [1.9, 0.92], [1.35, 1.9], [-2.2, 1.95]] : [[-1.75, 0.96], [1.25, 0.92], [0.55, 1.46], [-1.05, 1.48]], win = van ? [[0.35, 1.05], [1.62, 1.05], [1.24, 1.72], [0.35, 1.74]] : [[-1.42, 1], [0.95, 0.98], [0.48, 1.38], [-0.95, 1.4]];
  k.extrude(o(cab), z - 0.74, z + 0.74, c); shape(k, o(win), z + 0.76, gl); if (!van) Q(k, X(-0.18) - 0.05, y + 0.95, X(-0.18) + 0.05, y + 1.42, z + 0.78, c);
  for (const w of [-l / 2 + 0.85, l / 2 - 0.85]) { disc(k, X(w), y + 0.34, z + 0.88, 0.35, 9, dk); disc(k, X(w), y + 0.34, z + 0.9, 0.17, 6, k.mat('metal', 0x8a90a0)); }
  Q(k, X(-l / 2) - 0.02, y + 0.62, X(-l / 2) + 0.24 * dir, y + 0.8, z + 0.88, lit(k, 0xff2f2f, on ? 0.6 : 0)); Q(k, X(l / 2) - 0.24 * dir, y + 0.6, X(l / 2) + 0.02, y + 0.78, z + 0.88, lit(k, on ? 0xfff2cc : 0x9a9a90, on ? 0.8 : 0));
  if (taxi) { B(k, x, y + 1.48, z, 0.7, 0.24, 0.3, lit(k, 0xffe9a0, 0.3)); }
  if (on) { k.glow(X(l / 2), y + 0.7, z + 0.8, 0xfff0c8, 1.3); k.glow(X(-l / 2), y + 0.7, z + 0.9, 0xff3a3a, 0.7); }
}
// What drives past in this part of the world. Falls back to an ordinary car.
export function ride(k, r, x, y, z, dir = 1, opt = {}) {
  const own = { britain: [doubledecker, 0.14], india: [rickshaw, 0.5], africa: [minibus, 0.45], latin: [minibus, 0.2], caribbean: [oldtimer, 0.6], arabia: [minibus, 0.14], eastasia: [scooter, 0.2], mediterranean: [scooter, 0.32], france: [scooter, 0.14] }[k.region];
  if (own && r.chance(own[1]) && !(own[0] === doubledecker && !opt.on)) return own[0](k, r, x, y, z, dir, opt.on);
  car(k, r, x, y, z, dir, opt);
}
const lampsOf = (k, x, y, z, l, dir, on) => { Q(k, x + dir * l - 0.14, y, x + dir * l + 0.14, y + 0.2, z, lit(k, on ? 0xfff2cc : 0x9a9a90, on ? 0.8 : 0)); Q(k, x - dir * l - 0.12, y, x - dir * l + 0.12, y + 0.2, z, lit(k, 0xff2f2f, on ? 0.6 : 0)); if (on) { k.glow(x + dir * l, y + 0.1, z, 0xfff0c8, 1.2); k.glow(x - dir * l, y + 0.1, z, 0xff3a3a, 0.7); } };
const side = (dir, x, y, pts) => (dir > 0 ? pts : pts.slice().reverse()).map(([a, b]) => [x + a * dir, y + b]);
const tyres = (k, x, y, z, at, q) => { for (const w of at) { disc(k, x + w, y + q, z, q, 9, k.mat('metal', 0x12141e)); disc(k, x + w, y + q, z + 0.02, q * 0.45, 6, k.mat('metal', 0x8a90a0)); } };
function rickshaw(k, r, x, y, z, dir, on) {
  const top = k.mat('matte', tint(k, r.pick([0xe0b030, 0xe0b030, 0x1f2428]), 0.08)), low = k.mat('metal', tint(k, r.pick([0x2a7a48, 0x1f2428, 0x2a7a48]), 0.08)), dk = k.mat('matte', 0x14141a);
  k.extrude(side(dir, x, y, [[-1.25, 0.3], [0.9, 0.3], [1.35, 0.55], [1.15, 1], [0.75, 1.05], [-1.25, 1.05]]), z - 0.62, z + 0.62, low); k.extrude(side(dir, x, y, [[-1.3, 1.6], [0.8, 1.6], [0.6, 1.92], [-1.1, 1.92]]), z - 0.66, z + 0.66, top); k.extrude(side(dir, x, y, [[-1.28, 1], [-0.95, 1], [-1.02, 1.65], [-1.28, 1.65]]), z - 0.6, z + 0.6, top); k.strut([x + dir * 0.98, y + 1, z + 0.55], [x + dir * 0.72, y + 1.65, z + 0.55], 0.05, dk, 3); Q(k, x - 0.62, y + 1, x + 0.62, y + 1.6, z - 0.5, lit(k, 0x5a4a30, 0));
  for (const q of [-0.45, 0.35]) if (r.chance(0.8)) { Q(k, x + q * dir - 0.2, y + 0.9, x + q * dir + 0.2, y + 1.32, z + 0.3, k.mat('matte', r.pick([0xc8a890, 0xa04a5a, 0x4a6a8a, 0xd0a040]))); disc(k, x + q * dir, y + 1.43, z + 0.3, 0.13, 6, dk); } tyres(k, x, y, z + 0.64, [-0.85 * dir, 1 * dir], 0.24); lampsOf(k, x, y + 0.62, z + 0.66, 1.2, dir, on);
}
function minibus(k, r, x, y, z, dir, on) {
  const [a, b] = r.pick(k.region === 'africa' ? [[0xe0b030, 0x1c1c20], [0xd8d4c8, 0x2a6ab0], [0xc03a30, 0xf0d060], [0x2a8a6a, 0xf0e0b0], [0x7a3a90, 0x60e0c0]] : [[0xd8d4c8, 0x2a6ab0], [0xd8d4c8, 0x2a8a5a], [0xc8d0d0, 0xb03a34]]), m = k.mat('metal', tint(k, a, 0.08)), t = k.mat('metal', tint(k, b, 0.06)), gl = lit(k, 0xffd890, on ? 0.12 : 0), dk = k.mat('metal', 0x1a1e28);
  k.extrude(side(dir, x, y, [[-2.5, 0.35], [2.3, 0.35], [2.5, 0.95], [2.2, 1.2], [1.75, 2.15], [-2.4, 2.15]]), z - 0.92, z + 0.92, m); Q(k, x - 2.4, y + 0.72, x + 2.3, y + 0.98, z + 0.94, t); for (let i = 0; i < 4; i++) { const q = x + dir * (-1.85 + i * 0.98); Q(k, q - 0.42, y + 1.2, q + 0.42, y + 1.9, z + 0.94, on || r.chance(0.3) ? gl : dk); if (r.chance(0.6)) disc(k, q, y + 1.45, z + 0.96, 0.17, 6, dk); } if (k.region === 'africa' && r.chance(0.6)) for (let i = 0; i < 3; i++) B(k, x - 1.3 + i * 0.9, y + 2.15, z, 0.8, r.range(0.3, 0.6), 1.1, k.mat('cloth', r.pick([0x8a6a40, 0x3a6a9a, 0xb04a3a]), 0xd8d0c0, 0.04));
  tyres(k, x, y, z + 0.95, [-1.6 * dir, 1.6 * dir], 0.36); lampsOf(k, x, y + 0.62, z + 0.97, 2.4, dir, on);
}
function doubledecker(k, r, x, y, z, dir, on) {
  const red = k.mat('metal', tint(k, 0xb8242c, 0.06)), dk = k.mat('metal', 0x1a1e28), gl = lit(k, 0xffe0a0, 0.16); k.extrude(side(dir, x, y, [[-4.6, 0.4], [4.4, 0.4], [4.65, 1], [4.6, 4], [4.3, 4.3], [-4.5, 4.3], [-4.7, 4]]), z - 1.2, z + 1.2, red); Q(k, x - 4.5, y + 2.3, x + 4.5, y + 2.42, z + 1.22, k.mat('matte', 0xd8d0c0));
  for (const h of [1.25, 2.65]) for (let i = 0; i < 7; i++) { const q = x - 3.8 + i * 1.26; Q(k, q - 0.52, y + h, q + 0.52, y + h + 0.9, z + 1.23, gl); if (r.chance(0.4)) { Q(k, q - 0.2, y + h, q + 0.2, y + h + 0.42, z + 1.25, dk); disc(k, q, y + h + 0.54, z + 1.25, 0.15, 6, dk); } } tyres(k, x, y, z + 1.24, [-2.9 * dir, 2.9 * dir], 0.5); lampsOf(k, x, y + 0.7, z + 1.26, 4.5, dir, on);
}
function oldtimer(k, r, x, y, z, dir, on) {
  const c = tint(k, r.pick([0xe07a8a, 0x5ab0b0, 0xc83a34, 0xe0d8c0, 0x5a8ac8, 0x8ac088, 0xe0a850]), 0.06), m = k.mat('metal', c), ch = k.mat('metal', 0xc0c6d0), top = k.mat('matte', tint(k, 0xe8e0d0, 0.1)), open = r.chance(0.35);
  k.extrude(side(dir, x, y, [[-2.75, 0.4], [2.6, 0.4], [2.75, 0.75], [2.5, 1], [0.9, 1.05], [-1.5, 1.05], [-2.75, 1.28]]), z - 0.95, z + 0.95, m); Q(k, x - 2.5, y + 0.62, x + 2.5, y + 0.72, z + 0.97, ch); if (!open) { k.extrude(side(dir, x, y, [[-1.5, 1.04], [0.95, 1.04], [0.5, 1.6], [-1.1, 1.62]]), z - 0.8, z + 0.8, top); shape(k, side(dir, x, y, [[-1.2, 1.1], [0.72, 1.1], [0.42, 1.5], [-0.98, 1.52]]), z + 0.82, k.mat('metal', 0x33415c)); } else for (const q of [-0.7, 0.2]) { Q(k, x + q * dir - 0.2, y + 1, x + q * dir + 0.2, y + 1.35, z, k.mat('matte', r.pick([0xe8e0d0, 0xb04a3a]))); disc(k, x + q * dir, y + 1.5, z, 0.15, 6, k.mat('matte', 0x3a2820)); }
  tyres(k, x, y, z + 0.97, [-1.75 * dir, 1.75 * dir], 0.36); lampsOf(k, x, y + 0.75, z + 0.99, 2.6, dir, on);
}
function scooter(k, r, x, y, z, dir, on) { bike(k, x, z, r.pick([0xb03a3a, 0x7ab0a0, 0xe0d8c0, 0x4a6a9a]), true); k.push(); k.translate(0, y, 0); person(k, r, x - 0.1, 0.35, z, 1.6, { sit: true }); k.pop(); lampsOf(k, x, y + 0.7, z + 0.2, 0.7, dir, on); }
export function wire(k, a, b, sag, m, n = 6) { // hairline cable as a flat strip
  const from = k.n; let p = null; for (let i = 0; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (p) k.poly([p, q, [q[0], q[1] + 0.07, q[2]], [p[0], p[1] + 0.07, p[2]]], m); p = q; }
  k.tied(a, b, from);
}
export function lampPost(k, x, z, h, c, { arm = 0, power = 0, style = 0 } = {}) {
  const m = k.mat('metal', 0x2a2f3e); k.cyl(x, 0, z, 0.16, 0.12, 0.6, 6, m); k.cyl(x, 0.6, z, 0.07, 0.05, h - 0.6, 5, m);
  if (arm) { k.tube([[x, h - 0.1, z], [x + arm * 0.3, h + 0.35, z], [x + arm, h + 0.3, z]], 0.05, m, 4); slab(k, x + arm, h + 0.16, z, 0.75, 0.14, 0.3, m, lit(k, c, 0.9)); k.glow(x + arm, h + 0.1, z, c, 1.7); if (power) k.light(x + arm, h - 0.1, z, c, power, 13); return; }
  if (style) { k.sphere(x, h + 0.25, z, 0.3, lit(k, c, 0.5), { n: 7, rows: 4 }); } else { k.cyl(x, h, z, 0.16, 0.26, 0.5, 6, lit(k, c, 0.6)); k.cone(x, h + 0.5, z, 0.36, 0.3, 6, m); }
  k.glow(x, h + 0.25, z, c, 1.6); if (power) k.light(x, h + 0.2, z, c, power, 13);
}
export function awning(k, x, y, z, w, out, drop, a, b = 0xe8e0d0, e = 0.12) {
  const m = k.mat('cloth', a, b, e, 0, 1.25), h = w / 2;
  k.poly([[x - h, y - drop, z + out], [x + h, y - drop, z + out], [x + h, y, z], [x - h, y, z]], m); k.poly([[x - h, y - drop - 0.32, z + out], [x + h, y - drop - 0.32, z + out], [x + h, y - drop, z + out], [x - h, y - drop, z + out]], m);
  for (const s of [-1, 1]) k.poly([[x + s * h, y - drop, z + out], [x + s * h, y - drop, z], [x + s * h, y, z]], m);
}
export function door(k, x, z, m, { w = 1.05, h = 2.2, glass = 0, step = 0 } = {}) {
  const fr = k.mat('wood', 0x241c22); Q(k, x - w / 2 - 0.15, step, x + w / 2 + 0.15, step + h + 0.18, z + 0.04, fr); Q(k, x - w / 2, step, x + w / 2, step + h, z + 0.07, m);
  if (glass) Q(k, x - w * 0.32, step + h * 0.4, x + w * 0.32, step + h * 0.9, z + 0.1, lit(k, shade(glass, 0.7), 0), lit(k, glass, 0.1)); Q(k, x + w * 0.3, step + 0.95, x + w * 0.42, step + 1.1, z + 0.11, k.mat('gold', 0xd0a050));
}
// Shop interior behind glass: a painted room with depth, then your props, then the frame.
export function room(k, x, y, z, w, h, depth, warm, floor = shade(warm, 0.22)) {
  const x0 = x - w / 2, x1 = x + w / 2, f = z - depth, lo = lit(k, shade(warm, 0.42), 0), hi = lit(k, shade(warm, 0.95), 0.03), fl = lit(k, floor, 0), ce = lit(k, shade(warm, 0.6), 0);
  Q(k, x0, y, x1, y + h, f, lo, hi);
  k.poly([[x0, y, z], [x1, y, z], [x1, y, f], [x0, y, f]], fl); k.poly([[x0, y + h, f], [x1, y + h, f], [x1, y + h, z], [x0, y + h, z]], ce);
  k.poly([[x0, y, z], [x0, y, f], [x0, y + h, f], [x0, y + h, z]], lit(k, shade(warm, 0.55), 0)); k.poly([[x1, y, f], [x1, y, z], [x1, y + h, z], [x1, y + h, f]], lit(k, shade(warm, 0.55), 0));
}
// Wall around openings [[x0,x1,y0,y1],...] sorted by x, so rooms can sit behind it.
export function wallWith(k, x0, x1, y0, y1, z, holes, m) {
  let c = x0; for (const [a, b, lo, hi] of holes) { if (a > c) Q(k, c, y0, a, y1, z, m); if (lo > y0) Q(k, a, y0, b, lo, z, m); if (hi < y1) Q(k, a, hi, b, y1, z, m); c = b; }
  if (c < x1) Q(k, c, y0, x1, y1, z, m);
}
export function goods(k, r, x0, x1, y, z, h, list, fill = 0.85) { // a shelf of small bright things
  for (let x = x0; x < x1 - 0.1;) { const w = r.range(0.16, 0.42), t = h * r.range(0.4, 0.95); if (r.chance(fill)) Q(k, x, y, Math.min(x1, x + w - 0.05), y + t, z, lit(k, shade(r.pick(list), r.range(0.6, 0.95)), 0)); x += w; }
  Q(k, x0, y - 0.09, x1, y, z + 0.02, k.mat('wood', 0x3a2a26));
}
export function lantern(k, X, Y, Z, s, c, mode = 'candle') {
  const x = 0, y = -s * 0.5, z = 0; k.push(); k.translate(X, Y + s * 0.5, Z); // swings from its hook
  k.actor([{ swing: [0, 0, 1], amp: 0.05, speed: 1.1, phase: k.r() * 6 }], () => { k.strut([x, y, z], [x, y + s * 0.5, z], 0.025, k.mat('metal', 0x222230), 3); k.lathe(x, y - s * 1.5, z, [[s * 0.28, 0], [s * 0.52, s * 0.35], [s * 0.56, s * 0.75], [s * 0.5, s * 1.15], [s * 0.28, s * 1.5]], 7, lit(k, c, 0.12)); B(k, x, y - s * 0.04, z, s * 0.6, s * 0.1, s * 0.6, k.mat('wood', 0x1a1418)); });
  k.glow(x, y - s * 0.7, z + s * 0.6, c, s * 1.7, mode, 0.5); k.pop();
}

// --- roofs -----------------------------------------------------------------
export function tank(k, x, y, z, s = 1) {
  const w = k.mat('wood', tint(k, 0x7a5a46)), i = k.mat('metal', 0x2f3444);
  for (const a of [-1, 1]) { for (const b of [-1, 1]) k.strut([x + a * s * 1.1, y, z + b * s * 1.1], [x + a * s * 0.95, y + 2.4 * s, z + b * s * 0.95], 0.09 * s, i, 4); k.strut([x - a * s * 1.1, y, z + s * 1.1], [x + a * s, y + 2.4 * s, z + s], 0.05 * s, i, 3); }
  slab(k, x, y + 2.4 * s, z, 2.7 * s, 0.18 * s, 2.7 * s, i); k.cyl(x, y + 2.55 * s, z, 1.35 * s, 1.25 * s, 2.5 * s, 10, w); for (const h of [2.9, 3.7, 4.5]) k.cyl(x, y + h * s, z, 1.37 * s, 1.35 * s, 0.09 * s, 10, i, null); k.cone(x, y + 5.05 * s, z, 1.55 * s, 1.1 * s, 10, i);
}
export function dish(k, x, y, z, s, m) { k.strut([x, y, z], [x, y + s * 0.9, z], 0.05, m, 3); k.at(x, y + s * 1.1, z, 0.5, 1, () => { k.rotateX(-0.5); disc(k, 0, 0, 0, s * 0.62, 9, m); k.strut([0, 0, 0], [0, 0, s * 0.6], 0.03, m, 3); }); }
export function aerial(k, x, y, z, h, m) { k.strut([x, y, z], [x, y + h, z], 0.05, m, 3); for (let i = 0; i < 4; i++) { const w = 0.9 - i * 0.14, t = y + h * (0.72 + i * 0.085); Q(k, x - w, t, x + w, t + 0.07, z, m); } }
// Random clutter on a flat roof. rich 0..1.
export function roofKit(k, r, x, y, z, w, d, { rich = 0.6, tanks = 0.35, body = 0x4a4f61, party = 0.12, parapet = 0.7 } = {}) {
  if (k.region && k.region !== 'america') tanks = 0; // wooden water tanks mean New York
  const m = k.mat('metal', tint(k, 0x59607a)), dk = k.mat('matte', tint(k, body)), f = z + d / 2, spots = [];
  if (parapet) { B(k, x, y, f - 0.15, w, parapet, 0.3, dk); for (const s of [-1, 1]) B(k, x + s * (w / 2 - 0.15), y, z, 0.3, parapet, d, dk); }
  const put = (s) => { for (let i = 0; i < 7; i++) { const p = x + r.range(-w / 2 + s + 0.5, w / 2 - s - 0.5); if (spots.every(([a, b]) => Math.abs(a - p) > b + s)) { spots.push([p, s]); return p; } } return null; };
  let p;
  if (r.chance(tanks) && (p = put(1.7)) !== null) tank(k, p, y, z - d * 0.12, r.range(0.8, 1.15));
  if (r.chance(0.65) && (p = put(1.6)) !== null) { B(k, p, y, z - d * 0.15, 2.8, 2.5, 3, dk); door(k, p + 0.4, z - d * 0.15 + 1.5, k.mat('metal', 0x6a3a38), { h: 1.95, w: 0.85 }); const c = r.chance(0.7) ? k.pal.window : k.pal.accent2; B(k, p + 0.4, y + 2.15, z - d * 0.15 + 1.6, 0.4, 0.14, 0.2, lit(k, c, 0.6)); k.glow(p + 0.4, y + 2.1, z - d * 0.15 + 1.8, c, 1.1, 'steady', 0.6); }
  for (let i = 0; i < 1 + rich * 3; i++) if ((p = put(0.8)) !== null) { B(k, p, y + 0.25, f - r.range(1.2, 2.4), 1.3, 0.95, 1, m); if (r.chance(0.6)) disc(k, p, y + 0.75, f - 1.15, 0.34, 8, k.mat('metal', 0x20242f)); }
  if (r.chance(0.6) && (p = put(0.7)) !== null) aerial(k, p, y, z, r.range(2.4, 4.4), m);
  if (r.chance(0.5) && (p = put(0.6)) !== null) dish(k, p, y + 0.3, f - 0.5, r.range(0.8, 1.2), k.mat('metal', 0x9aa0b4));
  if (r.chance(0.4) && (p = put(0.5)) !== null) { k.cyl(p, y, z, 0.28, 0.28, 1.7, 6, m); k.cone(p, y + 1.75, z, 0.48, 0.35, 6, m); }
  if (r.chance(party)) { // string lights and somebody still awake
    const a = x - w * 0.42, b = x + w * 0.42, zz = f - 0.8; for (const q of [a, x, b]) k.strut([q, y, zz], [q, y + 2.9, zz], 0.05, m, 3);
    for (const [q, s] of [[a, x], [x, b]]) { wire(k, [q, y + 2.8, zz], [s, y + 2.8, zz], 0.22, m, 4); for (let i = 1; i < 6; i++) { const t = i / 6, yy = y + 2.72 - 0.88 * t * (1 - t); Q(k, q + (s - q) * t - 0.08, yy - 0.1, q + (s - q) * t + 0.08, yy + 0.06, zz + 0.05, lit(k, CREAM, 0.6)); } }
    k.glow(x, y + 2.2, zz, WARM, w * 0.32, 'steady', 0.35); person(k, r, x + 1.4, y, f - 1, 1.7); person(k, r, x + 2.1, y, f - 1.1, 1.6);
  }
}
export function acUnit(k, x, y, z, m) { B(k, x, y, z + 0.2, 0.95, 0.65, 0.4, m); disc(k, x - 0.12, y + 0.33, z + 0.42, 0.22, 7, k.mat('metal', 0x1c202c)); }
export function fireEscape(k, r, x, z, w, floors, m, first, ch) {
  floors.forEach((y, i) => {
    slab(k, x, y - 0.14, z + 0.6, w, 0.12, 1.15, m); Q(k, x - w / 2, y + 0.92, x + w / 2, y + 1.02, z + 1.18, m); for (let j = 0; j <= 6; j++) Q(k, x - w / 2 + (w * j) / 6 - 0.04, y, x - w / 2 + (w * j) / 6 + 0.04, y + 0.95, z + 1.17, m);
    const dir = i % 2 ? 1 : -1, y0 = i ? floors[i - 1] : Math.max(first, y - ch); const a = [x + dir * w * 0.36, y0, z + 0.7], b = [x - dir * w * 0.2, y - 0.05, z + 0.7];
    for (const e of [-0.13, 0.13]) k.poly([[a[0] + e * 2, a[1], a[2]], [a[0] + e * 2 + 0.09, a[1], a[2]], [b[0] + e * 2 + 0.09, b[1], b[2]], [b[0] + e * 2, b[1], b[2]]], m);
    for (let s = 1; s < 7; s++) { const t = s / 7, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; Q(k, px - 0.26, py, px + 0.34, py + 0.06, z + 0.72, m); }
  });
}
// Two street poles, span apart, with cables strung between their arms.
export function utilityPole(k, r, x, z, h = 8.5, span = 9) {
  const w = k.mat('wood', tint(k, 0x4a4048)), m = k.mat('metal', 0x2a2e3c), g = k.mat('matte', 0x10121c), pins = [-0.9, -0.45, 0.45, 0.9], arms = [h - 0.6, h - 1.5];
  for (const p of [x, x + span]) { k.cyl(p, -2, z, 0.18, 0.12, h + 2, 6, w); for (const y of arms) { B(k, p, y, z, 0.13, 0.13, 2.1, w); for (const i of pins) k.cyl(p, y + 0.13, z + i, 0.06, 0.04, 0.2, 5, k.mat('metal', 0x8090a8)); } }
  k.cyl(x + 0.38, h - 2.9, z, 0.3, 0.3, 1.05, 8, m);
  for (const y of arms) for (const i of pins) wire(k, [x, y + 0.26, z + i], [x + span, y + 0.26, z + i], r.range(0.3, 0.7), g, 6);
}

// Curb line of the street scene in local coordinates of a building.
export const curbZ = (k, o, front) => (o.layout === 'street' ? Math.max(front + 0.7, (-23.7 - o.z) / k.size()) : front + 2.6);
// Things that make a pavement lived in.
export function pavement(k, r, o, w, front, { n = 3, keep = [], theme = 'any' } = {}) {
  const c = curbZ(k, o, front), used = [...keep], spot = (s) => { for (let i = 0; i < 9; i++) { const p = r.range(-w / 2 + 0.6, w / 2 - 0.6); if (used.every(([a, b]) => Math.abs(a - p) > b + s)) { used.push([p, s]); return p; } } return null; };
  const list = { any: ['lamp', 'person', 'bike', 'bin', 'planter', 'car', 'couple', 'bench', 'tree'], tokyo: ['pole', 'vending', 'bike', 'person', 'umbrella', 'crates', 'scooter', 'planter'], calm: ['tree', 'lamp', 'bench', 'bike', 'person', 'car', 'cat'], road: ['car', 'person', 'bin', 'cactus'] }[theme].slice();
  if (o.layout === 'street' && r.chance(0.42)) { const x = r.range(-w / 4, w / 4); ride(k, r, x, -0.2, (-21.1 - o.z) / k.size(), r.sign(), { taxi: r.chance(0.2), van: r.chance(0.2), on: r.chance(0.25) }); list.splice(list.indexOf('car'), list.includes('car') ? 1 : 0); }
  for (let i = 0; i < n && list.length; i++) {
    const t = list.splice(r.int(0, list.length - 1), 1)[0], p = spot({ car: 2.6, bench: 1.1, tree: 1, vending: 0.7, couple: 0.6 }[t] || 0.5); if (p === null) continue;
    if (t === 'lamp') lampPost(k, p, c, r.range(4.6, 5.8), r.chance(0.7) ? WARM : k.pal.window, { arm: r.chance(0.4) ? r.sign() : 0, style: r.int(0, 1), power: 0.8 });
    if (t === 'person') person(k, r, p, 0, c - 0.6, r.range(1.55, 1.85)); if (t === 'umbrella') person(k, r, p, 0, c - 0.6, 1.7, { umbrella: r.pick([k.pal.accent, k.pal.accent2, 0xe8e8f0, 0xd03a48]) });
    if (t === 'couple') { person(k, r, p - 0.28, 0, c - 0.7, 1.78); person(k, r, p + 0.28, 0, c - 0.65, 1.64); }
    if (t === 'cat') { const m = k.mat('matte', 0x14121a); k.sphere(p, 0.22, c - 0.8, 0.2, m, { ry: 0.22, n: 6, rows: 4 }); k.sphere(p + 0.14, 0.46, c - 0.8, 0.12, m, { n: 6, rows: 3 }); Q(k, p + 0.06, 0.52, p + 0.1, 0.64, c - 0.78, m); Q(k, p + 0.18, 0.52, p + 0.22, 0.64, c - 0.78, m); Q(k, p + 0.17, 0.46, p + 0.21, 0.49, c - 0.66, lit(k, 0xd8ff70, 0.4)); }
    if (t === 'bin') { k.cyl(p, 0, c - 0.5, 0.27, 0.32, 0.85, 7, k.mat('metal', 0x3a4a48)); k.cyl(p, 0.85, c - 0.5, 0.35, 0.2, 0.14, 7, k.mat('metal', 0x59607a)); }
    if (t === 'crates') for (const [a, b] of [[-0.4, 0], [0.35, 0], [0, 0.42]]) B(k, p + a, b, c - 0.8, 0.68, 0.4, 0.5, k.mat('wood', r.pick([0x9a7a4a, 0xb04a3a, 0x3a6a8a])));
    if (t === 'planter') { B(k, p, 0, c - 0.6, 1.1, 0.5, 0.5, k.mat('stone', 0x6d7384)); k.blob(p, 0.85, c - 0.6, 0.6, k.mat('leaf', 0x24432f, 0x4a7a4a, 0.5, 0.05), { n: 6, rows: 4, ry: 0.45 }); }
    if (t === 'bench') { const m = k.mat('wood', 0x6a4a38); B(k, p, 0.42, c - 0.8, 1.8, 0.1, 0.5, m); B(k, p, 0.7, c - 1.05, 1.8, 0.3, 0.08, m); for (const s of [-0.75, 0.75]) B(k, p + s, 0, c - 0.8, 0.09, 0.42, 0.45, k.mat('metal', 0x2a2f3e)); if (r.chance(0.6)) person(k, r, p + r.range(-0.4, 0.4), 0.05, c - 0.85, 1.65, { sit: true }); }
    if (t === 'tree') { const h = r.range(2.6, 3.8), l = k.mat('leaf', tint(k, 0x24432f), 0x55804a, 0.5, 0.12); k.cyl(p, 0, c - 0.3, 0.14, 0.09, h, 5, k.mat('wood', 0x4a3a34)); k.blob(p, h + 0.8, c - 0.3, r.range(1.2, 1.7), l, { n: 7, rows: 5 }); k.blob(p + 0.7, h + 0.2, c - 0.3, 0.8, l, { n: 6, rows: 4 }); }
    if (t === 'bike' || t === 'scooter') bike(k, p, c - 0.55, r.pick([0xb04a48, 0x3a7a8a, 0xc8b060, 0x808898]), t === 'scooter');
    if (t === 'vending') vending(k, r, p, front + 0.55, r.pick([0xe8eef4, 0xd23a40, 0x3a6ad0]));
    if (t === 'pole') utilityPole(k, r, p, c, r.range(7.6, 9.4), (p > 0 ? -1 : 1) * Math.min(10, Math.max(5, w * 0.55)));
    if (t === 'car') { const v = curbZ(k, o, front); if (o.layout !== 'street') car(k, r, p, 0, v + 1.2, r.sign()); else person(k, r, p, 0, c - 0.6); }
    if (t === 'cactus') { const m = k.mat('leaf', 0x2f5a40, 0x4a8a58); k.cyl(p, 0, c - 1, 0.22, 0.18, 2, 6, m); k.tube([[p, 0.9, c - 1], [p + 0.55, 1, c - 1], [p + 0.55, 1.6, c - 1]], 0.13, m, 5); }
  }
}
export function bike(k, x, z, c, scooter) {
  const m = k.mat('metal', c), d = k.mat('metal', 0x20242f);
  for (const s of [-0.52, 0.52]) { if (scooter) disc(k, x + s, 0.26, z, 0.26, 8, d); else k.ring(x + s, 0.34, z, 0.32, 0.035, d, 9); }
  if (scooter) { B(k, x - 0.3, 0.32, z, 0.85, 0.42, 0.3, m); Q(k, x - 0.7, 0.74, x, 0.86, z + 0.16, d); k.strut([x + 0.45, 0.3, z], [x + 0.32, 1, z], 0.06, m, 4); Q(k, x + 0.3, 0.8, x + 0.48, 0.94, z + 0.1, lit(k, 0xffe8b0, 0.2)); }
  else for (const [a, b, e, f] of [[-0.52, 0.34, -0.12, 0.8], [-0.12, 0.8, 0.38, 0.82], [-0.05, 0.32, 0.38, 0.82], [-0.52, 0.34, -0.05, 0.32], [-0.05, 0.32, -0.15, 0.92], [0.52, 0.34, 0.36, 1]]) k.strut([x + a, b, z], [x + e, f, z], 0.035, m, 3);
}
export function vending(k, r, x, z, c) {
  B(k, x, 0, z, 1.05, 1.95, 0.75, k.mat('metal', c)); const f = z + 0.38; Q(k, x - 0.44, 0.75, x + 0.44, 1.85, f, lit(k, 0xbcd8e8, 0), lit(k, 0xe8f6ff, 0.1));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) Q(k, x - 0.38 + i * 0.16, 0.84 + j * 0.34, x - 0.28 + i * 0.16, 1.05 + j * 0.34, f + 0.02, lit(k, r.pick([0xd03a40, 0x2f7ad0, 0x3a9a50, 0xe0a030, 0x804a30]), 0));
  Q(k, x - 0.3, 0.25, x + 0.3, 0.5, f + 0.01, k.mat('matte', 0x14161f)); k.glow(x, 1.3, f + 0.3, 0xd8ecff, 1.3, 'steady', 0.55);
}
// Tail lights far below, for scenes seen from above.
export function trafficGlow(k, r, o, w, d) {
  if (o.layout !== 'rooftops') return;
  const z = d / 2 + 4; for (let i = 0; i < 7; i++) { const x = r.range(-w * 0.75, w * 0.75), red = i % 2; Q(k, x - 0.7, 0.5, x + 0.7, 1.1, z + red * 2.4, lit(k, red ? 0xff4a3a : 0xffe2b0, 0.35)); }
  k.glow(0, 2, z, WARM, 9, 'steady', 0.16);
}

// --- distance --------------------------------------------------------------
// Skyline filler: a few boxes with real window blocks and a crown. Always under 300 vertices.
export function far(k, o, kind) {
  const { r } = o, base = tint(k, r.pick([0x3a4260, 0x453f5e, 0x33475a, 0x4a4456]), 0.35), h = r.range(20, 58) * (kind === 'low' ? 0.5 : 1), w = r.range(9, 15), d = 9, tr = k.mat('metal', shade(base, 1.5));
  const s = { type: r.chance(0.3) ? 'cozy' : 'office', base, mood: r.range(0.15, 0.6), cw: r.range(1.8, 3), ch: r.range(2.8, 3.8), sides: false };
  const steps = kind === 'low' ? 1 : r.int(1, 3); let y = 0, tw = w; const q = rng(Math.floor(r() * 1e9)); q.int = (a, b) => Math.max(a, Math.floor(a + (b - a + 1) * (0.55 + 0.45 * q())));
  for (let i = 0; i < steps; i++) { const part = (h / steps) * r.range(0.85, 1.15); k.poly([[tw / 2, y, d / 2], [tw / 2, y, -d / 2], [tw / 2, y + part, -d / 2], [tw / 2, y + part, d / 2]], k.mat('matte', base)); k.poly([[-tw / 2, y, -d / 2], [-tw / 2, y, d / 2], [-tw / 2, y + part, d / 2], [-tw / 2, y + part, -d / 2]], k.mat('matte', base)); if (k.n - o.n0 < 190) skin(k, q, 0, y, 0, tw, part, d, s); y += part; tw *= r.range(0.6, 0.85); }
  const c = r.pick([k.pal.accent, k.pal.accent2, k.pal.window]);
  if (kind === 'deco') { k.frustum(0, y, 0, tw, d * 0.6, 0.6, 0.6, tw * 0.9, tr); k.strut([0, y + tw * 0.8, 0], [0, y + tw * 0.9 + 6, 0], 0.15, tr, 3); Q(k, -tw * 0.4, y - 0.3, tw * 0.4, y + 0.3, d / 2 + 0.4, lit(k, k.pal.window, 0.2)); }
  else if (kind === 'cyber') { Q(k, -w * 0.3, h * 0.55, w * 0.1, h * 0.8, d / 2 + 0.3, k.mat('screen', k.pal.accent, k.pal.accent2, 0.25)); for (const x of [-tw * 0.2, tw * 0.3]) k.strut([x, y, 0], [x, y + r.range(4, 11), 0], 0.14, tr, 3); Q(k, w / 2 - 0.4, 2, w / 2, h * 0.5, d / 2 + 0.3, neonMat(k, c)); }
  else if (r.chance(0.6)) { B(k, 0, y, 0, tw * 0.5, 2, 4, tr); k.strut([0, y, 0], [0, y + r.range(4, 9), 0], 0.13, tr, 3); }
  if (y > 34 && r.chance(0.7)) k.glow(0, y + 5, 0, 0xff4d4d, 1.6, 'blink', 0.8);
}
