// Houses that make a place: gabled fronts for the old town, stacked houses for the hill.
import { mixColor, shade } from '../kit.js';
import { tint, lit, Q, B, disc, pane, door, awning, board, lantern, person, WARM } from './city-parts.js';

const PLASTER = [0xc89a6a, 0xb86a54, 0x9aa88a, 0xd0b888, 0x8a9ab0, 0xc0808a, 0xd8d0bc, 0x7a8a7a, 0xa87a4a];

function gablehouse(k, o) {
  const { r } = o, back = o.role === 'back', w = r.range(9.6, 12.2), d = 9, floors = r.int(3, 5), g = 3.6, fh = 2.9, h = g + (floors - 1) * fh, c = tint(k, r.pick(PLASTER), 0.18), wall = k.mat('brick', c, shade(c, 0.8)), trim = k.mat('matte', mixColor(c, 0xf0e8d8, 0.55)), roof = k.mat('tile', tint(k, r.pick([0x8a4434, 0x5a3a38, 0x3f4656, 0x6a4a3a]))), f = d / 2, timber = r.chance(0.35), dk = k.mat('wood', 0x3a2a24);
  k.box(0, 0, 0, w, h, d, wall); const kind = r.int(0, 2), top = r.range(4.4, 6.6);
  if (kind === 0) { k.extrude([[-w / 2, h], [w / 2, h], [0, h + top]], -f, f, wall, roof); for (const s of [-1, 1]) k.strut([s * (w / 2 + 0.25), h - 0.2, f + 0.15], [0, h + top + 0.15, f + 0.15], 0.16, trim, 4); }
  else if (kind === 1) { const n = 4; for (let i = 0; i < n; i++) { const q = w * (1 - (i + 0.6) / (n + 0.6)); B(k, 0, h + (i * top) / n, f - 0.5, q, top / n, 1, wall); Q(k, -q / 2 - 0.12, h + ((i + 1) * top) / n - 0.18, q / 2 + 0.12, h + ((i + 1) * top) / n + 0.06, f + 0.06, trim); } k.extrude([[-w / 2, h], [w / 2, h], [0, h + top * 0.9]], -f, f - 0.9, wall, roof); }
  else { k.frustum(0, h, 0, w + 0.5, d + 0.5, w * 0.8, d * 0.5, top * 0.8, roof); for (const s of w > 11 ? [-1, 0, 1] : [-0.5, 0.5]) { const x = s * w * 0.28; k.box(x, h + 0.3, f - 1.2, 1.5, 1.9, 1.6, wall); k.gable(x, h + 2.2, f - 1.2, 1.5, 0.8, 1.6, roof, 0.15); if (!back) pane(k, r, x, h + 0.6, f - 0.36, 0.8, 1.2, trim, { sill: false }); } }
  if (back) { for (let i = 1; i < floors; i++) for (let j = 0; j < 3; j++) if (r.chance(0.5)) Q(k, (j - 1) * w * 0.3 - 0.45, g + (i - 1) * fh + 0.7, (j - 1) * w * 0.3 + 0.45, g + (i - 1) * fh + 2.2, f + 0.05, lit(k, k.pal.window, 0.3)); return; }
  if (kind < 2) { disc(k, 0, h + top * 0.42, f + (kind ? 0.03 : 0.04), 0.62, 10, trim); disc(k, 0, h + top * 0.42, f + 0.09, 0.46, 10, r.chance(0.6) ? lit(k, k.pal.window, 0.35) : k.mat('metal', 0x232a3a)); }
  const n = w > 11 ? 4 : 3, box = r.chance(0.6); for (let i = 0; i < floors - 1; i++) { const y = g + i * fh; Q(k, -w / 2, y - 0.14, w / 2, y + 0.06, f + 0.08, trim); for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * (w / n) * 0.96; pane(k, r, x, y + 0.65, f + 0.02, 1.05, 1.65, trim, { on: r.chance(0.48) }); for (const s of [-1, 1]) if (kind !== 1) Q(k, x + s * 0.8 - 0.2, y + 0.6, x + s * 0.8 + 0.2, y + 2.35, f + 0.06, k.mat('wood', tint(k, [0x3a5a4a, 0x5a3a34, 0x3a4a6a][floors % 3]))); if (box && i < 2) for (let q = 0; q < 4; q++) k.blob(x - 0.45 + q * 0.3, y + 0.5, f + 0.28, 0.2, k.mat('leaf', r.pick([0xb03a4a, 0x3a6a3a, 0xd06a8a, 0x3a6a3a]), 0x5a8a4a, 0.5), { n: 5, rows: 3 }); } }
  if (timber) for (let i = 0; i < floors - 1; i++) for (let j = 0; j <= n; j++) { const x = (j - n / 2) * (w / n) * 0.98, y = g + i * fh; Q(k, x - 0.1, y, x + 0.1, y + fh, f + 0.05, dk); if (j < n && (i + j) % 2) k.strut([x, y, f + 0.05], [x + w / n * 0.3, y + 0.62, f + 0.05], 0.07, dk, 3); }
  const shop = r.chance(0.6), a = r.pick([0xa03a3a, 0x2f5a4a, 0x2f4a7a, 0xb08030]); door(k, -w * 0.32, f, k.mat('wood', r.pick([0x5a3a2a, 0x2f4a3a, 0x6a2a2a])), { glass: WARM, w: 1.2, h: 2.4 });
  if (shop) { Q(k, -w * 0.14, 0.6, w * 0.42, 2.75, f + 0.05, lit(k, 0x8a5a30, 0.02), lit(k, WARM, 0.2)); for (let i = 0; i < 7; i++) k.sphere(-w * 0.1 + i * w * 0.078, 0.95 + (i % 2) * 0.5, f + 0.12, 0.2, lit(k, r.pick([0xd05a4a, 0xe0b050, 0x6a9a5a, 0xf0e0c0]), 0.03), { n: 5, rows: 3 }); for (const x of [-0.14, 0.05, 0.24, 0.42]) Q(k, x * w - 0.06, 0.5, x * w + 0.06, 2.85, f + 0.1, trim); awning(k, w * 0.14, 3.35, f + 0.05, w * 0.6, 1.3, 0.55, a, 0xe8e0d0, 0.18); if (r.chance(0.6)) board(k, r.pick(['CAFE', 'BUCHLADEN', 'BISTRO', 'ANTIK', 'WEIN', 'BROT', 'BLUMEN', 'TEE']), w * 0.14, 3.5, f + 0.1, 0.085, 0xffe0a0, { pad: 1.1, glow: 0.2 }); k.light(w * 0.14, 2, f + 2.4, WARM, 1, 9); person(k, r, w * 0.3, 0, f + 1.7); }
  else { for (const x of [0.05, 0.33]) pane(k, r, x * w, 0.9, f + 0.02, 1.2, 1.7, trim, { on: r.chance(0.6) }); }
  lantern(k, -w * 0.32 + 1.1, 3.3, f + 0.4, 0.32, WARM); if (r.chance(0.7)) { const x = r.range(-0.3, 0.3) * w; k.box(x, h + top * 0.35, -1, 0.9, top * 0.8, 0.9, k.mat('brick', 0x7a4a40, 0x5a3a34)); for (let i = 0; i < 3; i++) k.actor([{ bob: [0.3, 0.3, 0], speed: 0.5, phase: i }], () => k.glow(x + i * 0.5, h + top * 1.2 + i, -1, k.pal.low, 1 + i * 0.6, 'steady', 0.16)); }
}

// Colours, tiles and roofs (0 gable, 1 hipped, 2 flat) of a hillside town.
const SLATE = [0x3f4656, 0x4a4450, 0x4a5058], TILE = [0x9a4a34, 0x8a5a40, 0x7a3a34], BRIGHT = [0x3aa8a0, 0xe08a9a, 0xe8c050, 0x5a90c8, 0xe07a4a, 0x8ac088, 0xd8d0c0], SAND = [0xe0cca4, 0xd8b088, 0xe8e0d0, 0xc8a07c];
const HILL = {
  anywhere: [[0xe0d4c0, 0xd8a878, 0xc87a5a, 0xd8c078, 0xb8c0c8, 0xc89098, 0x8aa8a8], TILE, [0, 1, 2]], britain: [[0x9a5a48, 0xa89a88, 0xd8d4c8, 0x8a7a70, 0x7a94a8], SLATE, [0, 0, 0]], northeurope: [[0xa03a30, 0xd8d0c0, 0xc89a3a, 0x7a8a90, 0x8a3a30], SLATE, [0, 0, 0]],
  latin: [BRIGHT, TILE, [2, 1, 2]], caribbean: [BRIGHT, TILE, [2, 1, 1]], arabia: [SAND, TILE, [2, 2, 1]], africa: [[0xc09060, 0xb0a080, 0x9a7050, 0x7aa0a0], [0x7a5a48, 0x6a7078, 0x8a5040], [1, 2, 1]], india: [BRIGHT, TILE, [2, 2, 2]], eastasia: [[0x8a7a68, 0xc8bca4, 0x6a5a50], [0x3c4456, 0x343c4c, 0x4a5058], [0, 1, 0]],
};
function hillhouse(k, o) {
  const { r } = o, w = r.range(8, 12.5), d = r.range(7, 9), h = r.range(4.5, 10), [cols, roofs, kinds] = HILL[k.region] || HILL.anywhere, c = tint(k, r.pick(cols), 0.16), wall = k.mat('cozy', c, k.pal.window, r.range(0.35, 0.65)), roof = k.mat('tile', tint(k, r.pick(roofs))), f = d / 2;
  k.box(0, -5, 0, w, h + 5, d, wall); const kind = kinds[r.int(0, 2)]; if (kind === 0) k.gable(0, h, 0, w, kinds[1] ? r.range(1.6, 2.6) : 3.6, d, roof, 0.4, wall); else if (kind === 1) k.hip(0, h, 0, w, r.range(1.5, 2.3), d, roof, 0.45, 0.5); else { k.box(0, h, 0, w + 0.3, 0.35, d + 0.3, k.mat('matte', shade(c, 1.15))); k.box(r.range(-2, 2), h, -1, 2.6, 2.2, 2.6, wall); if (r.chance(0.5)) { for (const s of [-w * 0.4, w * 0.4]) k.strut([s, h, f - 0.6], [s, h + 2.3, f - 0.6], 0.07, k.mat('metal', 0x4a4a52), 3); k.strut([-w * 0.4, h + 2.2, f - 0.6], [w * 0.4, h + 2.2, f - 0.6], 0.03, k.mat('metal', 0x4a4a52), 3); for (let i = 0; i < 5; i++) { const x = -w * 0.32 + i * w * 0.15; Q(k, x, h + 1, x + 0.9, h + 2.2, f - 0.6, k.mat('cloth', r.pick([0xd8d8d8, 0xb04a4a, 0x4a6a9a, 0xd0b060]), 0xffffff, 0.04, 0.2)); } } }
  if (r.chance(0.5)) { B(k, r.range(-0.2, 0.2) * w, h * 0.5, f + 0.55, 3, 0.16, 1.1, k.mat('matte', shade(c, 0.8))); }
}

export default [
  { id: 'gablehouse', name: 'Gabled Houses', size: [12, 18, 9], roles: ['mid', 'back'], layouts: ['oldtown', 'street', 'waterfront'], tags: { cozy: 0.9, medieval: 0.4, romance: 0.4, city: 0.4, winterholiday: 0.5 }, build: gablehouse },
  { id: 'hillhouse', name: 'Hillside Houses', size: [11, 10, 8], roles: ['back'], layouts: ['hilltown'], tags: { harbor: 0.5, cozy: 0.6, travel: 0.4 }, build: hillhouse },
];
