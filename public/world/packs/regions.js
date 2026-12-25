// Houses that tell where in the world a street is. Each builds one front in the narrow old town and a wider one along a street.
import { mixColor, shade } from '../kit.js';
import { tint, lit, Q, B, slab, disc, pane, door, awning, text, textWidth, goods, person, bike, wire, lantern, dish, aerial, pavement, room, wallWith, neonMat, WARM, CREAM } from './city-parts.js';
import { shop, mullions, flank, roofTop, cornice } from './city2.js';

const iron = (k, c = 0x1c202c) => k.mat('metal', c);
const paint = (k, c, t = 0.16) => k.mat('matte', tint(k, c, t));
const dark = (k) => k.mat('metal', tint(k, 0x1a2134, 0.3));
// Fills the width of a lot with houses: one where lots are narrow, otherwise as many as fit.
function lot(k, o, narrow, wide, n, fn) {
  const slim = o.narrow, w = slim ? narrow : wide / n, count = slim ? 1 : n;
  for (let i = 0; i < count; i++) { k.push(); k.translate((i - (count - 1) / 2) * w, 0, 0); fn(w, i, count); k.pop(); }
  return w * count;
}
// Railing of a balcony: bars and a rail in front, only a rail at the sides.
function rail(k, x, y, z, w, h, m, gap = 0.42) {
  const n = Math.max(2, Math.round(w / gap)); for (let i = 0; i <= n; i++) { const q = x - w / 2 + (w * i) / n; Q(k, q - 0.045, y, q + 0.045, y + h, z, m); }
  Q(k, x - w / 2, y + h - 0.1, x + w / 2, y + h, z + 0.01, m); Q(k, x - w / 2, y, x + w / 2, y + 0.08, z + 0.01, m);
}
// Window with shutters folded back, or closed for the night.
function shuttered(k, r, x, y, f, w, h, frame, m, { on = r.chance(0.42), shut = !on && r.chance(0.45) } = {}) {
  if (shut) { Q(k, x - w / 2 - 0.1, y - 0.1, x + w / 2 + 0.1, y + h + 0.1, f + 0.03, frame); for (const s of [-1, 1]) Q(k, x + s * w * 0.26 - w * 0.23, y, x + s * w * 0.26 + w * 0.23, y + h, f + 0.07, m); for (let i = 1; i < 4; i++) Q(k, x - w / 2, y + (h * i) / 4, x + w / 2, y + (h * i) / 4 + 0.07, f + 0.09, k.mat('matte', shade(m.a, 0.7))); return; }
  pane(k, r, x, y, f, w, h, frame, { on }); for (const s of [-1, 1]) Q(k, x + s * (w / 2 + 0.36) - 0.24, y - 0.05, x + s * (w / 2 + 0.36) + 0.24, y + h + 0.05, f + 0.08, m);
}
// Front with a round head: a door, a gate or a tall window.
function arched(k, x, y, f, w, h, m, frame, n = 7) {
  const a = w / 2, s = h - a, P = (q, z) => { const p = [[x - a - q, y, z], [x + a + q, y, z]]; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; p.push([x + Math.cos(t) * (a + q), y + s + Math.sin(t) * (a + q), z]); } return p; };
  if (frame) k.poly(P(0.24, f + 0.03), frame); k.poly(P(0, f + 0.06), m);
}
// Open shop behind glass with its board above. The caller leaves the hole x0..x1 from .5 to h free.
function store(k, r, x0, x1, h, f, { trade = 'market', word, wood, ink = CREAM, cloth, side = 0xe8e0d0, warm = r.pick([0xffb868, 0xffcf90, 0xffe0b0]) }) {
  const x = (x0 + x1) / 2, w = x1 - x0; shop(k, r, x0, x1, h, f, trade, warm); mullions(k, x0, x1, 0.5, h, f + 0.02, Math.max(1, Math.round(w / 1.9)), wood);
  B(k, x, h + 0.08, f + 0.05, w + 0.3, 0.92, 0.2, wood); sign(k, word, x, h + 0.2, f + 0.18, w * 0.9, 0.66, lit(k, ink, 0.18));
  if (cloth) awning(k, x, h + 0.1, f + 0.16, w + 0.3, 1.35, 0.7, cloth, side);
}
// Lettering no wider than the wall it is painted on.
const sign = (k, word, x, y, z, w, h, m) => text(k, word, x, y, z, Math.min(h / 7, w / Math.max(6, textWidth(word, 1))), m);
const pots = (k, x, y, z, w, m, n = 3) => { for (let i = 0; i < n; i++) k.cyl(x + (i - (n - 1) / 2) * (w / n), y, z, 0.17, 0.13, 0.55, 5, m); };
const smoke = (k, x, y, z) => { for (let i = 0; i < 3; i++) k.glow(x + 0.4 * i, y + 0.6 + i * 0.9, z, k.pal.low, 0.9 + i * 0.4, 'breathe', 0.2 - i * 0.05); };
const greens = (k, r, x, y, z, s = 0.32) => k.blob(x, y, z, s, k.mat('leaf', r.pick([0x3a6a3a, 0xb03a4a, 0x3a6a3a, 0xd06a8a]), 0x5a8a4a, 0.5, 0.05), { n: 5, rows: 3 });
// Washing on a line between two points of the front.
function washing(k, r, x0, x1, y, z, floor) {
  const m = iron(k, 0x2a2e3a); for (const x of [x0, x1]) k.strut(floor === undefined ? [x, y, z - 0.75] : [x, floor, z], [x, y + 0.05, z + 0.05], 0.05, m, 3); wire(k, [x0, y, z], [x1, y, z], 0.12, m, 3);
  for (let x = x0 + 0.35; x < x1 - 0.7; x += 0.95) if (r.chance(0.8)) Q(k, x, y - r.range(0.7, 1.15), x + 0.7, y - 0.08, z + 0.03, k.mat('cloth', r.pick([0xd8d8e0, 0xa04a50, 0x4a6a9a, 0xd0a860, 0xe0e0d8]), 0xd8d8e0, 0.04, 0.3, 0.3));
}

// --- Britain and Ireland ---------------------------------------------------
function terracerow(k, o) {
  const { r } = o, d = 9, f = d / 2, fl = r.chance(0.25) ? 3 : 2, ch = 2.95, h = 0.5 + fl * ch, brick = tint(k, r.pick([0x8a4434, 0x96503c, 0x7a3c34, 0xa08a62]), 0.12), wall = k.mat('brick', brick, shade(brick, 0.7)), tr = paint(k, 0xd8d0c0), slate = k.mat('tile', tint(k, 0x4a5266), 0x2a3040), corner = r.chance(0.4), n = o.narrow ? 2 : 3;
  const w = lot(k, { narrow: false }, 0, (o.narrow ? 5.7 : 5.6) * n, n, (u, i) => {
    const side = i % 2 ? 1 : -1, dx = side * u * 0.28, bx = -side * u * 0.17, dc = k.mat('wood', r.pick([0x8a2430, 0x2a5a48, 0x2a4078, 0x1f2028, 0xc09a30, 0x5a2a58])), trade = corner && i === n - 1;
    flank(k, u, d, 0, h, wall); Q(k, -u / 2, trade ? 3.4 : 0, u / 2, h, f, wall);
    if (trade) { const wood = k.mat('wood', r.pick([0x24503f, 0x7a2430, 0x24406a])); wallWith(k, -u / 2, u / 2, 0, 3.4, f, [[-u / 2 + 0.3, u / 2 - 0.3, 0.5, 2.4]], wood); store(k, r, -u / 2 + 0.3, u / 2 - 0.3, 2.4, f, { trade: r.pick(['market', 'bakery']), word: r.pick(['CHIPS', 'NEWS', 'TEA', 'BAKER']), wood }); k.light(0, 2.4, f + 2, WARM, 1.2, 12); }
    else {
      // Bay window under its own little roof, door with a fanlight.
      const on = r.chance(0.6); k.frustum(bx, 0, f + 0.25, 2.5, 1.5, 2.5, 1.5, 2.85, k.mat('stone', shade(brick, 1.25))); Q(k, bx - 1.05, 0.95, bx + 1.05, 2.55, f + 1.03, on ? lit(k, mixColor(k.pal.window, WARM, 0.5), 0.12) : dark(k)); for (const q of [-1.05, -0.35, 0.35, 1.05]) Q(k, bx + q - 0.07, 0.9, bx + q + 0.07, 2.6, f + 1.06, tr); Q(k, bx - 1.1, 2, bx + 1.1, 2.1, f + 1.07, tr); if (on && r.chance(0.6)) Q(k, bx - 0.98, 0.95, bx - 0.55, 2.55, f + 1.045, lit(k, 0xa0483a, 0));
      k.frustum(bx, 2.85, f + 0.2, 2.9, 1.9, 2.4, 0.5, 0.7, slate); Q(k, dx - 0.75, 0, dx + 0.75, 3, f + 0.03, tr); Q(k, dx - 0.5, 0.2, dx + 0.5, 2.25, f + 0.07, dc); disc(k, dx, 2.3, f + 0.06, 0.5, 10, lit(k, WARM, 0.35)); Q(k, dx - 0.18, 1.2, dx + 0.18, 1.3, f + 0.1, k.mat('gold', 0xd0a050)); B(k, dx, 0, f + 0.3, 1.4, 0.2, 0.6, tr);
      if (i !== 1) k.light(dx, 2.6, f + 1.6, 0xffc070, 1, 9);
      B(k, bx, 0, f + 1.75, u * 0.52, 0.8, 0.22, wall); k.blob(bx, 0.9, f + 1.5, 0.55, k.mat('leaf', 0x24432f, 0x4a7a4a, 0.5, 0.05), { n: 6, rows: 4, ry: 0.4 });
    }
    for (let j = 1; j < fl; j++) for (const q of [-1, 1]) { const y = 0.5 + j * ch + 0.7, x = q * u * 0.24; pane(k, r, x, y, f, 1.05, 1.55, tr, { on: r.chance(0.42) }); B(k, x, y + 1.68, f + 0.05, 1.5, 0.24, 0.16, tr); }
    // Chimney stack on the party wall with a row of pots.
    const cx = side * u / 2; if (side > 0 || !i) { B(k, cx * 0.93, h + 0.6, -0.4, 1.1, 3.1, 0.9, wall); B(k, cx * 0.93, h + 3.7, -0.4, 1.25, 0.2, 1.05, tr); pots(k, cx * 0.93, h + 3.9, -0.4, 1.1, k.mat('brick', 0xb0704a), 4); if (r.chance(0.5)) smoke(k, cx * 0.93, h + 4.4, -0.4); if (r.chance(0.5)) aerial(k, cx * 0.93 + 0.4, h + 3.7, -0.4, 2, iron(k, 0x6a7080)); }
    if (r.chance(0.35)) dish(k, -dx * 1.5, h - 1, f + 0.2, 0.7, iron(k, 0x9aa0b4));
  });
  B(k, 0, h - 0.18, f + 0.08, w + 0.1, 0.22, 0.3, tr); k.gable(0, h, 0, w, 2.7, d, slate, 0.35, wall); pavement(k, r, o, w, f + 1.9, { n: 2, theme: 'calm' });
}

const PUBS = ['THE CROWN', 'RED LION', 'THE SWAN', 'THE ANCHOR', 'THE HARP', 'THE BELL', 'WHITE HART'];
function pub(k, o) {
  const { r } = o, w = o.narrow ? 11.4 : r.range(13, 15.5), d = 9.6, f = d / 2, g = 4, n = 2, h = g + n * 3, c = r.pick([0x1f4a3a, 0x5a1f2a, 0x1f2c4a, 0x2a2428]), wood = k.mat('wood', tint(k, c, 0.08)), brick = tint(k, r.pick([0x8a4a3a, 0xc8bca0, 0x9a6a4a]), 0.14), wall = k.mat('brick', brick, shade(brick, 0.75)), tr = paint(k, 0xd8cdb4), gold = lit(k, 0xf0c060, 0.22);
  flank(k, w, d, 0, h, wall); Q(k, -w / 2, g, w / 2, h, f, wall); const dx = w * 0.2, holes = [[-w / 2 + 0.7, dx - 1.5, 1, 3], [dx - 0.65, dx + 0.65, 0.1, 2.9], [dx + 1.4, w / 2 - 0.6, 1, 3]]; wallWith(k, -w / 2, w / 2, 0, g, f, holes, wood);
  for (const [a, b] of [holes[0], holes[2]]) if (b - a > 0.8) { const x = (a + b) / 2; Q(k, a, 1, b, 3, f - 0.12, lit(k, 0xe08a3a, 0.02), lit(k, 0xffc470, 0.12)); for (let i = 0; i < (b - a) / 1.5; i++) { const q = r.range(a + 0.3, b - 0.3); Q(k, q - 0.22, 1, q + 0.22, 1.75, f - 0.09, k.mat('matte', 0x241612)); disc(k, q, 1.95, f - 0.09, 0.17, 6, k.mat('matte', 0x241612)); } mullions(k, a, b, 1, 3, f + 0.02, Math.max(1, Math.round((b - a) / 0.95)), wood); Q(k, a, 2.35, b, 2.45, f + 0.03, wood); B(k, x, 0.86, f + 0.2, b - a + 0.2, 0.16, 0.3, tr); for (let i = 0; i < 3; i++) greens(k, r, a + ((i + 0.5) * (b - a)) / 3, 1.05, f + 0.4, 0.3); }
  Q(k, dx - 0.65, 0.1, dx + 0.65, 2.9, f - 0.3, k.mat('wood', shade(c, 0.6))); Q(k, dx - 0.4, 1.3, dx + 0.4, 2.5, f - 0.27, lit(k, 0xffc070, 0.15)); B(k, 0, 3.12, f + 0.1, w, 0.8, 0.3, wood); sign(k, r.pick(PUBS), 0, 3.24, f + 0.28, w * 0.82, 0.62, gold); B(k, 0, 3.92, f + 0.12, w + 0.3, 0.16, 0.5, tr);
  for (const x of [-w * 0.4, -w * 0.1, w * 0.4]) { k.strut([x, 3.95, f + 0.1], [x, 4.3, f + 0.75], 0.04, iron(k), 3); k.glow(x, 4.1, f + 0.8, WARM, 1.1); } k.light(-w * 0.2, 3.2, f + 2.4, 0xffb868, 1.6, 15);
  const cols = Math.max(3, Math.round(w / 3.4)); for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) { const x = ((i + 0.5) / cols - 0.5) * w; pane(k, r, x, g + j * 3 + 0.8, f, 1.15, 1.7, tr, { on: r.chance(0.4) }); B(k, x, g + j * 3 + 2.62, f + 0.05, 1.6, 0.22, 0.16, tr); }
  for (const s of [-1, 1]) for (let y = g + 0.2; y < h - 0.4; y += 0.9) Q(k, s * (w / 2 - 0.25) - 0.22, y, s * (w / 2 - 0.25) + 0.22, y + 0.5, f + 0.04, tr);
  // Painted board on an iron arm.
  const sx = -w / 2 + 0.6; k.strut([sx, 6.6, f], [sx, 6.6, f + 2], 0.06, iron(k), 3); k.push(); k.translate(sx, 6.5, f + 1.35); k.actor([{ swing: [0, 0, 1], amp: 0.05, speed: 1.2 }], () => { for (const q of [-0.4, 0.4]) k.strut([q, 0, 0], [q, -0.3, 0], 0.03, iron(k), 3); B(k, 0, -1.9, 0, 1.4, 1.6, 0.12, wood); disc(k, 0, -1.1, 0.08, 0.5, 9, gold); }); k.pop(); k.glow(sx, 5.6, f + 1.8, 0xffd08a, 1.5, 'steady', 0.5);
  const slate = k.mat('tile', tint(k, 0x4a5266), 0x2a3040); B(k, 0, h - 0.1, 0.1, w + 0.4, 0.3, d + 0.4, tr); k.hip(0, h + 0.2, 0, w, 2.8, d, slate, 0.4, 0.5); for (const s of [-1, 1]) { B(k, s * w * 0.33, h + 0.6, -0.6, 1.3, 3.2, 1, wall); pots(k, s * w * 0.33, h + 3.8, -0.6, 1.2, k.mat('brick', 0xb0704a), 3); }
  for (let i = 0; i < 3; i++) person(k, r, -w * 0.32 + i * 0.8, 0, f + 1.6 + (i % 2) * 0.4); pavement(k, r, o, w, f + 1.4, { n: 2 });
}

// --- France, and the stucco fronts of Berlin and Vienna ---------------------
const FRENCH = { stone: [0xd6c8a8, 0xcabc9c, 0xdcd0b8, 0xc4b8a0], roof: 0x56627a, cloth: [0xa02a34, 0x24504a, 0x2a3c6a], words: [['bakery', 'BREAD'], ['market', 'KIOSK'], ['flowers', 'FLOWERS'], ['books', 'BOOKS']], cafe: 0.6 };
const STUCCO = { stone: [0xc8a86a, 0xb8b0a0, 0xa8b098, 0xc49078, 0xd0c4a8, 0x98a4ac], roof: 0x7a4236, cloth: [0x2a5a48, 0x8a2f34, 0x8a6a2a], words: [['market', 'GROCER'], ['bakery', 'BREAD'], ['books', 'BOOKS'], ['records', 'VINYL']], cafe: 0.4 };
function boulevard(k, o, S) {
  const { r } = o, mansard = S === FRENCH, d = 10, f = d / 2, w = o.narrow ? 11.6 : r.range(15.5, 18), g = 4.3, ch = 3.25, n = o.narrow ? 3 : 4, h = g + n * ch, c = tint(k, r.pick(S.stone), 0.12), wall = k.mat('stone', c, shade(c, 0.86), 0.5, 0, 0.7), tr = k.mat('stone', shade(c, 1.14)), im = iron(k, 0x20242e), cols = Math.round(w / 2.75), cw = w / cols, wood = k.mat('wood', r.pick([0x2a4a40, 0x5a2430, 0x24304a, 0x3a2c24])), cloth = r.pick(S.cloth);
  flank(k, w, d, 0, h, wall); Q(k, -w / 2, g, w / 2, h, f, wall); const dx = r.range(-0.1, 0.1) * w, A = [-w / 2 + 0.6, dx - 1.35], C = [dx + 1.35, w / 2 - 0.6]; wallWith(k, -w / 2, w / 2, 0, g, f, [[...A, 0.5, 2.9], [...C, 0.5, 2.9]], tr);
  arched(k, dx, 0, f, 1.9, 3.5, wood, k.mat('stone', shade(c, 0.8))); Q(k, dx - 0.05, 0, dx + 0.05, 2.5, f + 0.09, iron(k, 0x14161e)); disc(k, dx, 2.65, f + 0.09, 0.6, 10, lit(k, WARM, 0.25));
  const cafe = r.chance(S.cafe) ? r.int(0, 1) : -1; [A, C].forEach(([a, b], i) => { if (b - a < 1.5) return; const [trade, word] = i === cafe ? ['bakery', 'CAFE'] : r.pick(S.words); store(k, r, a, b, 2.9, f, { trade, word, wood, cloth: i === cafe || r.chance(0.5) ? cloth : null });
    if (i === cafe) for (let q = a + 0.7; q < b - 0.3; q += 1.9) { k.cyl(q, 0, f + 1.7, 0.05, 0.05, 0.7, 4, im); k.cyl(q, 0.7, f + 1.7, 0.4, 0.4, 0.05, 8, tr); k.glow(q, 0.95, f + 1.8, 0xffc070, 0.45, 'candle'); if (r.chance(0.75)) person(k, r, q - 0.55, 0, f + 1.6, 1.68, { sit: true }); if (r.chance(0.5)) person(k, r, q + 0.55, 0, f + 1.6, 1.68, { sit: true }); } });
  k.light(cafe ? C[0] + 1.5 : A[1] - 1.5, 2.5, f + 2.2, WARM, 1.5, 15); B(k, 0, g - 0.25, f + 0.08, w + 0.2, 0.3, 0.4, tr);
  for (let j = 0; j < n; j++) {
    const y = g + j * ch, long = mansard ? j === 0 || j === n - 1 : j === 1 && w > 12;
    for (let i = 0; i < cols; i++) { const x = -w / 2 + (i + 0.5) * cw; pane(k, r, x, y + 0.35, f, 1.1, 2.15, tr, { on: r.chance(0.42), sill: false }); if (mansard && r.chance(0.5)) for (const s of [-1, 1]) Q(k, x + s * 0.82 - 0.2, y + 0.35, x + s * 0.82 + 0.2, y + 2.5, f + 0.05, paint(k, 0xb8bcc0)); else if (!mansard) B(k, x, y + 2.62, f + 0.08, 1.6, 0.24, 0.24, tr); if (!long && (mansard || (i + j) % 2)) rail(k, x, y + 0.3, f + 0.24, 1.4, 0.75, im, 0.35); }
    if (long) { slab(k, 0, y + 0.02, f + 0.42, w - 0.2, 0.18, 0.85, tr); rail(k, 0, y + 0.2, f + 0.82, w - 0.3, 0.9, im); for (let i = 0; i < cols; i++) if (r.chance(0.3)) greens(k, r, -w / 2 + (i + 0.5) * cw + r.range(-0.6, 0.6), y + 0.5, f + 0.65); }
  }
  cornice(k, h - 0.1, f, w, d, tr, !o.narrow); const roof = k.mat('tile', tint(k, S.roof, 0.14), shade(S.roof, 0.6)), ht = mansard ? 3.7 : 2.6;
  k.frustum(0, h + 0.5, 0, w, d, w - (mansard ? 1.8 : 1), d - (mansard ? 2.4 : 6.4), ht, roof); if (mansard) k.frustum(0, h + 0.5 + ht, 0, w - 1.8, d - 2.4, w - 4, 1, 0.8, k.mat('metal', tint(k, 0x6a7488, 0.2)));
  for (let i = 0; i < cols; i++) if (mansard || i % 2) { const x = -w / 2 + (i + 0.5) * cw, z = f - (mansard ? 0.5 : 1.3); B(k, x, h + 0.7, z - 0.4, 1.35, 1.9, 1.3, tr); pane(k, r, x, h + 0.95, z + 0.26, 0.8, 1.25, tr, { on: r.chance(0.45), sill: false }); B(k, x, h + 2.6, z - 0.3, 1.65, 0.2, 1.6, roof); }
  for (const s of [-1, 1]) { B(k, s * (w / 2 - 0.9), h + 0.5, -0.9, 0.9, ht + 2.1, 2.8, k.mat('brick', shade(c, 0.8), shade(c, 0.6))); for (let i = 0; i < 4; i++) k.cyl(s * (w / 2 - 0.9), h + ht + 2.6, -1.9 + i * 0.65, 0.17, 0.14, 0.6, 5, k.mat('brick', 0xb0683f)); }
  pavement(k, r, o, w, f + 2.2, { n: 2, keep: [[dx, 1]], theme: 'calm' });
}
const parishouse = (k, o) => boulevard(k, o, FRENCH), stuccohouse = (k, o) => boulevard(k, o, STUCCO);

// --- Italy, Spain, Greece ----------------------------------------------------
function plasterhouse(k, o) {
  const { r } = o, d = 9, f = d / 2, greek = r.chance(0.18) && (!k.region || k.region === 'mediterranean');
  const w = lot(k, o, 11.4, r.range(16, 18), 2, (W) => {
    const n = r.int(2, 3), g = 3.7, ch = 3, h = g + n * ch + r.range(0, 0.7), u = W - 0.05, c = tint(k, greek ? 0xe8e6e0 : r.pick([0xd89a5a, 0xc8704a, 0xe0b878, 0xd8c8a0, 0xc88878, 0xe0c060]), 0.1), wall = k.mat('matte', c), tr = paint(k, 0xe8dcc4), sh = k.mat('wood', tint(k, greek ? 0x2a62a8 : r.pick([0x2f5a44, 0x3a6a50, 0x6a4430, 0x3a5a6a]), 0.08)), tile = k.mat('tile', tint(k, 0xb0603c, 0.1), 0x6a3424), cols = Math.max(2, Math.round(u / 3.3)), cw = u / cols, s = r.sign(), dx = s * u * 0.32, x0 = s > 0 ? -u / 2 + 0.6 : dx + 1.1, x1 = s > 0 ? dx - 1.1 : u / 2 - 0.6;
    flank(k, u, d, 0, h, wall); wallWith(k, -u / 2, u / 2, 0, g, f, [[x0, x1, 0.5, 2.6]], wall); Q(k, -u / 2, g, u / 2, h, f, wall); Q(k, -u / 2, 0, x0, 0.9, f + 0.03, k.mat('stone', shade(c, 0.7)));
    const [trade, word] = r.pick([['bakery', 'PIZZA'], ['market', 'FOOD'], ['market', 'WINE'], ['bakery', 'ICE CREAM'], ['bakery', 'BAR'], ['flowers', 'FLOWERS']]); store(k, r, x0, x1, 2.6, f, { trade, word, wood: sh, cloth: r.chance(0.7) ? r.pick([0xb0403a, 0x2f6a4a, 0xc89030]) : null });
    arched(k, dx, 0, f, 1.35, 2.9, k.mat('wood', 0x5a3a26), k.mat('stone', shade(c, 0.72))); lantern(k, dx + s * 0.95, 3.4, f + 0.4, 0.32, 0xffc070); k.light((x0 + x1) / 2, 2.4, f + 2, WARM, 1.3, 13);
    for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) { const x = -u / 2 + (i + 0.5) * cw, y = g + j * ch, b = r.chance(j ? 0.24 : 0.45); if (b) { pane(k, r, x, y + 0.2, f, 1.1, 2.1, tr, { on: r.chance(0.55), sill: false }); for (const q of [-1, 1]) Q(k, x + q * 0.95 - 0.26, y + 0.2, x + q * 0.95 + 0.26, y + 2.3, f + 0.08, sh); slab(k, x, y, f + 0.5, 2.3, 0.16, 1, tr); rail(k, x, y + 0.16, f + 0.98, 2.2, 0.9, iron(k), 0.36); greens(k, r, x - 0.7, y + 0.45, f + 0.85); greens(k, r, x + 0.6, y + 0.45, f + 0.85, 0.26); } else shuttered(k, r, x, y + 0.75, f, 0.95, 1.5, tr, sh); }
    if (r.chance(0.6)) washing(k, r, -u * 0.36, u * 0.36, g + ch * r.int(1, n - 1) + 0.35, f + 0.7);
    if (greek) { B(k, 0, h, 0, u + 0.1, 0.45, d + 0.1, tr); if (r.chance(0.6)) { k.cyl(-s * u * 0.2, h + 0.4, -1, 1.9, 1.9, 1, 12, wall); k.dome(-s * u * 0.2, h + 1.4, -1, 1.9, k.mat('matte', tint(k, 0x2a62b0, 0.08)), { n: 12 }); } } else { B(k, 0, h - 0.12, 0.1, u + 0.2, 0.2, d + 0.5, tr); k.hip(0, h + 0.08, 0, u, r.range(1.4, 2), d, tile, 0.75, 0.55); B(k, s * u * 0.25, h + 0.6, -1, 0.8, 1.7, 0.8, wall); B(k, s * u * 0.25, h + 2.3, -1, 1.05, 0.18, 1.05, tile); }
  });
  pavement(k, r, o, w, f + 1.7, { n: 2, theme: 'calm' }); if (r.chance(0.5)) bike(k, r.range(-3, 3), f + 1.2, r.pick([0xb03a3a, 0x7ab0a0, 0xe0d8c0]), true);
}

// --- Mexico, the Caribbean, South America ------------------------------------
function colonialhouse(k, o) {
  const { r } = o, d = 9.5, f = d / 2;
  const w = lot(k, o, 11.6, r.range(16.5, 18.5), 2, (W, i) => {
    const u = W - 0.05, g = 4.2, two = r.chance(0.8), h = two ? 8.4 : 4.7, c = tint(k, r.pick([0x3aa8a0, 0xe08a9a, 0xe8c050, 0x5a90c8, 0xe07a4a, 0x8ac088, 0xc8605a, 0xb88ac0]), 0.08), wall = k.mat('matte', c), tr = paint(k, 0xf0e8d8, 0.1), sh = k.mat('wood', tint(k, r.pick([0x2f6a5a, 0x7a4a2c, 0x2a4a7a, 0xe8e0d0]), 0.08)), cols = u > 10 ? 4 : 3, cw = u / cols, open = r.int(0, cols - 1);
    flank(k, u, d, 0, h, wall); Q(k, -u / 2, 0, u / 2, h, f, wall); Q(k, -u / 2, 0, u / 2, 0.8, f + 0.03, k.mat('matte', shade(c, 0.6)));
    for (let j = 0; j < cols; j++) { const x = -u / 2 + (j + 0.5) * cw; if (j === open) { arched(k, x, 0, f, 1.9, 3.3, lit(k, 0xffb45a, 0.16), tr); goods(k, r, x - 0.75, x + 0.75, 0.9, f + 0.09, 0.5, [0xe06a3a, 0x60a040, 0xf0c040, 0xc03040]); goods(k, r, x - 0.75, x + 0.75, 1.5, f + 0.09, 0.4, [0xd0a050, 0x8a5a9a, 0x4a8a8a, 0xd8d0c0]); B(k, x, 0, f + 0.45, 1.7, 0.75, 0.6, k.mat('wood', 0x6a4a30)); } else { arched(k, x, 0.1, f, 1.35, 3.1, sh, tr); Q(k, x - 0.05, 0.1, x + 0.05, 2.5, f + 0.09, k.mat('matte', shade(sh.a, 0.6))); if (r.chance(0.5)) disc(k, x, 2.5, f + 0.09, 0.5, 10, lit(k, WARM, 0.2)); } }
    const ox = -u / 2 + (open + 0.5) * cw; k.light(ox, 2.4, f + 1.9, 0xffb868, 1.4, 13); lantern(k, ox + cw * 0.5, 3.7, f + 0.4, 0.34, 0xffc070);
    if (two) {
      // Balcony from wall to wall under its own roof.
      const post = r.chance(0.65); slab(k, 0, g - 0.1, f + 0.75, u - 0.2, 0.22, 1.5, k.mat('wood', tint(k, 0x8a6844)), k.mat('wood', 0x5a4430)); rail(k, 0, g + 0.12, f + 1.46, u - 0.3, 0.95, post ? sh : iron(k), 0.36); for (let q = -u / 2 + 0.7; q < u / 2; q += 1.4) B(k, q, g - 0.42, f + 0.6, 0.16, 0.32, 1.1, k.mat('wood', 0x5a4430));
      for (let j = 0; j < cols; j++) { const x = -u / 2 + (j + 0.5) * cw; shuttered(k, r, x, g + 0.15, f, 1.05, 2.5, tr, sh, { on: r.chance(0.5) }); if (r.chance(0.35)) greens(k, r, x + 0.7, g + 0.45, f + 1.2, 0.36); }
      if (post) { for (let j = 0; j <= cols; j++) B(k, -u / 2 + 0.25 + (j * (u - 0.5)) / cols, g + 0.1, f + 1.4, 0.16, 3.3, 0.16, sh); k.poly([[-u / 2, h - 0.75, f + 1.75], [u / 2, h - 0.75, f + 1.75], [u / 2, h + 0.1, f - 0.1], [-u / 2, h + 0.1, f - 0.1]], k.mat('tile', tint(k, 0xb0603c, 0.1), 0x6a3424)); } if (r.chance(0.4)) person(k, r, r.range(-u * 0.35, u * 0.35), g + 0.12, f + 0.8, 1.7); if (r.chance(0.4)) washing(k, r, -u * 0.3, u * 0.3, g + 2.4, f + 1.55);
    } else sign(k, r.pick(['GROCER', 'BAR', 'MUSIC', 'CAFE']), 0, 3.55, f + 0.06, u * 0.7, 0.7, k.mat('matte', shade(c, 0.4)));
    B(k, 0, h - 0.1, f + 0.05, u + 0.1, 0.28, 0.35, tr); const par = r.int(0, 2); if (par === 0) { k.gable(0, h + 0.1, 0, u, 2.1, d, k.mat('tile', tint(k, 0xa8583a, 0.1), 0x6a3424), 0.4, wall); } else { B(k, 0, h + 0.15, f - 0.2, u, 1, 0.4, wall); B(k, 0, h + 1.1, f - 0.2, u + 0.15, 0.18, 0.55, tr); roofTop(k, u, d, h + 0.1, k.mat('matte', 0x3a3440)); if (par === 1) { disc(k, 0, h + 1.15, f + 0.02, 1.5, 14, wall); disc(k, 0, h + 1.5, f + 0.06, 0.55, 10, tr); } for (const s of [-1, 0, 1]) if (s || par === 2) k.lathe(s * (u / 2 - 0.35), h + 1.28, f - 0.2, [[0.24, 0], [0.12, 0.2], [0.32, 0.5], [0.05, 0.9]], 6, tr); }
  });
  pavement(k, r, o, w, f + 1.8, { n: 2 });
}

// --- Turkey and the Arab world -------------------------------------------------
function ottomanhouse(k, o) {
  const { r } = o, d = 9, f = d / 2;
  const w = lot(k, o, 11.2, r.range(16, 18), 2, (W) => {
    const u = W - 0.15, g = 3.6, n = r.int(1, 2) + (o.narrow ? 0 : 1), ch = 2.95, h = g + n * ch, c = tint(k, r.pick([0xb87a44, 0x8a3a34, 0xd8b06a, 0x6a8a98, 0xc8c0a8, 0x7a5a48]), 0.1), wall = k.mat('wood', c, shade(c, 0.8)), st = k.mat('stone', tint(k, 0x9a8e7c, 0.15)), tr = paint(k, 0xece2cc, 0.1), tile = k.mat('tile', tint(k, 0xa8553a, 0.1), 0x5a2c22), bw = u * 0.52, out = 1.3, warm = k.pal.window;
    flank(k, u, d, 0, g, st); flank(k, u, d, g, h, wall); const s = r.sign(), dx = s * u * 0.3, x0 = s > 0 ? -u / 2 + 0.5 : dx + 1.1, x1 = s > 0 ? dx - 1.1 : u / 2 - 0.5; wallWith(k, -u / 2, u / 2, 0, g, f, [[x0, x1, 0.5, 2.5]], st); Q(k, -u / 2, g, u / 2, h, f, wall);
    const [trade, word] = r.pick([['bakery', 'CAFE'], ['antiques', 'ANTIQUES'], ['market', 'MARKET'], ['bakery', 'BAKERY'], ['antiques', 'CURIOS']]); store(k, r, x0, x1, 2.5, f, { trade, word, wood: k.mat('wood', r.pick([0x6a2a28, 0x2a5a58, 0x5a3a20])), cloth: r.chance(0.4) ? r.pick([0xa83a34, 0x2a7a78]) : null }); arched(k, dx, 0, f, 1.25, 2.8, k.mat('wood', r.pick([0x5a3220, 0x2a5a5a])), tr); k.light((x0 + x1) / 2, 2.3, f + 2, WARM, 1.3, 13);
    // The bay leans out over the street on curved brackets.
    B(k, 0, g, f + out / 2, bw, h - g, out, wall); k.poly([[-bw / 2, g, f], [bw / 2, g, f], [bw / 2, g, f + out], [-bw / 2, g, f + out]], tr); for (const q of [-0.42, 0, 0.42]) k.strut([q * bw, g - 1.1, f], [q * bw, g + 0.05, f + out - 0.1], 0.12, tr, 4);
    for (let j = 0; j < n; j++) {
      const y = g + j * ch, m = Math.max(3, Math.round(bw / 1.45)); Q(k, -bw / 2, y - 0.02, bw / 2, y + 0.16, f + out + 0.04, tr); Q(k, -u / 2, y - 0.02, u / 2, y + 0.16, f + 0.04, tr);
      for (let i = 0; i < m; i++) { const x = -bw / 2 + ((i + 0.5) * bw) / m, on = r.chance(0.55); Q(k, x - 0.5, y + 0.55, x + 0.5, y + 2.55, f + out + 0.04, tr); Q(k, x - 0.36, y + 0.7, x + 0.36, y + 2.42, f + out + 0.07, on ? lit(k, mixColor(warm, WARM, 0.5), r.range(0.04, 0.2)) : dark(k)); if (r.chance(0.5)) for (let q = 0; q < 4; q++) Q(k, x - 0.36, y + 0.75 + q * 0.22, x + 0.36, y + 0.84 + q * 0.22, f + out + 0.1, k.mat('wood', shade(c, 0.6))); }
      for (const q of [-1, 1]) if (u / 2 - bw / 2 > 1.4) pane(k, r, q * (bw / 2 + (u - bw) / 4), y + 0.65, f, 0.8, 1.75, tr, { on: r.chance(0.4) });
    }
    for (const q of [-1, 1]) { Q(k, q * (u / 2 - 0.14) - 0.14, g, q * (u / 2 - 0.14) + 0.14, h, f + 0.05, tr); Q(k, q * (bw / 2 - 0.12) - 0.12, g, q * (bw / 2 - 0.12) + 0.12, h, f + out + 0.05, tr); }
    k.frustum(0, h, 0.4, u + 1.5, d + 2.6, u * 0.4, 0.3, 2.2, tile); k.poly([[-u / 2 - 0.75, h, -f], [u / 2 + 0.75, h, -f], [u / 2 + 0.75, h, f + 1.7], [-u / 2 - 0.75, h, f + 1.7]], k.mat('wood', shade(c, 0.7))); B(k, s * u * 0.22, h + 0.5, -1.4, 0.9, 2.6, 0.9, st);
  });
  pavement(k, r, o, w, f + 1.9, { n: 2, theme: 'calm' });
}

function medinahouse(k, o) {
  const { r } = o, d = 9.5, f = d / 2;
  const w = lot(k, o, 11.4, r.range(16.5, 18.5), 2, (W) => {
    const u = W - 0.05, n = r.int(1, 2), g = 4, ch = 3.2, h = g + n * ch + r.range(0, 1.2), c = tint(k, r.pick([0xe0cca4, 0xd8a878, 0xe8e0d0, 0xc88a64, 0xd0b088]), 0.1), wall = k.mat('matte', c), tr = k.mat('matte', shade(c, 1.2)), blue = k.mat('wood', tint(k, r.pick([0x2a6aa0, 0x2a7a6a, 0x7a4a2a, 0x3a5a9a]), 0.08)), s = r.sign(), dx = s * u * 0.27, sx = -s * u * 0.2, wood = k.mat('wood', tint(k, 0x7a4e2c, 0.1));
    flank(k, u, d, 0, h, wall); Q(k, -u / 2, 0, u / 2, h, f, wall);
    // Horseshoe door in a tiled frame, open booth beside it.
    const T = [0x2a7a9a, 0xe0c060, 0x2a5a8a]; for (let i = 0; i < 14; i++) { const v = i % 7, q = i < 7 ? -1 : 1; Q(k, dx + q * 1.25 - 0.2, 0.2 + v * 0.52, dx + q * 1.25 + 0.2, 0.62 + v * 0.52, f + 0.03, k.mat('tile', T[i % 3])); } Q(k, dx - 1.45, 3.8, dx + 1.45, 4.1, f + 0.03, k.mat('tile', T[0])); arched(k, dx, 0, f, 1.55, 3.2, blue, tr); arched(k, dx, 0, f + 0.03, 0.8, 2, k.mat('wood', shade(blue.a, 0.65)));
    const sw = u * 0.42; arched(k, sx, 0.3, f, sw, 3.1, lit(k, 0xffa040, 0.12), tr, 9); for (let j = 0; j < 2; j++) goods(k, r, sx - sw * 0.4, sx + sw * 0.4, 0.8 + j * 0.55, f + 0.09, 0.42, [0xd03a3a, 0x2a8a8a, 0xe0b040, 0x8a3a8a, 0xe07a3a]); B(k, sx, 0, f + 0.6, sw * 0.95, 0.6, 0.9, wood); goods(k, r, sx - sw * 0.42, sx + sw * 0.42, 0.62, f + 1.06, 0.35, [0xe08a2a, 0xc0402a, 0x7a9a3a, 0xe0c050], 1); person(k, r, sx + 0.3, 0.3, f + 0.2, 1.7); for (let i = 0; i < 3; i++) lantern(k, sx + (i - 1) * sw * 0.32, 2.75 + (i % 2) * 0.2, f + 0.6, 0.27, [0xffb040, 0xff6a4a, 0x5ad0c0][i]); awning(k, sx, 3.75, f + 0.05, sw + 0.7, 1.7, 0.6, r.pick([0xa83a34, 0xc8883a, 0x2a6a7a]), 0xe8dcc0); k.light(sx, 2.3, f + 2, 0xffa850, 1.6, 13);
    for (let j = 0; j < n; j++) { const y = g + j * ch; if (j === 0 || r.chance(0.4)) { const bx = j ? dx : sx, on = r.chance(0.7); B(k, bx, y + 0.3, f + 0.45, 2.6, 2.2, 0.9, wood); Q(k, bx - 1.1, y + 0.7, bx + 1.1, y + 2.2, f + 0.93, on ? lit(k, 0xffb050, 0.12) : dark(k)); for (let i = 0; i <= 7; i++) Q(k, bx - 1.1 + i * 0.314 - 0.05, y + 0.7, bx - 1.1 + i * 0.314 + 0.05, y + 2.2, f + 0.96, wood); for (let i = 1; i < 4; i++) Q(k, bx - 1.1, y + 0.7 + i * 0.37, bx + 1.1, y + 0.78 + i * 0.37, f + 0.97, wood); k.frustum(bx, y - 0.4, f + 0.3, 1.2, 0.2, 2.6, 0.9, 0.7, wood); B(k, bx, y + 2.5, f + 0.5, 2.9, 0.16, 1.2, wood); }
      const list = j ? [-0.36, -0.12] : [s * 0.16, s * 0.36]; for (const q of list) { const on = r.chance(0.5); arched(k, q * u, y + 0.8, f, 0.8, 1.7, on ? lit(k, mixColor(k.pal.window, WARM, 0.5), 0.14) : dark(k), tr); if (r.chance(0.5)) for (let i = -1; i < 2; i++) Q(k, q * u + i * 0.2 - 0.03, y + 0.8, q * u + i * 0.2 + 0.03, y + 2.3, f + 0.09, iron(k)); } }
    B(k, 0, h, f - 0.2, u, 0.7, 0.4, wall); for (const q of [-1, 1]) B(k, q * (u / 2 - 0.2), h, 0, 0.4, 0.7, d, wall); for (let x = -u / 2 + 0.45; x < u / 2 - 0.2; x += 1.05) k.frustum(x, h + 0.7, f - 0.2, 0.7, 0.4, 0.15, 0.4, 0.55, wall); roofTop(k, u, d, h + 0.05, k.mat('matte', shade(c, 0.7))); if (r.chance(0.6)) { B(k, -s * u * 0.24, h, -1.5, 3, 2.3, 3, wall); k.glow(-s * u * 0.24, h + 1.5, 0.4, WARM, 1.1); } if (r.chance(0.5)) dish(k, s * u * 0.25, h + 0.3, f - 1, 1, iron(k, 0x9aa0b4)); if (r.chance(0.5)) washing(k, r, s * u * 0.05, s * u * 0.05 + 3.4, h + 2.1, 0, h);
  });
  pavement(k, r, o, w, f + 2, { n: 2, theme: 'road', keep: [] });
}

// --- West and East Africa --------------------------------------------------------
function townshop(k, o) {
  const { r } = o, d = 8.5, f = d / 2;
  const w = lot(k, o, 11.4, r.range(16, 18.5), 2, (W, i) => {
    const u = W - 0.5, two = r.chance(0.55), g = 3.7, h = two ? 7 : g, c = r.pick([[0x2a7a5a, 0xe8d8a0], [0x2a5aa0, 0xe8e0d0], [0xd89a2a, 0xc04a2a], [0xc0483a, 0xf0d8b0], [0x7a3a7a, 0xe0b8a0], [0x2a8a9a, 0xe0c070]]).map((q) => tint(k, q, 0.08)), low = k.mat('matte', c[0]), up = k.mat('matte', c[1]), tin = k.mat('metal', tint(k, r.pick([0x8a5a40, 0x7a8088, 0x9a4a34, 0x4a7088]), 0.12)), rib = k.mat('metal', shade(tin.a, 0.7)), wood = k.mat('wood', tint(k, 0x7a5a3c, 0.12));
    const cols = 2, holes = [[-u / 2 + 0.6, -0.5, 0.75, 2.6], [0.6, u / 2 - 0.6, 0.1, 2.6]], [t1, w1, t2, w2] = r.pick([['market', 'GROCER', 'barber', 'HAIR'], ['market', 'KIOSK', 'records', 'VINYL'], ['bakery', 'FOOD', 'market', 'CALLS'], ['antiques', 'ANTIQUES', 'market', 'BLESSED'], ['barber', 'CUTS', 'bakery', 'GOD IS GOOD']]);
    flank(k, u, d, 0, h, up); wallWith(k, -u / 2, u / 2, 0, g, f, holes, up); if (two) Q(k, -u / 2, g, u / 2, h, f, up); Q(k, -u / 2, 0, holes[0][0], 1.1, f + 0.03, low); Q(k, holes[0][0], 0, holes[0][1], 0.75, f + 0.03, low); Q(k, holes[0][1], 0, holes[1][0], 1.1, f + 0.03, low); Q(k, holes[1][1], 0, u / 2, 1.1, f + 0.03, low);
    holes.forEach(([a, b], q) => { shop(k, r, a, b, 2.6, f, q ? t2 : t1, q ? 0xffe0b0 : 0xc8f0d8); Q(k, a, 2.72, b, 3.5, f + 0.05, low); sign(k, q ? w2 : w1, (a + b) / 2, 2.82, f + 0.08, (b - a) * 0.92, 0.6, lit(k, c[1], 0.12)); k.poly([[a, 2.6, f + 0.1], [a, 3.05, f + 1.1], [b, 3.05, f + 1.1], [b, 2.6, f + 0.1]].reverse(), wood); const bx = (a + b) / 2; k.glow(bx, 2.45, f + 0.5, 0xf0f4d8, 1.3); });
    k.light(-u * 0.2, 2.3, f + 2, 0xffd890, 1.7, 14);
    if (two) { slab(k, 0, g + 0.1, f + 0.7, u, 0.22, 1.4, up); for (let q = -u / 2 + 0.3; q < u / 2 - 0.2; q += 0.62) { B(k, q, g + 0.32, f + 1.32, 0.36, 0.7, 0.12, low); } Q(k, -u / 2, g + 1.02, u / 2, g + 1.16, f + 1.4, up); for (const q of [-1, 0, 1]) B(k, q * (u / 2 - 0.2), 0, f + 1.25, 0.24, h, 0.24, up); for (const q of [-0.3, 0.05, 0.33]) { if (q > 0 && q < 0.1) door(k, q * u, f, wood, { step: g + 0.3, h: 2.1, w: 0.95 }); else shuttered(k, r, q * u, g + 1, f, 1.1, 1.35, low, wood, { on: r.chance(0.55) }); } if (r.chance(0.6)) washing(k, r, -u * 0.42, 0, g + 2.6, f + 1.15); if (r.chance(0.5)) person(k, r, u * 0.2, g + 0.3, f + 0.8, 1.7); }
    // Corrugated roof, held by a few stones, with a tank or an aerial on it.
    const out = two ? 1.9 : 2.3, y1 = h + 1.7; k.poly([[-u / 2 - 0.4, h - 0.1, f + out], [u / 2 + 0.4, h - 0.1, f + out], [u / 2 + 0.4, y1, 0], [-u / 2 - 0.4, y1, 0]], tin); k.poly([[u / 2 + 0.4, h + 0.1, -f - 0.4], [-u / 2 - 0.4, h + 0.1, -f - 0.4], [-u / 2 - 0.4, y1, 0], [u / 2 + 0.4, y1, 0]], tin); for (const s of [-1, 1]) k.poly([[(s * u) / 2, h, f], [(s * u) / 2, h, -f], [(s * u) / 2, y1, 0]], up); for (let q = -u / 2; q <= u / 2; q += 0.75) k.poly([[q - 0.08, h - 0.07, f + out], [q + 0.08, h - 0.07, f + out], [q + 0.08, y1 + 0.03, 0], [q - 0.08, y1 + 0.03, 0]], rib); if (!two) for (const q of [-1, 0, 1]) k.strut([q * (u / 2 - 0.2), 0, f + out - 0.2], [q * (u / 2 - 0.2), h + 0.05, f + out - 0.2], 0.09, wood, 4);
    if (r.chance(0.45)) { B(k, u * 0.3, h + 0.6, -1.8, 2, 1.5, 2, iron(k, 0x3a3e4a)); k.cyl(u * 0.3, h + 2.1, -1.8, 0.9, 0.9, 1.5, 10, k.mat('matte', 0x15161c)); } else aerial(k, -u * 0.3, h + 1.2, -0.5, 2.8, iron(k, 0x6a7080));
    for (let q = 0; q < 3; q++) if (r.chance(0.7)) B(k, holes[0][0] + 0.6 + q * 0.95, 0, f + 1.1, 0.8, 0.45, 0.6, k.mat('wood', r.pick([0xb0402a, 0x2a6aa0, 0xd0a030]))); person(k, r, u * 0.18, 0, f + 1.5, 1.7, { sit: true });
  });
  pavement(k, r, o, w, f + 2.6, { n: 1, theme: 'road' });
}

// --- India -------------------------------------------------------------------------
function bazaarhouse(k, o) {
  const { r } = o, d = 9, f = d / 2, inks = [0xd03a3a, 0xf0c030, 0x2a6ac0, 0x2a8a5a, 0xe07a2a, 0xf0f0e8];
  const w = lot(k, o, 11.4, r.range(16.5, 18.5), 2, (W) => {
    const u = W - 0.05, n = r.int(2, 3), g = 3.6, ch = 2.9, h = g + n * ch, c = tint(k, r.pick([0x4aa8a0, 0xe0907a, 0xe8b050, 0x7a9ac8, 0xd87a90, 0xd8d0a8, 0x8ab080]), 0.1), wall = k.mat('matte', c), tr = paint(k, r.pick([0xf0e4c8, 0xd8f0e8, 0xf0c8a0]), 0.1), im = iron(k, 0x2a3040), cols = 3, cw = u / cols, holes = [0, 1, 2].map((i) => [-u / 2 + i * cw + 0.25, -u / 2 + (i + 1) * cw - 0.25, 0.4, 2.45]);
    flank(k, u, d, 0, h, wall); wallWith(k, -u / 2, u / 2, 0, g, f, holes, wall); Q(k, -u / 2, g, u / 2, h, f, wall);
    const words = ['CAFE', 'GROCER', 'CURIOS', 'BAKERY', 'PAWN', 'CLOCKS', 'BOOKS', 'STD PHONE', 'FLOWERS', 'HAIR', 'RADIO']; holes.forEach(([a, b], i) => { const x = (a + b) / 2, open = r.chance(0.8), bg = r.pick(inks), ink = bg === 0xf0f0e8 || bg === 0xf0c030 ? 0x8a1f24 : 0xf8f0d0; if (open) { room(k, x, 0.4, f - 0.05, b - a, 2.05, 1.6, r.pick([0xffc878, 0xe8f0d0, 0xffb060])); for (let j = 0; j < 3; j++) goods(k, r, a + 0.1, b - 0.1, 0.7 + j * 0.55, f - 1.5, 0.42, inks); if (r.chance(0.7)) person(k, r, x, 0.4, f - 1, 1.65, { flat: true }); B(k, x, 0, f + 0.35, b - a, 0.55, 0.6, k.mat('wood', 0x7a5a3a)); goods(k, r, a + 0.1, b - 0.1, 0.56, f + 0.66, 0.3, [0xe08a2a, 0xc0402a, 0x7a9a3a, 0xe0c050], 1); } else { Q(k, a, 0.4, b, 2.45, f - 0.05, k.mat('metal', 0x59707a)); for (let y = 0.6; y < 2.4; y += 0.3) Q(k, a, y, b, y + 0.06, f - 0.02, k.mat('metal', 0x3a4a54)); } slab(k, x, 2.5, f + 0.12, b - a + 0.4, 0.95, 0.2, k.mat('matte', tint(k, bg, 0.05))); sign(k, words.splice(r.int(0, words.length - 1), 1)[0], x, 2.68, f + 0.24, (b - a) * 0.95, 0.6, lit(k, ink, 0.12)); });
    k.light(0, 2.3, f + 2, 0xffc070, 1.7, 14); if (r.chance(0.6)) awning(k, 0, 2.5, f + 0.2, u - 0.3, 1.7, 0.6, r.pick([0x2a6a9a, 0xc86a2a, 0x3a7a4a]), 0xe0d8c0);
    for (let j = 0; j < n; j++) {
      const y = g + j * ch, deep = r.chance(0.75); if (deep) { slab(k, 0, y, f + 0.55, u - 0.4, 0.18, 1.1, tr); for (let q = -u / 2 + 0.4; q < u / 2 - 0.3; q += 0.55) k.poly([[q - 0.17, y + 0.2, f + 1.08], [q + 0.17, y + 0.2, f + 1.08], [q + 0.1, y + 0.55, f + 1.08], [q + 0.17, y + 0.9, f + 1.08], [q - 0.17, y + 0.9, f + 1.08], [q - 0.1, y + 0.55, f + 1.08]], j % 2 ? tr : im); Q(k, -u / 2 + 0.2, y + 0.9, u / 2 - 0.2, y + 1.02, f + 1.1, tr); }
      for (let i = 0; i < cols; i++) { const x = -u / 2 + (i + 0.5) * cw, on = r.chance(0.5); arched(k, x, y + (deep ? 0.2 : 0.7), f, 1.05, deep ? 2.25 : 1.7, on ? lit(k, r.pick([0xffc878, 0xd8f0d8, 0xffa860]), 0.1) : dark(k), tr); Q(k, x - 0.04, y + 0.3, x + 0.04, y + 2, f + 0.09, k.mat('wood', 0x3a5a50)); if (r.chance(0.2) && !deep) { B(k, x, y + 0.1, f + 0.3, 0.9, 0.6, 0.5, im); } }
      if (deep && r.chance(0.55)) for (let q = 0; q < r.int(1, 3); q++) { const x = r.range(-u * 0.4, u * 0.3); Q(k, x, y + 0.05, x + 0.9, y + 1.05, f + 1.14, k.mat('cloth', r.pick(inks), r.pick(inks), 0.06, 0.2, 0.7)); }
    }
    if (r.chance(0.7)) { const y = g + ch * r.int(1, n - 1) - 0.1, bg = r.pick(inks.slice(0, 5)); for (const s of [-1, 1]) B(k, s * u * 0.3, y - 0.05, f + 0.6, 0.14, 0.14, 1.2, im); slab(k, 0, y - 0.45, f + 1.22, u * 0.72, 0.95, 0.12, k.mat('matte', tint(k, bg, 0.05))); sign(k, r.pick(['HOTEL', 'CINEMA', 'TAILOR', 'SILK HOUSE', 'MUSIC', 'TOURS']), 0, y - 0.28, f + 1.3, u * 0.66, 0.62, lit(k, bg === 0xf0c030 ? 0x7a1f24 : 0xf8f0d0, 0.15)); }
    B(k, 0, h - 0.05, f + 0.15, u + 0.1, 0.25, 0.6, tr); B(k, 0, h + 0.2, f - 0.15, u, 0.75, 0.3, wall); roofTop(k, u, d, h + 0.1, k.mat('matte', shade(c, 0.6))); const s = r.sign(); if (r.chance(0.5)) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(k, s * u * 0.27 + a * 0.95, h + 0.1, f - 1.8 + b * 0.95, 0.22, 2, 0.22, tr); B(k, s * u * 0.27, h + 2.1, f - 1.8, 2.5, 0.2, 2.5, tr); k.dome(s * u * 0.27, h + 2.3, f - 1.8, 1.1, wall, { n: 10, ry: 1.3 }); k.strut([s * u * 0.27, h + 3.5, f - 1.8], [s * u * 0.27, h + 4.3, f - 1.8], 0.05, k.mat('gold', 0xd0a050), 3); k.glow(s * u * 0.27, h + 1.4, f - 1.4, WARM, 1.3); }
    k.cyl(-s * u * 0.25, h + 0.1, -0.8, 0.95, 0.85, 1.8, 9, k.mat('matte', 0x15161c)); if (r.chance(0.5)) washing(k, r, -s * u * 0.25 - 1.6, -s * u * 0.25 + 1.8, h + 2, f - 1.6, h);
    if (r.chance(0.5)) { wire(k, [-u * 0.48, h - 0.3, f + 0.5], [u * 0.48, h - 0.3, f + 0.5], 1.1, im, 6); for (const q of [-1, 1]) k.strut([q * u * 0.48, h - 0.3, f - 0.1], [q * u * 0.48, h - 0.3, f + 0.55], 0.05, im, 3); for (let i = 0; i < 14; i++) { const t = i / 13, x = (t - 0.5) * u * 0.96, y = h - 0.3 - 1.1 * 4 * t * (1 - t); Q(k, x - 0.08, y - 0.08, x + 0.08, y + 0.08, f + 0.5, lit(k, r.pick([0xffc040, 0xff5a7a, 0x5ae0a0, 0x5aa0ff]), 0.7)); if (i % 3 === 0) k.glow(x, y, f + 0.6, 0xffc060, 0.5); } }
  });
  pavement(k, r, o, w, f + 1.7, { n: 1, theme: 'road' });
}

// --- The Balkans, Russia, the countries between --------------------------------------
function balkanhouse(k, o) {
  const { r } = o, d = 9.5, f = d / 2, w = o.narrow ? 11.6 : r.range(15.5, 18), g = 4.2, n = r.int(2, 3), ch = 3.3, h = g + n * ch, c = tint(k, r.pick([0xe0b860, 0x8ab0a0, 0xd8948a, 0xa8b8c8, 0xd8c8a0, 0xb8a0b8]), 0.12), wall = k.mat('matte', c), tr = paint(k, 0xece4d4, 0.12), base = k.mat('stone', tint(k, shade(c, 0.62), 0.1)), tin = k.mat('metal', tint(k, r.pick([0x3a6a5a, 0x6a4038, 0x4a5a66]), 0.14)), cols = Math.max(4, Math.round(w / 2.9)), cw = w / cols, gx = r.int(0, cols - 1), wood = k.mat('wood', r.pick([0x4a3024, 0x2a4a44, 0x5a2a2a]));
  flank(k, w, d, 0, h, wall); Q(k, -w / 2, g, w / 2, h, f, wall); const X = (i) => -w / 2 + (i + 0.5) * cw, s = gx < cols / 2 ? 1 : -1, a = s > 0 ? X(gx) + cw * 0.62 : -w / 2 + 0.5, b = s > 0 ? w / 2 - 0.5 : X(gx) - cw * 0.62; wallWith(k, -w / 2, w / 2, 0, g, f, [[a, b, 0.5, 2.8]], base);
  const [trade, word] = r.pick([['bakery', 'TAVERN'], ['bakery', 'BAKERY'], ['books', 'BOOKS'], ['market', 'GROCER'], ['flowers', 'FLOWERS']]); store(k, r, a, b, 2.8, f, { trade, word, wood, cloth: r.chance(0.35) ? 0x7a2a2a : null });
  // Gate to the yard with a lamp inside.
  arched(k, X(gx), 0, f, cw * 0.78, 3.6, k.mat('matte', 0x120f16), tr); k.glow(X(gx), 2.4, f + 0.2, 0xffb050, 1.6, 'candle'); Q(k, X(gx) - 0.5, 0, X(gx) + 0.5, 1.9, f + 0.08, lit(k, 0x5a3418, 0)); k.light((a + b) / 2, 2.4, f + 2, WARM, 1.4, 14); B(k, 0, g - 0.2, f + 0.08, w + 0.2, 0.32, 0.4, tr);
  for (let i = 0; i <= cols; i += cols % 2 ? cols : cols / 2) { const x = -w / 2 + i * cw + (i ? (i === cols ? -0.3 : 0) : 0.3); Q(k, x - 0.3, g, x + 0.3, h, f + 0.05, tr); B(k, x, h - 0.7, f + 0.1, 0.9, 0.45, 0.3, tr); }
  for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) { const x = X(i), y = g + j * ch; pane(k, r, x, y + 0.65, f, 1.05, 1.95, tr, { on: r.chance(0.4) }); if (j === 0) k.poly([[x - 0.85, y + 2.72, f + 0.12], [x + 0.85, y + 2.72, f + 0.12], [x, y + 3.15, f + 0.12]], tr); else B(k, x, y + 2.72, f + 0.06, 1.5, 0.18, 0.2, tr); if (r.chance(0.13)) Q(k, x - 0.9 + r() * 0.6, y - 0.1, x + 0.3 + r() * 0.6, y + 0.45, f + 0.02, k.mat('brick', 0x8a5040)); }
  const bx = X(Math.min(cols - 1, Math.max(0, r.int(1, cols - 2)))); slab(k, bx, g + ch, f + 0.55, 2.6, 0.18, 1.1, tr); rail(k, bx, g + ch + 0.18, f + 1.08, 2.5, 0.9, iron(k), 0.36);
  cornice(k, h - 0.1, f, w, d, tr, false); k.hip(0, h + 0.5, 0, w, 2.3, d, tin, 0.3, 0.55); const t = r.sign(), tx = t * (w / 2 - 1.7); if (r.chance(0.6)) { k.cyl(tx, h + 0.4, f - 1.7, 1.6, 1.6, 1.9, 8, wall); pane(k, r, tx, h + 0.75, f - 0.1, 0.8, 1.1, tr, { sill: false }); if (r.chance(0.5)) k.lathe(tx, h + 2.3, f - 1.7, [[1.8, 0], [1.9, 0.5], [1.5, 1.3], [0.6, 2], [0.12, 2.9], [0.02, 3.6]], 9, tin); else k.cone(tx, h + 2.3, f - 1.7, 1.95, 3.2, 8, tin); } B(k, -t * w * 0.25, h + 0.9, -1, 1, 2.4, 1, k.mat('brick', 0x7a4a3c)); if (r.chance(0.5)) smoke(k, -t * w * 0.25, h + 3.4, -1);
  pavement(k, r, o, w, f + 1.8, { n: 2, theme: 'calm' });
}

function izba(k, o) {
  const { r } = o, w = r.range(9, 11), d = 9, f = d / 2, h = 3.7, log = tint(k, r.pick([0x7a5236, 0x5a4434, 0x8a6a48]), 0.12), wall = k.mat('wood', log, shade(log, 0.7)), tr = paint(k, r.pick([0x4a8ac0, 0xe8e8e0, 0x4a9a80]), 0.1), white = paint(k, 0xece8dc, 0.1), roof = k.mat('wood', tint(k, r.pick([0x4a4a50, 0x5a3a34, 0x3a4a48]), 0.12));
  k.box(0, 0, 0, w, 0.6, d, k.mat('stone', 0x5a5658)); for (let j = 0; j < 6; j++) { const y = 0.6 + j * 0.52; B(k, 0, y, 0, w, 0.52, d, wall); for (const s of [-1, 1]) k.strut([s * (w / 2 - 0.3), y + 0.26, f - 0.2], [s * (w / 2 - 0.3), y + 0.26, f + 0.45], 0.22, wall, 6); Q(k, -w / 2, y, w / 2, y + 0.07, f + 0.02, k.mat('wood', shade(log, 0.55))); }
  k.extrude([[-w / 2 - 0.6, h], [w / 2 + 0.6, h], [0, h + 4.6]], -f - 0.3, f + 0.5, k.mat('wood', shade(log, 1.12)), roof); for (const s of [-1, 1]) { k.strut([s * (w / 2 + 0.8), h - 0.2, f + 0.6], [0, h + 4.8, f + 0.6], 0.2, tr, 4); for (let i = 1; i < 7; i++) { const t = i / 7, x = s * (w / 2 + 0.7) * (1 - t); Q(k, x - 0.14, h - 0.5 + 4.9 * t, x + 0.14, h + 4.9 * t, f + 0.62, white); } }
  for (const q of [-0.3, 0, 0.3]) { const x = q * w, on = r.chance(0.75); Q(k, x - 0.85, 1.35, x + 0.85, 3.2, f + 0.05, tr); pane(k, r, x, 1.55, f + 0.04, 0.95, 1.35, white, { on, sill: false }); k.poly([[x - 0.95, 3.15, f + 0.1], [x + 0.95, 3.15, f + 0.1], [x, 3.75, f + 0.1]], white); for (let i = 0; i < 4; i++) disc(k, x - 0.6 + i * 0.4, 1.3, f + 0.08, 0.16, 5, white); }
  pane(k, r, 0, h + 1, f + 0.5, 0.9, 1.1, tr, { on: r.chance(0.6) }); B(k, w * 0.2, h + 1.6, -1.4, 0.95, 4, 0.95, k.mat('brick', 0x9a5a44)); smoke(k, w * 0.2, h + 5.6, -1.4); k.light(0, 2.4, f + 2.6, WARM, 1.5, 13);
  const p = k.mat('wood', tint(k, 0x6a5a4c, 0.15)); for (let x = -w * 0.8; x < w * 0.8; x += 0.62) if (Math.abs(x) > 0.9) Q(k, x, -0.2, x + 0.34, 1.05 + 0.1 * Math.sin(x * 9), f + 3.4, p); Q(k, -w * 0.8, 0.65, -0.9, 0.77, f + 3.42, p); Q(k, 0.9, 0.65, w * 0.8, 0.77, f + 3.42, p);
}

// --- Japan -------------------------------------------------------------------------------
function machiya(k, o) {
  const { r } = o, d = 9, f = d / 2;
  const w = lot(k, o, 11.4, r.range(15.5, 18), 2, (W) => {
    const u = W - 0.2, g = 3.3, h = 5.9 + r.range(0, 0.6), wc = tint(k, r.pick([0x4a3428, 0x5a4030, 0x3a2e2a]), 0.08), wood = k.mat('wood', wc), wall = paint(k, r.pick([0xc8bca4, 0xb8a888, 0x8a8478])), tile = k.mat('tile', tint(k, 0x3c4456, 0.12), 0x20242e), warm = lit(k, 0xffb860, 0.12), s = r.sign(), dx = s * u * 0.26, red = r.pick([0xb03a34, 0x2a4a7a, 0x7a5a2a, 0x3a5a4a]);
    flank(k, u, d, 0, h, wood); Q(k, -u / 2, 0, u / 2, g, f, wood); Q(k, -u / 2, g, u / 2, h, f, wall);
    const lx = -s * u * 0.2, lw = u * 0.5; Q(k, lx - lw / 2, 0.7, lx + lw / 2, 2.5, f + 0.04, warm); for (let x = lx - lw / 2; x <= lx + lw / 2 + 0.01; x += 0.26) Q(k, x - 0.06, 0.6, x + 0.06, 2.6, f + 0.08, wood); Q(k, dx - 1.2, 0, dx + 1.2, 2.5, f + 0.04, lit(k, 0xffa850, 0.05), warm); for (const q of [-1.2, 0, 1.2]) Q(k, dx + q - 0.07, 0, dx + q + 0.07, 2.5, f + 0.07, wood);
    for (let i = 0; i < 4; i++) { const x = dx - 1.15 + i * 0.58; k.poly([[x, 1.75, f + 0.4], [x + 0.54, 1.75, f + 0.4], [x + 0.54, 2.6, f + 0.35], [x, 2.6, f + 0.35]], k.mat('cloth', red, red, 0.1, 0.25)); disc(k, x + 0.27, 2.15, f + 0.43, 0.14, 7, lit(k, CREAM, 0.05)); } lantern(k, dx + s * 1.65, 2.6, f + 0.75, 0.42, 0xff7a3a); if (r.chance(0.6)) lantern(k, dx - s * 1.65, 2.6, f + 0.75, 0.42, 0xffc070); k.light(dx, 2, f + 2, 0xffa850, 1.5, 12);
    k.poly([[-u / 2 - 0.1, g - 0.3, f + 1.4], [u / 2 + 0.1, g - 0.3, f + 1.4], [u / 2 + 0.1, g + 0.55, f], [-u / 2 - 0.1, g + 0.55, f]], tile); Q(k, -u / 2 - 0.1, g - 0.45, u / 2 + 0.1, g - 0.28, f + 1.4, wood);
    const on = r.chance(0.6); for (const q of [-0.25, 0.25]) { Q(k, q * u - u * 0.19, g + 1, q * u + u * 0.19, g + 2.1, f + 0.04, on ? warm : dark(k)); for (let x = -u * 0.19; x <= u * 0.19 + 0.01; x += 0.34) Q(k, q * u + x - 0.06, g + 0.95, q * u + x + 0.06, g + 2.15, f + 0.07, wood); }
    k.gable(0, h, 0, u, 2.3, d, tile, 0.55, wall); Q(k, -u / 2 - 0.5, h - 0.36, u / 2 + 0.5, h - 0.16, f + 0.56, wood); B(k, 0, h + 2.2, 0, u + 1, 0.3, 0.5, tile);
  });
  pavement(k, r, o, w, f + 1.7, { n: 2, theme: 'tokyo' });
}

// --- A small town in America ---------------------------------------------------------------
function mainstreet(k, o) {
  const { r } = o, d = 9.5, f = d / 2, n = o.narrow ? 2 : 3, u = o.narrow ? 5.8 : 5.9;
  for (let i = 0; i < n; i++) {
    k.push(); k.translate((i - (n - 1) / 2) * u, 0, 0); const W = u - 0.04, two = r.chance(0.62), h = two ? 7.4 : 4.6, brick = r.chance(0.65), c = tint(k, brick ? r.pick([0x8a4a38, 0x9a6a4a, 0x7a4038, 0xb08a60]) : r.pick([0xd8d0bc, 0x8aa0a0, 0xc8b080, 0x9a5a48, 0x7a9a80]), 0.12), wall = brick ? k.mat('brick', c, shade(c, 0.7)) : k.mat('wood', c, shade(c, 0.8)), tr = paint(k, 0xe0d8c4), wood = k.mat('wood', r.pick([0x2a4a40, 0x5a2a28, 0x2a3a5a, 0x3a302a])), s = r.sign(), dx = s * W * 0.3, a = s > 0 ? -W / 2 + 0.35 : dx + 0.75, b = s > 0 ? dx - 0.75 : W / 2 - 0.35;
    flank(k, W, d, 0, h, wall); wallWith(k, -W / 2, W / 2, 0, 3.4, f, [[a, b, 0.5, 2.6]], wood); Q(k, -W / 2, 3.4, W / 2, h, f, wall); roofTop(k, W, d, h, k.mat('matte', 0x2a2c3a));
    const [trade, word] = r.pick([['market', 'HARDWARE'], ['market', 'DRUGS'], ['barber', 'BARBER'], ['books', 'BOOKS'], ['bakery', 'CAFE'], ['market', 'FEED'], ['records', 'RECORDS'], ['bakery', 'DONUTS'], ['antiques', 'PAWN'], ['market', 'GENERAL']]), open = r.chance(0.65); if (open) { shop(k, r, a, b, 2.6, f, trade, r.pick([0xffb868, 0xffd8a0])); k.light((a + b) / 2, 2.3, f + 2, WARM, 1.2, 12); } else Q(k, a, 0.5, b, 2.6, f - 0.08, dark(k)); mullions(k, a, b, 0.5, 2.6, f + 0.02, 2, wood); door(k, dx, f, k.mat('wood', shade(wood.a, 1.3)), { glass: open ? WARM : 0, w: 1 });
    if (r.chance(0.6)) awning(k, 0, 2.95, f + 0.05, W - 0.2, 1.7, 0.75, r.pick([0xa03a3a, 0x2f5a4a, 0x2f4a7a, 0xb08030]), 0xe8e0d0); else { slab(k, 0, 2.75, f + 0.85, W, 0.2, 1.7, tr); k.strut([-W / 2 + 0.2, 4.3, f], [-W / 2 + 0.2, 2.95, f + 1.6], 0.03, iron(k), 3); k.strut([W / 2 - 0.2, 4.3, f], [W / 2 - 0.2, 2.95, f + 1.6], 0.03, iron(k), 3); }
    if (two) { for (const q of [-0.3, 0, 0.3]) { const y = 4.25; if (brick) { const on = r.chance(0.35); arched(k, q * W, y, f, 0.95, 2, on ? lit(k, mixColor(k.pal.window, WARM, 0.5), 0.1) : dark(k), tr); Q(k, q * W - 0.5, y + 0.95, q * W + 0.5, y + 1.05, f + 0.09, tr); } else pane(k, r, q * W, y, f, 0.9, 1.6, tr, { on: r.chance(0.35) }); } Q(k, -W / 2 + 0.3, 3.4, W / 2 - 0.3, 4.05, f + 0.03, tr); sign(k, word, 0, 3.48, f + 0.06, W * 0.85, 0.5, k.mat('matte', shade(c, 0.35))); } else { B(k, 0, h, f - 0.15, W, 1.5, 0.3, wall); sign(k, word, 0, 3.75, f + 0.05, W * 0.86, 0.8, lit(k, CREAM, 0.12)); }
    const top = two ? h : h + 1.5; B(k, 0, top - 0.1, f + 0.1, W + 0.1, 0.3, 0.7, tr); if (two) for (let q = -W / 2 + 0.3; q < W / 2; q += 0.75) B(k, q, top - 0.5, f + 0.1, 0.25, 0.42, 0.3, tr); if (r.chance(0.35)) k.poly([[-1.3, top + 0.2, f + 0.2], [1.3, top + 0.2, f + 0.2], [0, top + 1.1, f + 0.2]], tr); if (r.chance(0.4)) { B(k, W * 0.2, h, -1.5, 1.2, 1.7, 1.2, wall); }
    k.pop();
  }
  if (r.chance(0.35)) { const x = r.sign() * u * n * 0.4; k.cyl(x, 0, f + 2.2, 0.2, 0.14, 3.6, 7, iron(k, 0x24403a)); k.sphere(x, 4.1, f + 2.2, 0.62, iron(k, 0x24403a), { n: 9, rows: 6, rz: 0.3 }); disc(k, x, 4.1, f + 2.52, 0.48, 11, lit(k, 0xfff0d0, 0.6)); k.glow(x, 4.1, f + 2.8, 0xfff0d0, 1.4); }
  pavement(k, r, o, u * n, f + 1.9, { n: 2 });
}

// --- Far roofs ----------------------------------------------------------------------------
// What closes the view behind the first row. roof: f flat, g gabled, h hipped, m mansard, t tin; mark: what rises above them.
const FAR = {
  america: { wall: [0x7a5a4c, 0x6a5a5c, 0x5a5a66], roof: 'fffg', h: [7, 15], mark: ['tank', 'spire'] }, britain: { wall: [0x7a4a3c, 0x6a4a40, 0x5c5658], roof: 'gggf', tile: 0x434a5c, h: [7, 12], mark: ['spire', 'stack', 'block'] },
  northeurope: { wall: [0x9a7a5a, 0x8a5a4a, 0x7a808a, 0xa09070], roof: 'gghf', tile: 0x7a4234, h: [9, 16], mark: ['spire', 'spire', 'stack'] }, france: { wall: [0xb8a88a, 0xa89a80, 0xb0a490], roof: 'mmmh', tile: 0x4e5a70, h: [13, 18], mark: ['dome', 'spire'] },
  mediterranean: { wall: [0xc08a5a, 0xb0704c, 0xc8b088], roof: 'hhhf', tile: 0xa0583a, h: [8, 15], mark: ['campanile', 'dome'] }, easteurope: { wall: [0xb89a68, 0x8a9a90, 0xa88078, 0x9a9890], roof: 'hhgf', tile: 0x6a4038, h: [9, 15], mark: ['onion', 'block', 'onion'] },
  latin: { wall: [0xc07a50, 0x4a9088, 0xc8a050, 0xb86a6a], roof: 'ffhh', tile: 0xa0583a, h: [5, 11], mark: ['campanile', 'dome'] }, caribbean: { wall: [0x5a9a98, 0xc88890, 0xc8a860, 0x6a88b0], roof: 'ffhh', tile: 0x9a5a40, h: [5, 11], mark: ['palm', 'dome', 'palm'] },
  africa: { wall: [0xb08a60, 0x9a7050, 0xb0a080, 0x7a8a80], roof: 'ttff', tile: 0x7a5a48, h: [4, 10], mark: ['mast', 'palm', 'mast', 'palm', 'minaret'] }, arabia: { wall: [0xc0a47c, 0xb08a68, 0xc8b898], roof: 'fffh', tile: 0x9a5640, h: [7, 14], mark: ['minaret', 'mosque', 'minaret'] },
  india: { wall: [0xb08870, 0x5a9088, 0xc09a58, 0x9a8078], roof: 'ffff', h: [8, 16], mark: ['shikhara', 'mast', 'shikhara', 'minaret'] }, eastasia: { wall: [0x7a7670, 0x6a6a78, 0x8a7a6a], roof: 'ffgg', tile: 0x3c4456, h: [6, 14], mark: ['mast', 'block'] },
  anywhere: { wall: [0x6a5a5c, 0x7a6a5c, 0x5a6070], roof: 'gfhf', tile: 0x5a4640, h: [8, 17], mark: ['spire', 'stack', 'block'] },
};
function roofscape(k, o) {
  const { r } = o, S = FAR[k.region] || FAR.anywhere; let x = -13;
  while (x < 12) {
    const w = r.range(7, 12), h = r.range(...S.h), d = 8, c = tint(k, r.pick(S.wall), 0.34), wall = k.mat('cozy', c, k.pal.window, r.range(0.12, 0.42)), roof = S.roof[r.int(0, 3)], X = x + w / 2, Z = r.range(-3, 3), f = Z + d / 2; x += w * r.range(0.86, 1.02);
    B(k, X, 0, Z, w, h, d, wall, k.mat('matte', shade(c, 0.7))); const tile = k.mat('tile', tint(k, S.tile || 0x5a4a44, 0.32));
    if (roof === 'g') k.gable(X, h, Z, w, 3.2, d, tile, 0.3, wall); else if (roof === 'h') k.hip(X, h, Z, w, 2.2, d, tile, 0.4, 0.5); else if (roof === 'm') k.frustum(X, h, Z, w, d, w - 2, d - 3, 3.2, tile); else if (roof === 't') k.poly([[X - w / 2 - 0.4, h, f + 0.8], [X + w / 2 + 0.4, h, f + 0.8], [X + w / 2 + 0.4, h + 1.6, Z - d / 2], [X - w / 2 - 0.4, h + 1.6, Z - d / 2]], tile); else if (r.chance(0.5)) B(k, X + r.range(-2, 2), h, Z, 2.6, 1.8, 2.6, k.mat('matte', c));
    if (roof !== 'f' && roof !== 't' && r.chance(0.6)) B(k, X + w * 0.25, h + 1, Z, 0.9, 3, 0.9, k.mat('matte', shade(c, 0.8)));
  }
  if (r.chance(0.34)) MARKS[r.pick(S.mark)](k, r, r.range(-5, 5), tint(k, r.pick(S.wall), 0.3), S);
}
const point = (k, x, y, z) => k.strut([x, y, z], [x, y + 1.8, z], 0.09, k.mat('gold', 0xc8a050), 3);
const MARKS = {
  spire(k, r, x, c, S) { const h = r.range(15, 21), m = k.mat('stone', c); B(k, x, 0, 5, 5, h, 5, m); k.cone(x, h, 5, 3.6, r.range(8, 13), 6, k.mat('tile', tint(k, S.tile || 0x3f4656, 0.3))); disc(k, x, h - 2.4, 7.6, 1, 10, lit(k, k.pal.window, 0.2)); },
  campanile(k, r, x, c) { const h = r.range(18, 24), m = k.mat('brick', c, shade(c, 0.8)); B(k, x, 0, 5, 4.6, h, 4.6, m); B(k, x, h, 5, 5.2, 0.5, 5.2, m); for (const s of [-1, 1]) for (const q of [-1, 1]) B(k, x + s * 1.9, h + 0.5, 5 + q * 1.9, 0.7, 3, 0.7, m); k.glow(x, h + 1.8, 5.4, WARM, 2.4); k.hip(x, h + 3.5, 5, 4.6, 2.2, 4.6, k.mat('tile', tint(k, 0xa0583a, 0.3)), 0.3, 0.05); },
  dome(k, r, x, c) { const h = r.range(9, 12), m = k.mat('stone', c); B(k, x, 0, 4, 11, h, 9, k.mat('cozy', c, k.pal.window, 0.25), m); B(k, x, h - 0.2, 4, 11.8, 0.6, 9.8, m); k.cyl(x, h, 4, 4.4, 4.4, 3.4, 14, m); for (let i = 0; i < 5; i++) Q(k, x - 3 + i * 1.5 - 0.3, h + 0.7, x - 3 + i * 1.5 + 0.3, h + 2.7, 8.5, lit(k, k.pal.window, 0.15)); k.dome(x, h + 3.4, 4, 4.6, k.mat('metal', tint(k, 0x6a8a88, 0.3)), { n: 14, ry: 5.2 }); k.cyl(x, h + 8.4, 4, 0.8, 0.7, 1.6, 7, m); k.cone(x, h + 10, 4, 0.9, 2, 7, m); },
  minaret(k, r, x, c) { const h = r.range(22, 29), m = k.mat('stone', shade(c, 1.15)); k.cyl(x, 0, 5, 1.5, 1.2, h, 9, m); for (const q of [0.66, 0.9]) { k.cyl(x, h * q, 5, 1.3, 2, 0.8, 10, m); k.glow(x, h * q + 1.2, 6.4, 0xffd890, 1.8); } k.cone(x, h, 5, 1.4, 5.5, 9, k.mat('metal', tint(k, 0x4a6068, 0.25))); point(k, x, h + 5.2, 5); },
  mosque(k, r, x, c) { const m = k.mat('stone', shade(c, 1.1)), lead = k.mat('metal', tint(k, 0x66808a, 0.25)); B(k, x, 0, 4, 14, 7, 10, m); k.cyl(x, 7, 4, 5, 5, 1.8, 14, m); k.dome(x, 8.8, 4, 5, lead, { n: 14, ry: 4.6 }); for (const s of [-1, 1]) k.dome(x + s * 5, 7, 5, 2.2, lead, { n: 9 }); point(k, x, 13.2, 4); for (let i = 0; i < 6; i++) Q(k, x - 5 + i * 2 - 0.4, 2.4, x - 5 + i * 2 + 0.4, 5, 9.05, lit(k, 0xffc870, 0.2)); k.push(); k.translate(8.5, 0, 0); MARKS.minaret(k, r, x, c); k.pop(); },
  onion(k, r, x, c) { const h = r.range(12, 16), m = k.mat('matte', mixColor(c, 0xe8e4d8, 0.4)), gold = k.mat('gold', tint(k, r.pick([0xd0a040, 0x3a8a6a, 0x3a62a0]), 0.15)); B(k, x, 0, 4, 9, h - 4, 8, k.mat('cozy', m.a, k.pal.window, 0.3), m); for (const [q, y, s] of [[0, h, 1], [-3.2, h - 3, 0.62], [3.2, h - 3, 0.62]]) { k.cyl(x + q, h - 4, 4.6, 1.7 * s, 1.7 * s, y - h + 5, 9, m); k.lathe(x + q, y + 1, 4.6, [[1.5 * s, 0], [2.3 * s, 1.2 * s], [1.9 * s, 2.5 * s], [0.6 * s, 3.8 * s], [0.05, 5 * s]], 10, gold); point(k, x + q, y + 1 + 4.8 * s, 4.6); } },
  shikhara(k, r, x, c) { const h = r.range(14, 19), m = k.mat('stone', mixColor(c, 0xe0a060, 0.4)); let y = 0, w = 8; for (let i = 0; i < 6; i++) { k.frustum(x, y, 4, w, w, w * 0.88, w * 0.88, h / 6, m); y += h / 6; B(k, x, y, 4, w * 0.95, 0.35, w * 0.95, m); w *= 0.8; } k.sphere(x, y + 0.9, 4, 1.2, m, { ry: 0.7, n: 9, rows: 5 }); point(k, x, y + 1.4, 4); k.glow(x, 5, 8.6, WARM, 3); },
  stack(k, r, x) { const h = r.range(20, 27), m = k.mat('brick', tint(k, 0x7a4a3c, 0.25)); k.cyl(x, 0, 4, 1.7, 1.1, h, 9, m); k.cyl(x, h, 4, 1.35, 1.35, 0.8, 9, m); k.glow(x, h + 1, 4, 0xff4a3a, 1.2, 'blink'); },
  block(k, r, x, c) { const h = r.range(19, 27); B(k, x, 0, 3, 12, h, 7, k.mat('cozy', mixColor(c, 0x7a7e88, 0.6), k.pal.window, 0.3)); B(k, x + 2, h, 3, 3, 2, 3, k.mat('matte', c)); },
  tank(k, r, x) { const m = iron(k, 0x3a3e4c), h = r.range(15, 19); for (const a of [-1, 1]) for (const b of [-1, 1]) k.strut([x + a * 2.2, 0, 4 + b * 2.2], [x + a * 1.6, h, 4 + b * 1.6], 0.16, m, 4); k.cyl(x, h, 4, 2.7, 2.7, 4, 12, k.mat('metal', tint(k, 0x8a98a0, 0.3))); k.cone(x, h + 4, 4, 2.9, 1.7, 12, m); k.glow(x, h + 6, 4, 0xff4a3a, 1.2, 'blink'); },
  mast(k, r, x) { const m = iron(k, 0x5a6070), h = r.range(18, 27); for (const s of [-1, 1]) k.strut([x + s * 1.3, 0, 4], [x, h, 4], 0.13, m, 3); for (let i = 1; i < 6; i++) k.strut([x - 1.3 * (1 - i / 6), (h * i) / 6, 4], [x + 1.3 * (1 - (i + 1) / 6.2), (h * (i + 1)) / 6.2, 4], 0.07, m, 3); k.glow(x, h, 4, 0xff4a3a, 1.5, 'blink'); },
  palm(k, r, x) { for (const q of [-3, 1, 4]) royalPalm(k, r, x + q, 0, 6, r.range(13, 18)); },
};
// Slim palm with drooping fronds.
export function royalPalm(k, r, x, y, z, h, m = k.mat('leaf', tint(k, 0x3f6a44, 0.2), 0x7aa060, 0.5, 0.2)) {
  const lean = r.range(-0.9, 0.9), tx = x + lean, ty = y + h; k.tube([[x, y, z], [x + lean * 0.3, y + h * 0.5, z], [tx, ty, z]], 0.26, k.mat('wood', tint(k, 0x7a6a58, 0.2)), 5, 0.15);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + r() * 0.4, c = Math.cos(a), s = Math.sin(a), l = h * r.range(0.24, 0.31), P = (t, w) => [tx + c * l * t - s * w, ty + l * (0.42 * t - 0.95 * t * t), z + s * l * t * 0.8 + c * w]; let p = [P(0, 0.1), P(0, -0.1)]; for (const [t, w] of [[0.35, 0.42], [0.7, 0.36], [1, 0.06]]) { const q = [P(t, w), P(t, -w)]; k.poly([p[1], q[1], q[0], p[0]], m); p = q; } }
}

// Tall trees standing close, so that a forest has no horizon.
function thicket(k, o) {
  const { r } = o, c = tint(k, 0x1f3a30, 0.35), m = k.mat('leaf', c, shade(c, 1.35), 0.4, 0.05), bark = k.mat('wood', tint(k, 0x2e2622, 0.25));
  for (let i = 0; i < 7; i++) { const x = -10 + i * 3.2 + r.range(-1.2, 1.2), z = r.range(-4, 4), h = r.range(17, 29), w = h * r.range(0.13, 0.17); if (r.chance(0.3)) { k.cyl(x, -1, z, 0.42, 0.14, h, 5, bark); for (let q = 0; q < 5; q++) k.strut([x, h * (0.35 + q * 0.11), z], [x + r.sign() * r.range(1.6, 3), h * (0.42 + q * 0.11), z], 0.1, bark, 3); continue; } k.cyl(x, -1, z, 0.4, 0.2, h * 0.5, 5, bark); for (let q = 0; q < 4; q++) k.cone(x, h * (0.16 + q * 0.2), z, w * (1.2 - q * 0.24), h * 0.32, 7, m); }
}

const HERE = { layouts: ['street', 'hilltown'] }, OPEN = { layouts: ['street', 'hilltown', 'valley', 'coast', 'lake'] };
export default [
  { id: 'terracerow', name: 'Brick Terrace', size: [17, 13, 12], roles: ['mid'], slim: true, tags: { suburban: 0.6, melancholy: 0.7, lonely: 0.5, urban: 0.5, cozy: 0.5, industrial: 0.4 }, rare: 0.3, ...HERE, build: terracerow },
  { id: 'pub', name: 'Corner Pub', size: [15, 14, 12], roles: ['mid'], slim: true, tags: { cozy: 0.9, music: 0.5, melancholy: 0.4, party: 0.4, travel: 0.3 }, rare: 0.35, ...OPEN, build: pub },
  { id: 'parishouse', name: 'Boulevard House', size: [18, 23, 13], roles: ['mid'], slim: true, tags: { romance: 1, city: 0.6, luxury: 0.5, travel: 0.4, melancholy: 0.3 }, rare: 0.35, ...HERE, build: parishouse },
  { id: 'stuccohouse', name: 'Stucco Tenement', size: [18, 21, 13], roles: ['mid'], slim: true, tags: { city: 0.7, urban: 0.7, cozy: 0.5, melancholy: 0.4 }, rare: 0.35, ...HERE, build: stuccohouse },
  { id: 'plasterhouse', name: 'Plaster Houses', size: [18, 14, 12], roles: ['mid'], slim: true, tags: { travel: 0.8, romance: 0.7, cozy: 0.6, harbor: 0.4, hope: 0.3 }, rare: 0.35, ...OPEN, build: plasterhouse },
  { id: 'colonialhouse', name: 'Painted Balconies', size: [18, 11, 13], roles: ['mid'], slim: true, tags: { tropical: 1, travel: 0.5, party: 0.5, romance: 0.4, retro: 0.3 }, rare: 0.4, ...OPEN, build: colonialhouse },
  { id: 'ottomanhouse', name: 'Houses on the Bosphorus', size: [18, 15, 13], roles: ['mid'], slim: true, tags: { travel: 0.9, ancient: 0.5, desert: 0.4, melancholy: 0.4, sacred: 0.3 }, rare: 0.3, ...HERE, build: ottomanhouse },
  { id: 'medinahouse', name: 'Medina', size: [18, 13, 13], roles: ['mid'], slim: true, tags: { desert: 1, ancient: 0.5, travel: 0.6, gold: 0.3 }, rare: 0.4, layouts: ['street', 'hilltown', 'dunes', 'valley', 'coast'], build: medinahouse },
  { id: 'townshop', name: 'Tin-Roof Shops', size: [18, 9, 13], roles: ['mid'], slim: true, tags: { tropical: 0.8, travel: 0.6, rural: 0.4, hope: 0.4, music: 0.3 }, rare: 0.3, layouts: ['street', 'hilltown', 'valley', 'coast', 'dunes', 'lake'], build: townshop },
  { id: 'bazaarhouse', name: 'Bazaar Houses', size: [18, 16, 12], roles: ['mid'], slim: true, tags: { eastern: 0.6, tropical: 0.6, travel: 0.6, party: 0.4, sacred: 0.3 }, rare: 0.3, ...HERE, build: bazaarhouse },
  { id: 'balkanhouse', name: 'Pastel Townhouse', size: [18, 18, 13], roles: ['mid'], slim: true, tags: { melancholy: 0.7, city: 0.5, romance: 0.4, winterholiday: 0.3, travel: 0.4 }, rare: 0.3, ...HERE, build: balkanhouse },
  { id: 'izba', name: 'Log Cottage', size: [13, 9, 13], roles: ['mid'], tags: { rural: 0.9, snow: 0.7, cozy: 0.7, winterholiday: 0.5, childhood: 0.3 }, rare: 0.5, layouts: ['valley', 'lake', 'forest', 'alpine', 'hilltown', 'street'], build: izba },
  { id: 'machiya', name: 'Wooden Townhouses', size: [18, 9, 12], roles: ['mid'], slim: true, tags: { eastern: 1.1, cozy: 0.6, melancholy: 0.3, romance: 0.3 }, rare: 0.8, layouts: ['street', 'hilltown', 'valley', 'terraces', 'lake'], build: machiya },
  { id: 'mainstreet', name: 'Main Street', size: [18, 10, 13], roles: ['mid'], slim: true, tags: { suburban: 0.9, roadtrip: 0.9, retro: 0.6, cozy: 0.5, rural: 0.4, lonely: 0.4 }, rare: 0.5, layouts: ['street', 'dunes', 'valley'], build: mainstreet },
  // Only a backdrop: compose.js sets it behind a town, nobody asks for it.
  { id: 'roofscape', name: 'Far Roofs', size: [24, 14, 9], roles: ['back'], tags: {}, inner: true, layouts: ['street', 'rooftops', 'hilltown'], build: roofscape },
  { id: 'thicket', name: 'Deep Wood', size: [22, 28, 9], roles: ['back'], tags: {}, inner: true, layouts: ['forest'], build: thicket },
];
