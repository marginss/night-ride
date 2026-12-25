// The small things that make a town feel lived in: people, parked cars, lamps, rails, stalls, cables.
import { shade, mixColor } from './kit.js';
import { tint, lit, neonMat, Q, B, slab, disc, board, text, textWidth, person, car, wire, lampPost, bike, vending, awning, ride, WARM } from './packs/city-parts.js';
import { royalPalm } from './packs/regions.js';
import { ROADS } from './packs/signs.js';

const iron = (k, c = 0x2f3444) => k.mat('metal', c);
const COATS = [0x3a4058, 0x5a3440, 0x2f4a50, 0x6a5a48, 0x40304a, 0x8a4038, 0x9a8a5a, 0x2a3040];

// How many of something: a quiet song gets few people and cars, a joyful one many.
const some = (o, n) => Math.round(n * (o.life === undefined ? 1 : 0.15 + 1.05 * o.life));
// Nothing stands in front of a landmark. low: what is knee-high only hides the small ones.
const open = (o, x, pad = 2, low = false) => !o.placed.some((p) => p.role === 'hero' && Math.abs(p.x - x) < p.r * 0.85 + pad && !(low && p.h * p.scale > 17));
const spot = (o, a, b, pad) => { for (let i = 0; i < 12; i++) { const x = o.r.range(a, b); if (open(o, x, pad)) return x; } return null; };
// Something is already driving in this lane.
const taken = (o, z, pad = 2.6) => o.placed.some((p) => p.free && !p.art.roles.includes('sky') && Math.abs(p.z - z) < pad);
const LEAVES = { autumn: [0xb4552a, 0xc47e30, 0x96442c, 0x8a6a34], winter: [0x8a8c94, 0x787c86], grim: [0x34443c, 0x3c4038], spring: [0x5f8f52, 0xc4869a, 0x6f9a5a] };
const leavesOf = (o) => LEAVES[Object.keys(LEAVES).find((t) => o.tags?.[t])] || [0x2f5c3e, 0x3f6a3a, 0x4a6a44];

// Someone walking along x at depth z, legs swinging.
function walker(k, r, o, z, y = 0) {
  const v = r.range(0.7, 1.3) * r.sign(), h = r.range(1.6, 1.85), coat = k.mat('matte', tint(k, r.pick(COATS), 0.1)), leg = k.mat('matte', 0x1b1d2a), skin = k.mat('matte', r.pick([0xc89878, 0x8a6048, 0xd8b090, 0x6a4a3a])), hair = k.mat('matte', r.pick([0x1a1418, 0x3a2820, 0x8a6a40, 0x202030]));
  k.push(); k.translate(o.length / 2, y, z);
  k.actor([{ drift: [v, 0, 0], span: o.length + 120, offset: r() }], () => {
    for (const s of [-1, 1]) { k.push(); k.translate(0, h * 0.47, s * 0.07); k.actor([{ swing: [0, 0, 1], amp: 0.42, speed: Math.abs(v) * 4.4, phase: s > 0 ? 0 : Math.PI }], () => B(k, 0, -h * 0.47, 0, 0.15, h * 0.48, 0.15, leg)); k.pop(); }
    k.frustum(0, h * 0.44, 0, 0.3, 0.42, 0.26, 0.46, h * 0.4, coat); k.sphere(0, h * 0.92, 0, 0.13, skin, { n: 6, rows: 4 }); k.sphere(0, h * 0.96, 0, 0.135, hair, { n: 6, rows: 3, from: 0.4 });
    if (o.rain && r.chance(0.7)) { const c = r.pick([0xb03a48, 0x2a3044, 0xd0a040, k.pal.accent, 0x3a6a8a]); k.strut([0.1, h * 0.6, 0.1], [0.1, h * 1.22, 0.1], 0.025, leg, 3); k.cone(0.1, h * 1.12, 0.1, 0.62, 0.3, 8, k.mat('cloth', c, shade(c, 0.8), 0.12)); }
    else if (r.chance(0.18)) k.glow(0.16 * Math.sign(v), h * 0.72, 0.2, 0xbfe0ff, 0.42, 'steady', 0.8); // phone light
  });
  k.pop();
}
const people = (k, r, o, n, z0, z1, y) => { for (let i = 0, m = some(o, n); i < m; i++) walker(k, r, o, r.range(z0, z1), y); };
// Small groups that stand and talk.
function groups(k, r, o, n, z0, z1, y = 0) { for (let i = 0, all = some(o, n); i < all; i++) { const x = r.range(-20, o.length + 20), z = r.range(z0, z1), m = r.int(2, 4); for (let j = 0; j < m; j++) person(k, r, x + j * 0.75 + r.range(-0.1, 0.1), y, z + r.range(-0.4, 0.4), r.range(1.6, 1.85)); if (r.chance(0.4)) k.glow(x + 0.4, y + 1.3, z + 0.3, 0xff9a4a, 0.3, 'candle'); } }

// Traffic: a stream of cars in one direction.
function stream(k, r, o, z, dir, n, speed, y = 0.05) {
  if (taken(o, z)) return;
  const span = o.length + 170; n = Math.max(1, some(o, n));
  for (let i = 0; i < n; i++) { k.push(); k.translate(o.length / 2, y, z); k.actor([{ drift: [dir * speed * r.range(0.92, 1.08), 0, 0], span, offset: (i + r.range(0.1, 0.7)) / n }], () => {
    if (r.chance(0.16)) truck(k, r, dir); else ride(k, r, 0, 0, 0, dir, { on: true, taxi: r.chance(0.08), van: r.chance(0.2) });
    if (i % 2 === 0) k.ray(dir * 2.3, 0.7, 0, [dir, -0.05, 0], 13, 0.12, 1.5, 0xfff0c8, { strength: 0.28 });
  }); k.pop(); }
}
function truck(k, r, dir) {
  const c = tint(k, r.pick([0x9aa4b4, 0xb04a3a, 0x3a5a8a, 0xc8c0b0, 0x3a7a5a]), 0.1), dk = iron(k, 0x14161f);
  B(k, -dir * 1.6, 1, 0, 9.4, 2.9, 2.3, k.mat('metal', c)); Q(k, -dir * 1.6 - 3.4, 2, -dir * 1.6 + 3.4, 2.7, 1.17, k.mat('metal', shade(c, 1.35))); B(k, dir * 4.3, 0.6, 0, 1.9, 2.5, 2.2, k.mat('metal', tint(k, r.pick([0xb04a3a, 0x2a3a5a, 0xd0c8b8])))); Q(k, dir * 4.6 - 0.5, 2, dir * 4.6 + 0.4, 2.8, 1.12, iron(k, 0x33415c));
  for (const x of [-5, -3.9, 2.2, 4.4]) disc(k, dir * x, 0.5, 1.12, 0.5, 9, dk); for (let i = 0; i < 7; i++) k.glow(-dir * 1.6 - 4.2 + i * 1.4, 3.95, 1.2, 0xffa040, 0.32); k.glow(dir * 5.3, 0.9, 1, 0xfff0c8, 1.4); k.glow(-dir * 6.4, 0.9, 1, 0xff3030, 0.9);
}
function parked(k, r, o, z, every, skip = 0.35, y = 0.02) { for (let x = -34; x < o.length + 34; x += every) if (!r.chance(o.life === undefined ? skip : 1 - (1 - skip) * (0.35 + 0.75 * o.life)) && open(o, x, 2, true)) ride(k, r, x + r.range(-0.8, 0.8), y, z, r.sign(), { van: r.chance(0.18), taxi: r.chance(0.05) }); }
function lamps(k, r, o, z, every, h, { y = 0, arm = 0, style = 0, c = WARM, lights = 3 } = {}) { let i = 0; for (let x = -30 + r.range(0, 8); x < o.length + 34; x += every, i++) k.at(x, y, z, 0, 1, () => lampPost(k, 0, 0, h, c, { arm, style, power: i % lights === 0 ? 1.1 : 0 })); }
function railing(k, z, y, x0, x1, m, h = 1.05, gap = 1.6) { for (let x = x0; x <= x1; x += gap) B(k, x, y, z, 0.09, h, 0.09, m); Q(k, x0, y + h - 0.1, x1, y + h, z, m); Q(k, x0, y + h * 0.5, x1, y + h * 0.5 + 0.06, z, m); }
// What stands along a street in this part of the world: palms, cypresses, or a tree with a round crown.
const PALMS = { caribbean: 0.85, africa: 0.5, arabia: 0.6, latin: 0.45, india: 0.3, mediterranean: 0.15 }, SPIRES = { mediterranean: 0.55, arabia: 0.2 };
function cypress(k, r, x, y, z, s) {
  const c = mixColor(0x2a4a38, k.pal.ground, 0.3), m = k.mat('leaf', c, shade(c, 1.5), 0.4, 0.06), h = r.range(6, 8.5) * s; k.cyl(x, y, z, 0.13, 0.1, 0.9, 5, k.mat('wood', 0x3f322d)); k.lathe(x, y + 0.6, z, [[0.2, 0], [0.75 * s, h * 0.18], [0.7 * s, h * 0.45], [0.38 * s, h * 0.78], [0.02, h]], 7, m);
}
// Street tree in a grate, sometimes with little lights.
function tree(k, r, x, y, z, s = 1, lights = false, leaves = LEAVES.grim) {
  const q = k.region && !(k.snowy) ? r() : 1; if (q < (PALMS[k.region] || 0)) return royalPalm(k, r, x, y, z, r.range(6.5, 9.5) * s); if (q > 1 - (SPIRES[k.region] || 0) && q < 1) return cypress(k, r, x, y, z, s);
  const g = mixColor(r.pick(leaves), k.pal.ground, 0.35), leaf = k.mat('leaf', g, shade(g, 1.6), 0.5, 0.14), h = r.range(3.8, 5.6) * s;
  k.tube([[x, y, z], [x + 0.1, y + h * 0.5, z], [x - 0.05, y + h * 0.8, z]], 0.15 * s, k.mat('wood', 0x3f322d), 5, 0.08 * s);
  for (let i = 0; i < 4; i++) k.blob(x + r.range(-0.8, 0.8) * s, y + h * r.range(0.72, 1), z + r.range(-0.5, 0.5) * s, r.range(1, 1.5) * s, leaf, { n: 7, rows: 4 });
  if (lights) for (let i = 0; i < 9; i++) k.glow(x + r.range(-1.6, 1.6) * s, y + h * r.range(0.65, 1.1), z + 1.1 * s, WARM, 0.36, 'breathe');
}
const trees = (k, r, o, z, every, y = 0, lights = false, s = 1) => { for (let x = -28 + r.range(0, 8); x < o.length + 30; x += every * r.range(0.8, 1.2)) if (open(o, x, 2.5)) tree(k, r, x, y, z, s, lights, leavesOf(o)); };
function bin(k, x, y, z, c = 0x3a4a44) { k.cyl(x, y, z, 0.26, 0.3, 0.85, 7, k.mat('metal', c)); }
function dumpster(k, r, x, y, z) { const c = r.pick([0x2f5a4a, 0x3a4a6a, 0x5a3a34]); k.frustum(x, y + 0.15, z, 1.7, 0.9, 2, 1.1, 1.05, k.mat('metal', tint(k, c))); B(k, x, y + 1.2, z, 2.05, 0.1, 1.15, iron(k, 0x1c2028)); if (r.chance(0.6)) k.blob(x + r.range(1.2, 1.5), y + 0.3, z + 0.2, 0.42, k.mat('matte', 0x14161e), { n: 6, rows: 4 }); }
function benchAt(k, x, y, z, sitter, r) { const w = k.mat('wood', 0x6a4a34), m = iron(k); B(k, x, y + 0.45, z, 1.9, 0.09, 0.5, w); B(k, x, y + 0.62, z - 0.24, 1.9, 0.42, 0.07, w); for (const s of [-0.75, 0.75]) B(k, x + s, y, z, 0.08, 0.46, 0.42, m); if (sitter) { person(k, r, x + r.range(-0.4, 0.4), y, z + 0.05, 1.7, { sit: true }); if (r.chance(0.5)) person(k, r, x + 0.75, y, z + 0.05, 1.66, { sit: true }); } }
const benches = (k, r, o, z, every, y = 0) => { for (let x = -10 + r.range(0, 10); x < o.length + 10; x += every * r.range(0.7, 1.3)) if (open(o, x, 1, true)) benchAt(k, x, y, z, r.chance(o.life === undefined ? 0.5 : 0.1 + 0.6 * o.life), r); };
// A slim street pole that carries cables at height h.
function post(k, x, z, h) { const m = iron(k, 0x262a36); B(k, x, 0, z, 0.34, 0.5, 0.34, m); B(k, x, 0.5, z, 0.16, h - 0.2, 0.16, m); B(k, x, h - 0.12, z, 0.3, 0.24, 0.3, m); }
// Warm bulbs on a sagging wire.
function lightString(k, a, b, sag, n, c = WARM) { wire(k, a, b, sag, iron(k, 0x1a1c26), 6); for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - 0.1, z = a[2] + (b[2] - a[2]) * t; Q(k, x - 0.08, y - 0.1, x + 0.08, y + 0.08, z, lit(k, c, 0.8)); if (i % 2) k.glow(x, y, z + 0.1, c, 0.5); } }
function steam(k, r, x, y, z) { for (let i = 0; i < 4; i++) k.actor([{ bob: [0.3, 0.3, 0], speed: 0.6, phase: i }], () => k.glow(x + i * 0.35, y + i * 0.9, z, k.pal.low, 1.3 + i * 0.7, 'breathe', 0.22 - i * 0.04)); }
function stall(k, r, x, y, z) {
  const c = r.pick([0xb03a3a, 0x2f6a8a, 0x3a7a4a, 0xc08a30, k.pal.accent]), w = k.mat('wood', 0x6a4c36); for (const s of [-1.6, 1.6]) for (const q of [-1, 1]) B(k, x + s, y, z + q, 0.1, 2.5, 0.1, w); B(k, x, y, z + 0.9, 3.4, 0.95, 0.7, w);
  awning(k, x, y + 2.9, z - 0.9, 3.9, 2.4, 0.6, c, 0xe8e0d0, 0.25); for (let i = 0; i < 12; i++) k.sphere(x - 1.45 + (i % 6) * 0.58, y + 1.05, z + 0.75 + (i > 5 ? 0.3 : 0), 0.17, lit(k, r.pick([0xe06a3a, 0xe0b040, 0xa04a5a, 0x7aa04a, 0xd8c8a0]), 0.02), { n: 5, rows: 3 });
  k.glow(x, y + 2.1, z + 0.6, WARM, 1.5, 'candle'); person(k, r, x + 0.3, y, z - 0.3); if (r.chance(0.7)) person(k, r, x - 0.8, y, z + 1.9); if (r.chance(0.5)) person(k, r, x + 0.9, y, z + 1.8);
}
function picket(k, x0, x1, z, y, c = 0xc8c4bc) { const m = k.mat('wood', tint(k, c, 0.2)); for (let x = x0; x < x1; x += 0.42) Q(k, x, y, x + 0.2, y + 0.85, z, m); Q(k, x0, y + 0.3, x1, y + 0.4, z - 0.02, m); Q(k, x0, y + 0.62, x1, y + 0.7, z - 0.02, m); }
function crossing(k, x, z0, z1, y) { const m = k.mat('matte', 0x9a9aa0); for (let z = z1; z < z0; z += 1.5) k.poly([[x - 1.7, y, z + 0.7], [x + 1.7, y, z + 0.7], [x + 1.7, y, z], [x - 1.7, y, z]], m); }
function boat(k, r, x, y, z, s = 1) { const c = tint(k, r.pick([0xb8b0a0, 0x3a5a7a, 0x8a3a34, 0x2f5a50]), 0.1), m = k.mat('wood', c); k.push(); k.translate(x, y, z); k.actor([{ bob: [0, 0.12, 0], speed: 0.9, phase: r() * 6 }, { swing: [0, 0, 1], amp: 0.025, speed: 0.8, phase: r() * 6 }], () => { k.scale(s); k.frustum(0, -0.4, 0, 5, 1.2, 7, 2.1, 1.2, m, k.mat('wood', 0x6a5040)); k.extrude([[3.4, 0.1], [4.7, 0.95], [3.4, 0.8]], -0.9, 0.9, m); B(k, -0.8, 0.8, 0, 2.4, 1.3, 1.6, k.mat('wood', 0xc8c0b0)); Q(k, -1.7, 1.25, 0.1, 1.8, 0.82, lit(k, WARM, 0.2)); k.strut([0.8, 0.8, 0], [0.8, 5, 0], 0.06, iron(k, 0x9a9490), 4); k.glow(0.8, 5.1, 0, 0xfff0d0, 0.8); }); k.pop(); }
function graffiti(k, r, x, y, z) { const c = r.pick([k.pal.accent, k.pal.accent2, 0x9ad04a, 0xe06a9a, 0x6ab0e0]), m = k.mat('matte', mixColor(c, k.pal.ground, 0.25)), d = k.mat('matte', mixColor(c, 0x101018, 0.6)); let u = x; for (let i = 0; i < r.int(3, 5); i++) { const w = r.range(0.7, 1.2), h = r.range(1, 1.6), t = r.range(-0.2, 0.2); k.poly([[u - 0.06, y - 0.06, z], [u + w + 0.06, y - 0.06, z], [u + w + t + 0.06, y + h + 0.06, z], [u + t - 0.06, y + h + 0.06, z]], d); k.poly([[u, y, z + 0.02], [u + w, y, z + 0.02], [u + w + t, y + h, z + 0.02], [u + t, y + h, z + 0.02]], m); u += w * 0.86; } }

const D = {
  street(k, o) { const { r } = o; people(k, r, o, 12, -26.5, -24.6, 0.25); groups(k, r, o, 4, -26.5, -25, 0.25); parked(k, r, o, -21.4, 6.6, 0.45); trees(k, r, o, -24.6, 24, 0.25, r.chance(0.35)); for (let i = 0; i < 6; i++) { const x = spot(o, -20, 280, 1); if (x !== null) bin(k, x, 0.25, -24.3); }; crossing(k, r.range(60, 90), -7, -22.6, 0.04); crossing(k, r.range(170, 210), -7, -22.6, 0.04); for (let i = 0; i < 3; i++) steam(k, r, r.range(0, 260), 0.1, r.range(-20, -12)); },
  alley(k, o) {
    const { r } = o; people(k, r, o, 16, -22, -8, 0.05); groups(k, r, o, 6, -23, -20, 0.05);
    for (let x = -30; x < 300; x += r.range(9, 15)) { const x1 = x + r.range(-2, 2), y = r.range(6.2, 8.4), y1 = y + r.range(-0.4, 0.4), c = r.chance(0.6); post(k, x, -24.2, y); post(k, x1, -7.4, y1); wire(k, [x, y, -24.2], [x1, y1, -7.4], 0.6, iron(k, 0x14161e), 7); if (c) lightString(k, [x, y - 0.8, -24.2], [x1, y1 - 0.8, -7.4], 0.8, 10, r.pick([WARM, 0xff6a4a, k.pal.accent2])); }
    for (let x = -26; x < 290; x += r.range(8, 14)) { const q = open(o, x, 2, true) ? r() : 1.1; if (q > 1) continue; if (q < 0.3) dumpster(k, r, x, 0.05, -23.4); else if (q < 0.5) vending(k, r, x, -23.6, r.pick([0xb03038, 0x2f5a9a, 0xd8d8e0])); else if (q < 0.7) { for (let i = 0; i < 3; i++) B(k, x + i * 0.9, 0.05, -23.4, 0.8, 0.55 + (i % 2) * 0.5, 0.7, k.mat('wood', 0x7a5a3c)); } else bike(k, x, -23.2, r.pick([0xb03a3a, 0x3a6a8a, 0x8a8a94]), r.chance(0.5)); }
    for (let i = 0; i < 9; i++) steam(k, r, r.range(-10, 270), 0.1, r.range(-22, -10));
  },
  oldtown(k, o) {
    const { r } = o; people(k, r, o, 18, -28, -9, 0.05); groups(k, r, o, 8, -27, -12, 0.05); lamps(k, r, o, -26.5, 21, 4.2, { lights: 2 }); benches(k, r, o, -25.6, 34, 0.05);
    const fest = o.life === undefined ? r.chance(0.6) : o.life > 0.45; if (fest) for (let x = -8 + r.range(0, 12); x < 270; x += r.range(15, 26)) if (open(o, x, 2)) stall(k, r, x, 0.05, r.range(-24, -19));
    for (let i = 0; i < some(o, 6); i++) { const x = r.range(-10, 260); if (!open(o, x + 2, 4, true)) continue; for (let j = 0; j < 3; j++) { k.cyl(x + j * 2.1, 0.05, -27, 0.06, 0.06, 0.7, 4, iron(k)); k.cyl(x + j * 2.1, 0.75, -27, 0.45, 0.45, 0.05, 8, k.mat('wood', 0x8a6a4a)); person(k, r, x + j * 2.1 - 0.6, 0.05, -27, 1.68, { sit: true }); k.glow(x + j * 2.1, 0.95, -26.8, 0xffc070, 0.5, 'candle'); } }
    for (let x = -72; x < 340; x += 13) { post(k, x, -27, 6.4); lightString(k, [x, 6.4, -27], [x + 13, 6.4, -27], 0.8, 10); }
    const fx = spot(o, 70, 190, 5), st = k.mat('stone', tint(k, 0x8a8a90)); if (fx !== null && !taken(o, -17, 5)) { k.cyl(fx, 0.05, -17, 3.6, 3.7, 0.8, 14, st, k.mat('pond', 0x2a4a5a)); k.cyl(fx, 0.05, -17, 0.5, 0.35, 2.6, 8, st); k.cyl(fx, 2.4, -17, 0.4, 1.4, 0.4, 12, st); k.lathe(fx, 1, -17, [[1.5, 0], [1.1, 1.3], [0.5, 2], [0.1, 2.3]], 10, k.mat('falls', 0xd8ecff, 0x8ab0c8, 0.3)); k.light(fx, 2.2, -15, 0xbfe0ff, 1.2, 11); }
    trees(k, r, o, -28.5, 38, 0.05, true);
  },
  suburbia(k, o) {
    const { r } = o, y = 0.25; for (let x = -52; x < 310; x += 27) { if (r.chance(0.65)) picket(k, x - 11, x + 8, -26.6, y, r.pick([0xd8d4cc, 0xb8a890, 0x8a9a8a])); const m = k.mat('stone', tint(k, 0x6a6a72)); k.poly([[x + 9, y + 0.03, -23.2], [x + 13, y + 0.03, -23.2], [x + 13, y + 0.03, -36], [x + 9, y + 0.03, -36]], m); if (r.chance(0.7) && open(o, x + 11, 2)) car(k, r, x + 11, y, -31, 1); B(k, x + 8.4, y, -24.4, 0.1, 1.1, 0.1, k.mat('wood', 0x5a4634)); B(k, x + 8.4, y + 1.1, -24.4, 0.34, 0.3, 0.55, k.mat('metal', r.pick([0x3a5a8a, 0xa03a3a, 0x8a8a8a]))); if (r.chance(0.35)) k.ring(x - 3, 0.9, -27.6, 0.35, 0.05, iron(k), 8); if (r.chance(0.5) && open(o, x - 7, 3, true)) { const c = r.pick([0x2f6a4a, 0x3a5a4a]); for (let i = 0; i < 4; i++) k.blob(x - 9 + i * 1.3, y + 0.5, -27.6, 0.85, k.mat('leaf', tint(k, c), shade(c, 1.5), 0.5, 0.05), { n: 7, rows: 4 }); } }
    lamps(k, r, o, -24.2, 36, 6, { y, arm: 1.6, lights: 2 }); trees(k, r, o, -25, 22, y, false, 1.25); people(k, r, o, 4, -25.4, -24.4, y); parked(k, r, o, -21.6, 14, 0.5);
    for (let x = -128; x < 400; x += 44) { const m = k.mat('wood', 0x4a3a30); B(k, x, 0, -70, 0.28, 10, 0.28, m); B(k, x, 9, -70, 2.4, 0.2, 0.2, m); for (const s of [-1, 1]) wire(k, [x + s, 9.2, -70], [x + 44 + s, 9.2, -70], 1.1, iron(k, 0x14161e), 7); }
    for (let i = 0; i < 3; i++) bike(k, r.range(0, 260), -26, r.pick([0xb03a3a, 0x3a6a8a]), false);
  },
  highway(k, o) {
    const { r } = o, m = iron(k, 0x8a90a0), L = 320;
    for (const z of [-5.4, -30.6]) { for (let x = -60; x < L; x += 4) B(k, x, 0, z, 0.12, 0.75, 0.12, m); Q(k, -60, 0.48, L, 0.82, z + 0.1, m); }
    k.frustum(130, 0, -18, 400, 0.6, 400, 0.24, 0.95, k.mat('stone', tint(k, 0x7a7a82))); const w = k.mat('matte', 0xb8b8c0); for (const z of [-9.4, -13.2, -22.4, -26.2]) for (let x = -60; x < L; x += 9) k.poly([[x, 0.045, z + 0.09], [x + 4, 0.045, z + 0.09], [x + 4, 0.045, z - 0.09], [x, 0.045, z - 0.09]], w); for (const z of [-6.3, -16.8, -19.3, -29.6]) k.poly([[-60, 0.045, z + 0.09], [L, 0.045, z + 0.09], [L, 0.045, z - 0.09], [-60, 0.045, z - 0.09]], w);
    stream(k, r, o, -7.9, 1, 7, 21); stream(k, r, o, -11.3, 1, 9, 17); stream(k, r, o, -15, 1, 7, 14); stream(k, r, o, -21, -1, 8, 19); stream(k, r, o, -24.4, -1, 9, 16); stream(k, r, o, -28, -1, 6, 13);
    let i = 0; for (let x = -40; x < 310; x += 34, i++) { B(k, x, 0.9, -18, 0.24, 10, 0.24, m); for (const s of [-1, 1]) { k.strut([x, 10.8, -18], [x, 11.4, -18 + s * 3], 0.09, m, 4); slab(k, x, 11.25, -18 + s * 3.2, 0.5, 0.16, 1.1, m, lit(k, 0xffc070, 0.9)); k.glow(x, 11.2, -18 + s * 3.2, 0xffb866, 2.1); } if (i % 2 === 0) k.light(x, 9, -17, 0xffb866, 1.7, 26); }
    const names = o.region ? ROADS[o.region] : r.pick([['NORD', 'CITY', 'HAFEN'], ['DOWNTOWN', 'AIRPORT', 'EXIT 9'], ['ZENTRUM', 'MESSE', 'AUSFAHRT']]);
    for (const x of [r.range(40, 80), r.range(170, 215)]) { for (const z of [-4.4, -31.4]) B(k, x, 0, z, 0.35, 8.4, 0.35, m); B(k, x, 8.1, -18, 0.35, 0.4, 27, m); names.forEach((n, j) => { const u = x + (j - 1) * 0.02, z = -6.6; const c = 0x2f62b8, X = u - 8 + j * 7.4; B(k, X, 6.2, z - 0.2, 6.8, 2.6, 0.2, k.mat('metal', c)); text(k, n, X, 6.9, z, Math.min(0.17, 6.2 / textWidth(n, 1)), lit(k, 0xf4f8ff, 0.35)); Q(k, X - 3.2, 6.35, X + 3.2, 6.45, z - 0.05, lit(k, 0xe8ecf8, 0.1)); Q(k, X - 3.2, 8.6, X + 3.2, 8.7, z - 0.05, lit(k, 0xe8ecf8, 0.1)); }); k.strut([x - 12, 8.2, -6.9], [x + 11, 8.2, -6.9], 0.14, m, 4); for (const q of [x - 12, x + 11]) k.strut([q, 0, -6.4], [q, 8.3, -6.8], 0.17, m, 5); }
    for (let x = -50; x < 300; x += 7) if (Math.sin(x * 0.03) > 0.1 && open(o, x + 3.5, 4)) B(k, x + 3.5, 0, -32.4, 7, 3.6, 0.25, k.mat('stone', tint(k, 0x5a6a6a)));
  },
  waterfront(k, o) {
    const { r } = o, y = 2.4, q = k.mat('stone', tint(k, 0x6a6e7a), 0x3a3e4a), m = iron(k, 0x3a4052); k.box(130, -5, -48.6, 460, 7.55, 1.2, q, k.mat('stone', tint(k, 0x8a8e9a)));
    railing(k, -48.6, y + 0.15, -80, 330, m, 1.1, 2.2); lamps(k, r, o, -49.6, 17, 5, { y, style: 1, lights: 2, c: r.pick([WARM, 0xffe8c8]) }); trees(k, r, o, -51.6, 17, y, r.chance(0.5), 1.1); benches(k, r, o, -50.6, 21, y); people(k, r, o, 24, -54, -50, y); groups(k, r, o, 7, -53, -50, y); parked(k, r, o, -56.4, 6.4, 0.3, y); stream(k, r, o, -59, 1, 7, 9, y); stream(k, r, o, -61.6, -1, 6, 9, y);
    for (let i = 0; i < some(o, 7); i++) boat(k, r, r.range(-20, 280), 0, r.range(-46, -43), r.range(0.7, 1.15)); for (const x of [r.range(20, 60), r.range(180, 230)]) for (let i = 0; i < 7; i++) B(k, x, -0.6 + i * 0.42, -47.8 + i * -0.05 + (7 - i) * 0.34, 5, 0.42, 0.4, q);
    for (let i = 0; i < some(o, 4); i++) { const x = spot(o, 0, 260, 2); if (x !== null) stall(k, r, x, y, -53.4); } for (let x = -40; x < 300; x += 7) if (r.chance(0.3)) k.glow(x, 1.3, -47.9, WARM, 0.6);
  },
  docks(k, o) {
    const { r } = o, y = 2.4, m = iron(k, 0x3a4052), C = [0xa8443a, 0x3a6a9a, 0xc08a3a, 0x3a7a5a, 0x8a8f9a, 0x6a4a8a]; k.box(130, -5, -48.6, 460, 7.55, 1.4, k.mat('stone', tint(k, 0x5a5e68)), k.mat('stone', tint(k, 0x7a7e88)));
    for (let x = -60; x < 320; x += 9) { k.cyl(x, y + 0.1, -49, 0.28, 0.36, 0.55, 7, m); k.cyl(x + 4.5, 0.2, -47.7, 0.7, 0.7, 1.9, 9, k.mat('matte', 0x14151c)); }
    for (let x = -50; x < 320; x += 6.8) { const n = open(o, x, 4) ? r.int(0, 4) : 0, z = -64 - r.range(0, 1); for (let j = 0; j < n; j++) { const c = tint(k, r.pick(C), 0.14); k.box(x, y + j * 2.6, z, 6.3, 2.5, 2.5, k.mat('metal', c)); for (let i = 0; i < 9; i++) Q(k, x - 2.9 + i * 0.68, y + j * 2.6 + 0.15, x - 2.66 + i * 0.68, y + j * 2.6 + 2.35, z + 1.27, k.mat('metal', shade(c, 0.72))); } }
    for (let x = -30; x < 300; x += 47) { B(k, x, y, -56, 0.4, 19, 0.4, m); B(k, x, y + 19, -56, 3.4, 1.3, 0.5, m); for (let i = 0; i < 4; i++) { Q(k, x - 1.5 + i * 0.8, y + 19.2, x - 0.9 + i * 0.8, y + 20, -55.7, lit(k, 0xe8f0ff, 0.9)); k.glow(x - 1.2 + i * 0.8, y + 19.6, -55.5, 0xe8f0ff, 1.8); } k.light(x, y + 14, -52, 0xdce8ff, 2.4, 34); }
    const sx = r.range(60, 190); if (!taken(o, -40, 9) && o.placed.every((p) => p.role !== 'hero' || p.h * p.scale > 24 || Math.abs(p.x - sx) > 46)) { const hull = tint(k, r.pick([0x2a3a5a, 0x6a2a2a, 0x1f2a30]), 0.1); k.push(); k.translate(sx, 0, -41.5); k.actor([{ bob: [0, 0.18, 0], speed: 0.4 }], () => { k.extrude([[-40, 1], [-37, -1.5], [37, -1.5], [44, 7.6], [-40, 5.6]], -5, 5, k.mat('metal', hull)); Q(k, -38, -0.6, 38.6, 0.3, 5.05, k.mat('metal', 0x7a2f2c)); for (let i = 0; i < 9; i++) for (let j = 0; j < 1 + ((i * 7) % 4); j++) k.box(-22 + i * 6.7, 5.6 + j * 2.6, 0, 6.3, 2.5, 7, k.mat('metal', tint(k, C[(i * 3 + j) % 6], 0.12))); k.box(-33, 5.6, 0, 8, 11, 8, k.mat('cozy', 0xc8c8c8, WARM, 0.7)); k.box(-33, 16.6, 0, 11, 1.6, 9.4, k.mat('metal', 0xd8d8d8)); Q(k, -37, 17, -29, 18, 4.75, lit(k, 0xffe0a0, 0.3)); k.strut([-33, 18, 0], [-33, 25, 0], 0.18, m, 4); k.glow(-33, 25, 0, 0xff4040, 1.6, 'blink'); k.glow(43, 8.4, 0, 0xffffff, 1.4); for (let i = 0; i < 12; i++) k.glow(-36 + i * 6.6, 6.2, 5.2, WARM, 0.7); }); k.pop(); }
    people(k, r, o, 7, -58, -50, y); stream(k, r, o, -60, 1, 3, 5, y);
  },
  hilltown(k, o) {
    const { r } = o, y = 2.2; k.box(130, -5, -50.4, 460, 7.4, 1, k.mat('stone', tint(k, 0x8a8078))); lamps(k, r, o, -51.6, 19, 4, { y, lights: 2 }); railing(k, -50.4, y + 0.2, -80, 330, iron(k, 0x4a4a52), 0.9, 2.4); people(k, r, o, 12, -56, -52, y); groups(k, r, o, 5, -55, -52, y); for (let i = 0; i < some(o, 11); i++) boat(k, r, r.range(-30, 290), 0, r.range(-48, taken(o, -36, 9) ? -45 : -36), r.range(0.55, 1)); for (let i = 0; i < some(o, 5); i++) { const x = spot(o, 0, 260, 2); if (x !== null) stall(k, r, x, y, -55); }
    for (let i = 0; i < 90; i++) { const x = r.range(-70, 330), z = r.range(-160, -62), h = o.height(x, z); k.glow(x, h + 2.2, z, r.chance(0.8) ? WARM : 0xfff0d0, 0.9); if (i % 9 === 0) k.light(x, h + 3, z, WARM, 1.2, 16); }
  },
  beach(k, o) {
    const { r } = o, H = o.height; for (let i = 0; i < some(o, 9); i++) { const x = r.range(-20, 280); if (!open(o, x, 2)) continue; const z = r.range(-18, -4), y = H(x, z), c = r.pick([0xc84a4a, 0x3a7aa8, 0xd8a840, k.pal.accent]); k.strut([x, y, z], [x + 0.3, y + 2.3, z], 0.05, k.mat('wood', 0xc8b898), 4); k.cone(x + 0.3, y + 2, z, 1.5, 0.6, 9, k.mat('cloth', c, 0xf0e8d8, 0.1, 0, 1.2)); Q(k, x + 1, y + 0.25, x + 2.8, y + 0.4, z, k.mat('cloth', c, 0xf0e8d8, 0.05)); if (r.chance(0.4)) person(k, r, x + 1.6, y, z + 0.2, 1.7, { sit: true }); }
    for (let i = 0; i < some(o, 3); i++) { const x = spot(o, 0, 260, 3); if (x === null) continue; const z = r.range(-12, -5), y = H(x, z); for (let j = 0; j < 5; j++) k.strut([x + Math.cos(j * 1.26) * 0.7, y, z + Math.sin(j * 1.26) * 0.7], [x, y + 0.8, z], 0.09, k.mat('wood', 0x4a3224), 4); for (let j = 0; j < 3; j++) k.actor([{ pulse: 0.12, speed: 5 + j, phase: j }], () => k.cone(x + (j - 1) * 0.2, y + 0.3, z, 0.4, 1.4 + j * 0.3, 6, lit(k, j === 1 ? 0xffd070 : 0xff7a2a, 0.5))); k.lamp(x, y + 1, z, 0xff8a3a, 2.4, 16, 'candle'); for (let j = 0; j < 5; j++) person(k, r, x - 2.4 + j * 1.2 + (j > 2 ? 0.6 : 0), y, z + (j % 2 ? 1.2 : -1), 1.7, { sit: true }); }
    people(k, r, o, 5, -24, -14, 0.9); groups(k, r, o, 3, -20, -10, 1.4); const px = spot(o, 70, 230, 7), w = k.mat('wood', tint(k, 0x7a5c44)); if (px !== null) { for (let z = -16; z > -130; z -= 5) { for (const s of [-2.6, 2.6]) k.strut([px + s, -5, z], [px + s, 3.4, z], 0.22, w, 5); if (z % 3 === 0) { k.strut([px - 2.6, 3.4, z], [px - 2.6, 5.8, z], 0.07, iron(k), 4); k.glow(px - 2.6, 5.9, z, WARM, 1.1); } } k.box(px, 3.3, -73, 6, 0.35, 114, w); k.box(px, 3.6, -126, 11, 5, 9, k.mat('cozy', tint(k, 0xb8c4c8), WARM, 0.8)); k.gable(px, 8.6, -126, 11, 3.4, 9, k.mat('tile', tint(k, 0x8a3a3a)), 0.6); }
    for (let i = 0; i < 5; i++) k.glow(r.range(-60, 320), 1.6, r.range(-240, -160), r.pick([0xffffff, 0xffd090, 0x8affb0]), 1.6);
  },
  estate(k, o) {
    const { r } = o, path = k.mat('stone', tint(k, 0x5a5a62)); k.poly([[-150, 0.05, -30], [410, 0.05, -30], [410, 0.05, -34], [-150, 0.05, -34]], path); for (let x = 5; x < 300; x += 62) k.poly([[x, 0.05, -30], [x + 3, 0.05, -30], [x + 9, 0.05, -72], [x + 6, 0.05, -72]], path);
    lamps(k, r, o, -35, 25, 5.4, { lights: 1 }); benches(k, r, o, -35.4, 27); people(k, r, o, 9, -33.6, -30.4); groups(k, r, o, 6, -37, -30); trees(k, r, o, -42, 25, 0, false, 1.3); parked(k, r, o, -47, 5.6, 0.3); parked(k, r, o, -26.6, 7.4, 0.5);
    for (let i = 0; i < 9; i++) { const x = r.range(-20, 280); if (!open(o, x, 2, true)) continue; if (i % 3 === 0) dumpster(k, r, x, 0, -44.4); else bin(k, x, 0, -35.6); }
    const yard = [[8, 80], [140, 200]].map(([a, b]) => spot(o, a, b, 9)), cx = spot(o, 76, 180, 12); yard.forEach((x) => { if (x !== null) playground(k, r, x, -40.5); }); if (cx !== null && yard.every((x) => x === null || Math.abs(x - cx) > 21)) court(k, r, cx, -41); for (let i = 0; i < 7; i++) { const x = r.range(-20, 280); if (!open(o, x, 4)) continue; B(k, x, 0, -45.4, 5.4, 2.5, 3, k.mat('stone', tint(k, 0x6a6a70))); Q(k, x - 2.2, 0.1, x + 2.2, 2.1, -43.85, k.mat('metal', tint(k, r.pick([0x5a6a5a, 0x7a5a4a, 0x4a5a7a])))); if (r.chance(0.6)) graffiti(k, r, x - 1.9, 0.5, -43.8); }
  },
  citypark(k, o) {
    const { r } = o, path = k.mat('sand', tint(k, 0x8a7a68)), P = (x) => -33 + 5 * Math.sin(x * 0.035 + 1); for (let x = -120; x < 380; x += 4) { const a = P(x), b = P(x + 4), h0 = o.height(x, a) + 0.06, h1 = o.height(x + 4, b) + 0.06; k.poly([[x, h0, a + 1.7], [x + 4, h1, b + 1.7], [x + 4, h1, b - 1.7], [x, h0, a - 1.7]], path); }
    let i = 0; for (let x = -24; x < 290; x += 21, i++) { const z = P(x) - 2.6, y = o.height(x, z); k.at(x, y, z, 0, 1, () => lampPost(k, 0, 0, 4.4, WARM, { power: i % 2 ? 0 : 1.4 })); if (r.chance(0.65) && open(o, x + 5, 1, true)) benchAt(k, x + 5, o.height(x + 5, z), P(x + 5) - 2.7, r.chance(0.6), r); if (r.chance(0.4)) bin(k, x + 7, o.height(x + 7, z), P(x + 7) - 2.6); }
    for (let j = 0; j < some(o, 9); j++) { const z = -33 + r.range(-3, 3); walker(k, r, o, z, 0.15); } groups(k, r, o, 4, -44, -38, 0.2); for (let j = 0; j < 40; j++) k.glow(r.range(-40, 300), r.range(0.8, 3.4), r.range(-70, -36), 0xd8ff8a, 0.32, 'breathe');
  },
  railyard(k, o) {
    const { r } = o, rail = k.mat('metal', 0x8a90a4), tie = k.mat('wood', 0x3a2f2a), m = iron(k, 0x3a4050), Z = [-10, -16.5, -23, -31, -38, -45];
    for (const z of Z) { for (const s of [-0.75, 0.75]) B(k, 130, 0.12, z + s, 560, 0.2, 0.12, rail); for (let x = -110; x < 370; x += 1.7) B(k, x, 0, z, 0.42, 0.13, 2.4, tie); }
    for (let x = -116; x < 380; x += 38) { for (const z of [-6.8, -48.6]) B(k, x, 0, z, 0.32, 8.6, 0.32, m); B(k, x, 8.3, -27.7, 0.3, 0.35, 42, m); for (const z of Z) { wire(k, [x, 7.2, z], [x + 38, 7.2, z], 0.5, m, 6); k.strut([x, 8.2, z], [x, 7.2, z], 0.04, m, 3); } if (((x + 40) / 38) % 2 === 0) { k.light(x, 7.6, -20, 0xffc890, 1.7, 24); } k.glow(x, 7.8, -14, 0xffc890, 1.8); k.glow(x, 7.8, -34, 0xffc890, 1.6); }
    const wagon = (x, z, c) => { k.box(x, 1.1, z, 12.4, 3, 2.7, k.mat('metal', tint(k, c, 0.15))); Q(k, x - 1.5, 1.3, x + 1.5, 3.8, z + 1.38, k.mat('metal', shade(c, 0.7))); for (const s of [-4.4, -3.2, 3.2, 4.4]) disc(k, x + s, 0.62, z + 1, 0.46, 9, iron(k, 0x15171f)); B(k, x, 0.75, z, 12.6, 0.35, 2, iron(k, 0x1a1c25)); if (r.chance(0.6)) graffiti(k, r, x + r.pick([-5.4, 1.9]), 1.5, z + 1.42); };
    for (const z of [-38, -45]) { let x = r.range(-60, -20); while (x < 300) { const n = r.int(3, 7), c = r.pick([0x7a4a3a, 0x4a5a6a, 0x6a6a5a, 0x8a5a3a]); for (let i = 0; i < n; i++, x += 13.2) wagon(x, z, c); x += r.range(20, 60); } }
    for (let i = 0; i < 9; i++) { const x = r.range(-20, 290), z = r.pick(Z) + 2.4, c = r.pick([0xff3a34, 0x4aff9a, 0xffb83a]); B(k, x, 0, z, 0.1, 3, 0.1, m); B(k, x, 3, z, 0.44, 1, 0.25, iron(k, 0x12141c)); k.sphere(x, 3.6, z + 0.15, 0.13, lit(k, c, 0.9), { n: 6, rows: 4 }); k.glow(x, 3.6, z + 0.25, c, 1.2, r.chance(0.2) ? 'blink' : 'steady'); }
    const c = tint(k, r.pick([0xb03a34, 0x2f5a8a, 0xd0a83a, 0x9aa4b0]), 0.1); for (const [z, v, off] of [[-23, 13, 0.2], [-31, -9, 0.7]]) { k.push(); k.translate(130, 0, z); k.actor([{ drift: [v, 0, 0], span: 620, offset: off }], () => { for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 18.6; k.box(x, 1, 0, 18, 3.2, 2.8, k.mat('metal', c)); Q(k, x - 9, 1.2, x + 9, 1.6, 1.42, k.mat('metal', 0xe8e4dc)); for (let j = 0; j < 8; j++) Q(k, x - 8 + j * 2.05, 2.3, x - 6.6 + j * 2.05, 3.5, 1.43, lit(k, r.chance(0.85) ? 0xffe2a8 : 0x4a4038, r.chance(0.85) ? 0.35 : 0)); k.light(x, 2, 4, 0xffd8a0, 0.9, 9); } k.glow(Math.sign(v) * 56, 1.8, 0.6, 0xffffff, 2.4); k.ray(Math.sign(v) * 56, 2, 0, [Math.sign(v), -0.03, 0], 34, 0.3, 4, 0xfff4d8, { strength: 0.45 }); }); k.pop(); }
    people(k, r, o, 3, -53, -50);
  },
  desertroad(k, o) {
    const { r } = o, road = k.mat('road', 0x23252f), w = k.mat('matte', 0xc8a850), g = (x, z) => o.height(x, z); k.poly([[-160, 0.12, -21.5], [420, 0.12, -21.5], [420, 0.12, -30.5], [-160, 0.12, -30.5]], road); for (let x = -120; x < 380; x += 9) k.poly([[x, 0.16, -25.9], [x + 4, 0.16, -25.9], [x + 4, 0.16, -26.1], [x, 0.16, -26.1]], w); for (const z of [-21.9, -30.1]) k.poly([[-160, 0.16, z + 0.08], [420, 0.16, z + 0.08], [420, 0.16, z - 0.08], [-160, 0.16, z - 0.08]], k.mat('matte', 0x9a9890));
    stream(k, r, o, -23.8, 1, 3, 15, 0.14); stream(k, r, o, -28.2, -1, 2, 17, 0.14); const p = k.mat('wood', 0x4a382e); for (let x = -110; x < 380; x += 30) { const y = Math.min(0, g(x, -36)); B(k, x, y, -36, 0.28, 9 - y, 0.28, p); B(k, x, 8.2, -36, 2.8, 0.2, 0.2, p); for (const s of [-1.2, 0, 1.2]) wire(k, [x + s, 8.5, -36], [x + 30 + s, 8.5, -36], 0.9, iron(k, 0x14161e), 7); }
    for (const [t, x] of (o.region && o.region !== 'america' ? [[ROADS[o.region][2], r.range(30, 60)], [ROADS[o.region][0], r.range(120, 160)]] : [['66', r.range(30, 60)], ['MOTEL 3 MI', r.range(120, 160)], ['LAST GAS', r.range(200, 240)]])) { if (!open(o, x, 5)) continue; for (const s of [-1.6, 1.6]) B(k, x + s, 0, -33, 0.16, 2.8, 0.16, p); board(k, t, x, 2.9, -33, 0.16, 0xffe0a0, { pad: 1.6, glow: 0.25 }); }
    for (let i = 0; i < 14; i++) { const x = r.range(-40, 300), z = r.range(-20, -8); k.blob(x, g(x, z) + 0.3, z, r.range(0.4, 0.9), k.mat('leaf', tint(k, 0x7a6a44), 0x9a8a5a, 0.4, 0.2), { n: 6, rows: 4 }); }
  },
};

function playground(k, r, x, z) {
  const a = k.mat('metal', tint(k, 0xc04a3a, 0.1)), b = k.mat('metal', tint(k, 0x3a6aa8, 0.1)), y = k.mat('metal', tint(k, 0xd8a83a, 0.1)); k.poly([[x - 9, 0.06, z + 3], [x + 9, 0.06, z + 3], [x + 9, 0.06, z - 4], [x - 9, 0.06, z - 4]], k.mat('sand', tint(k, 0x9a8464)));
  for (const s of [-3, 3]) { k.strut([x - 5 + s, 0, z + 1], [x - 5 + s, 3, z], 0.09, a, 5); k.strut([x - 5 + s, 0, z - 1], [x - 5 + s, 3, z], 0.09, a, 5); } k.strut([x - 8, 3, z], [x - 2, 3, z], 0.09, a, 5); for (const s of [-1.3, 1.3]) { k.push(); k.translate(x - 5 + s, 3, z); k.actor([{ swing: [1, 0, 0], amp: s > 0 ? 0.22 : 0.1, speed: 1.7, phase: s }], () => { for (const q of [-0.3, 0.3]) k.strut([q, 0, 0], [q, -2.2, 0], 0.025, iron(k), 3); B(k, 0, -2.3, 0, 0.7, 0.08, 0.3, k.mat('wood', 0x4a3a2e)); }); k.pop(); }
  for (const q of [[1, 1], [3, 1], [1, -1], [3, -1]]) B(k, x + 1 + q[0], 0, z + q[1], 0.12, 3.4, 0.12, y); B(k, x + 3, 1.7, z, 2.2, 0.12, 2.2, b); k.hip(x + 3, 3.4, z, 2.3, 1.1, 2.3, a, 0.2, 0.1); k.poly([[x + 4.1, 1.8, z + 0.5], [x + 7.2, 0.25, z + 0.5], [x + 7.2, 0.25, z - 0.5], [x + 4.1, 1.8, z - 0.5]], y); for (let i = 0; i < 5; i++) k.strut([x + 1.2, 0.3 + i * 0.33, z + 1], [x + 1.2, 0.3 + i * 0.33, z - 1], 0.04, b, 3);
}
// Cage court with one lamp and a few players.
function court(k, r, x, z) {
  const m = iron(k, 0x5a6274), W = 11; k.poly([[x - W, 0.06, z + 5], [x + W, 0.06, z + 5], [x + W, 0.06, z - 5], [x - W, 0.06, z - 5]], k.mat('stone', tint(k, 0x7a4438))); const l = k.mat('matte', 0xc8c4b8); for (const s of [-W + 0.4, 0, W - 0.4]) k.poly([[x + s - 0.07, 0.08, z + 4.7], [x + s + 0.07, 0.08, z + 4.7], [x + s + 0.07, 0.08, z - 4.7], [x + s - 0.07, 0.08, z - 4.7]], l);
  for (let u = -W; u <= W; u += 2.75) B(k, x + u, 0, z - 5, 0.1, 4.2, 0.1, m); for (let i = 0; i < 44; i++) { const u = x - W + i * 0.5; k.strut([u, 0, z - 5], [u + 0.5, 4.2, z - 5], 0.014, m, 3); k.strut([u + 0.5, 0, z - 5], [u, 4.2, z - 5], 0.014, m, 3); } Q(k, x - W, 4.1, x + W, 4.2, z - 4.95, m);
  for (const s of [-1, 1]) { B(k, x + s * (W - 0.6), 0, z, 0.2, 3.6, 0.2, m); B(k, x + s * (W - 1.3), 2.9, z, 0.1, 1.3, 1.9, k.mat('matte', 0xd8d8d8)); k.push(); k.translate(x + s * (W - 1.7), 3.05, z); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, 0.28, 0.035, lit(k, 0xe06a2a, 0.1), 9); k.pop(); }
  B(k, x - 3, 0, z - 5.4, 0.2, 8, 0.2, m); slab(k, x - 3, 8, z - 4.6, 1.6, 0.25, 0.8, m, lit(k, 0xf0f4ff, 0.9)); k.glow(x - 3, 7.9, z - 4.4, 0xf0f4ff, 2.6); k.light(x - 2, 6.8, z, 0xe8f0ff, 2.4, 19); for (let i = 0; i < 6; i++) person(k, r, x + r.range(-W + 2, W - 2), 0.05, z + r.range(-3, 3.5), 1.8, { coat: r.pick([0xb03a3a, 0x3a5a9a, 0xd8d0c0]) });
  k.push(); k.translate(x + 2, 0.2, z + 1); k.actor([{ bob: [0.2, 0.9, 0], speed: 6 }], () => k.sphere(0, 1, 0, 0.14, lit(k, 0xe07a30, 0.1), { n: 6, rows: 4 })); k.pop();
}

export function dress(k, o) {
  o.life = o.tags?.life;
  // What a song asked for stands in the light.
  if (o.life !== undefined) for (const p of o.placed) if (p.role === 'hero') { const y = p.y ?? o.height(p.x, p.z), h = p.h * p.scale; k.light(p.x - p.r * 0.5, y + 3 + h * 0.45, p.z + p.r * 0.9 + 9, k.pal.window, (1 + 0.5 * o.life) * (o.snow ? 0.5 : 1), 20 + h * 0.7); }
  const f = D[o.place]; if (!f) return;
  const r = k.r; k.r = o.r; try { f(k, o); } catch (err) { console.warn(`dressing ${o.place}: ${err.message}`); } k.r = r;
}
