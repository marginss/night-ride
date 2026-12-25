import { mixColor, shade } from '../kit.js';
import east from './structures-east.js';
import ancient from './structures-ancient.js';
import sacred from './structures-sacred.js';
import rural from './structures-rural.js';

const STONE = 0x6d7384, DARK = 0x4a4f61;

function castle(k, o) {
  const { r } = o, stone = mixColor(STONE, k.pal.ground, 0.25), wall = k.mat('stone', stone, DARK), trim = k.mat('stone', shade(stone, 1.25)), dark = k.mat('stone', shade(stone, 0.62));
  const roofC = r.pick([0x3a4a78, 0x6a3148, 0x2f5a5c, 0x54406e]), roof = k.mat('tile', roofC, shade(roofC, 0.6)), lit = k.mat('cozy', stone, k.pal.window, 0.55);
  const tower = (x, z, rad, h, cone) => {
    k.cyl(x, 0, z, rad * 1.12, rad, h * 0.12, 12, dark); k.cyl(x, h * 0.12, z, rad, rad * 0.93, h * 0.88, 12, wall);
    for (let i = 0; i < Math.floor(h / 6); i++) { // slit windows glowing from inside
      const y = 4 + i * 5.5 + r(); k.box(x + rad * 0.2 * r.sign(), y, z + rad * 0.93, 0.55, 1.7, 0.35, k.mat('glow', k.pal.window, k.pal.window, 0.6)); k.box(x + 0, y - 0.35, z + rad * 0.9, 1.5, 0.3, 0.5, trim);
    }
    k.cyl(x, h, z, rad * 0.95, rad * 1.24, 1.2, 12, trim); k.cyl(x, h + 1.2, z, rad * 1.24, rad * 1.24, 1, 12, wall);
    if (cone) { k.cone(x, h + 2.4, z, rad * 1.4, rad * 2.9, 12, roof); k.cyl(x, h + 1.8, z, rad * 0.9, rad * 0.9, 0.9, 10, k.mat('glow', k.pal.window, k.pal.window, 0.35));
      const t = h + 2.4 + rad * 2.9; k.strut([x, t - 0.5, z], [x, t + 3, z], 0.09, trim); k.hinge(x, t, z, [{ swing: [0, 1, 0], amp: 0.35, speed: 1.3, phase: r() * 6 }], () => k.poly([[x, t + 2.9, z], [x, t + 1.5, z], [x + 2.6, t + 2.1, z]], k.mat('cloth', k.pal.accent, k.pal.accent, 0.3, 0.3))); }
    else for (let i = 0; i < 8; i += 1) { const a = (i / 8) * 6.283; k.box(x + Math.cos(a) * rad * 1.15, h + 2.2, z + Math.sin(a) * rad * 1.15, 0.9, 1.1, 0.9, wall); }
    k.glow(x, h * 0.7, z + rad + 0.4, k.pal.window, 2.2, 'candle', 0.35);
  };
  const wallRun = (x0, x1, z, h) => { const w = x1 - x0; k.box((x0 + x1) / 2, 0, z, w, h, 2, wall); k.box((x0 + x1) / 2, h, z + 0.4, w, 0.5, 2.6, trim); for (let x = x0 + 0.8; x < x1; x += 1.9) k.box(x, h + 0.5, z + 1.1, 1, 1.1, 0.6, wall); };
  wallRun(-19, 19, 8, 8); wallRun(-17, 17, -9, 9);
  tower(-19, 8, 3.1, 14, true); tower(19, 8, 3.1, 13, true); tower(-17, -9, 2.8, 17, r.chance(0.5)); tower(17, -9, 2.8, 16, r.chance(0.5));
  // keep
  k.box(0, 0, -3, 17, 19, 12, lit); k.box(0, 19, -3, 18.4, 0.8, 13.4, trim); k.hip(0, 19.8, -3, 17, 7.5, 12, roof, 0.4, 0.45);
  tower(-7.5, 1.5, 2.5, 25, true); tower(8, -7, 3.4, 33 + r.range(-3, 5), true); tower(5, 3.5, 1.7, 21, true);
  // gatehouse
  k.box(-4, 0, 9, 3.4, 11, 4, wall); k.box(4, 0, 9, 3.4, 11, 4, wall); k.box(0, 6.6, 9, 5, 4.4, 4, wall); k.box(0, 0, 9.4, 4.8, 6.6, 0.4, k.mat('wood', 0x4a3428)); k.gable(0, 11, 9, 11.8, 3.6, 4, roof);
  for (const x of [-6.4, 6.4]) k.lamp(x, 5.2, 11.4, 0xffa64d, 2, 17, 'candle');
  k.light(0, 24, 8, k.pal.window, 1.2, 26);
}

function lighthouse(k, o) {
  const { r } = o, a = r.pick([0xb8433f, 0x2f4f86, 0x2c6b66]), h = r.range(23, 30), white = k.mat('brick', 0xc9cad2, 0x9a9cab), band = k.mat('brick', a, shade(a, 0.6)), iron = k.mat('metal', 0x2a2f3c);
  const n = 6, at = (t) => 4.1 - 1.5 * t;
  for (let i = 0; i < n; i++) k.cyl(0, (h * i) / n, 0, at(i / n), at((i + 1) / n), h / n, 14, i % 2 ? white : band);
  for (let i = 0; i < 4; i++) k.box(0.6 * r.sign(), 4 + i * 5.4, at((4 + i * 5.4) / h) - 0.1, 0.8, 1.5, 0.4, k.mat('glow', k.pal.window, k.pal.window, 0.6));
  k.cyl(0, h, 0, 3.7, 3.7, 0.5, 14, iron);
  for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283; k.strut([Math.cos(t) * 3.5, h + 0.5, Math.sin(t) * 3.5], [Math.cos(t) * 3.5, h + 1.6, Math.sin(t) * 3.5], 0.06, iron, 3); }
  k.push(); k.translate(0, h + 1.6, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, 3.5, 0.07, iron, 18); k.pop();
  k.cyl(0, h + 0.5, 0, 1.9, 1.9, 3.1, 10, k.mat('glow', 0xffe9b0, 0xffe9b0, 0.55)); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; k.strut([Math.cos(t) * 2, h + 0.5, Math.sin(t) * 2], [Math.cos(t) * 2, h + 3.6, Math.sin(t) * 2], 0.1, iron, 3); }
  k.cone(0, h + 3.6, 0, 2.7, 2.2, 12, band); k.sphere(0, h + 6, 0, 0.35, iron);
  k.actor([{ spin: [0, 1, 0], speed: 0.42 }], () => { for (const s of [1, -1]) k.ray(0, h + 2, 0, [s, -0.03, 0], 85, 0.6, 9, 0xffe2a0, { strength: 0.42 }); });
  k.lamp(0, h + 2, 0, 0xffe2a0, 2.6, 40);
  // keeper's cottage
  k.at(8.5, 0, 1.5, -0.25, 1, () => { k.box(0, 0, 0, 8, 3.6, 5.4, k.mat('cozy', 0x9da0ab, k.pal.window, 0.8)); k.gable(0, 3.6, 0, 8, 2.7, 5.4, k.mat('tile', shade(a, 0.8)), 0.5, white); k.box(2.5, 4.6, -0.6, 0.9, 2.8, 0.9, band); k.lamp(-3.2, 2.6, 3.4, 0xffb45e, 0.8, 9, 'candle'); });
}

// The renderer has 24 light slots, so each structure keeps only its strongest few.
const LIGHTS = { hero: 8, mid: 3, near: 3, scatter: 0 };
const capped = (a) => ({ ...a, build(k, o) {
  const n = k.lights.length; a.build(k, o); const own = k.lights.splice(n), max = LIGHTS[o.role] ?? 3;
  k.lights.push(...own.sort((p, q) => q.e * q.r - p.e * p.r).slice(0, max));
} });

export default [
  { id: 'castle', name: 'Castle', size: [44, 44, 26], roles: ['hero'], tags: { medieval: 1, fantasy: 0.9, epic: 0.7, ancient: 0.4, romance: 0.3 }, build: castle },
  { id: 'lighthouse', name: 'Lighthouse', size: [18, 36, 12], roles: ['hero', 'mid'], tags: { harbor: 1, ocean: 0.9, lonely: 0.7, hope: 0.6, water: 0.6, storm: 0.3 }, build: lighthouse },
  ...east, ...ancient, ...sacred, ...rural,
].map(capped);
