// Song props, part one: fame, stages and instruments.
import { mixColor, shade } from '../kit.js';
import * as S from './songs-kit.js';
import love from './songs2.js';
import places from './songs3.js';

const { TAU, tint, soft, glowMat, tubeLight, gold, chrome, ell, curve, flip, scaleTo, card, plate, puff, neon, disc, annulus, quad, stroke, person, HEART, STAR, at } = S;
const FLASH = 0xeaf1ff;

function paparazzi(k, o) {
  const { r } = o, ink = k.mat('matte', 0x0b0c13), ink2 = k.mat('matte', 0x161824), rim = k.mat('matte', 0x252a3b), near = o.role === 'near';
  if (near) { S.velvet(k, [[-1.6, 0.4], [1.2, 0]], 1.5); k.glow(1.2, 1.7, 0.2, 0xffc65c, 0.7, 'breathe', 0.5); return; }
  if (o.role === 'hero') k.scale(1.22);
  const W = o.role === 'mid' ? 9 : 17, rows = [[1.2, 0, 0.3], [-0.8, 1.1, 0.65], [-2.8, 2.2, 1], [-4.8, 3.4, 1.3]];
  for (const [z, y] of rows.slice(1)) { k.box(0, 0, z, W * 2 - 2, y, 1.9, ink2); k.box(0, y - 0.12, z + 0.97, W * 2 - 2, 0.1, 0.06, rim); }
  const flash = (x, y, z, big) => { quad(k, x, y, z + 0.06, 0.34, 0.24, glowMat(k, FLASH, 0.35)); k.glow(x, y, z + 0.5, FLASH, big ? r.range(3.4, 4.6) : r.range(1.7, 2.8), 'strobe', big ? 1 : 1.1); };
  rows.forEach(([z, y], row) => {
    for (let x = -W + 1 + r(); x < W - 0.6; x += r.range(1.45, 2.1)) {
      const h = r.range(2.9, 3.5), up = r.chance(0.2), m = row === 0 ? ink : row > 1 && r.chance(0.6) ? rim : ink2;
      const lean = r.range(-0.12, 0.12); k.push(); k.translate(x, y, z + r.range(-0.2, 0.2)); k.rotateZ(lean);
      // both hands on a camera, in front of the face or held overhead
      person(k, 0, 0, 0, h, m, { kind: r.chance(0.4) ? 'body' : 'bust', arms: up ? [[2.6, 2.9], [2.6, 3.3]] : [[0.5, 3.6], [0.5, 3.6]] });
      const cy = up ? h * 1.13 : h * 0.9, cx = up ? 0 : 0.08; quad(k, cx, cy + 0.02, 0.3, 0.66, 0.4, ink); card(k, ell(cx, cy, 0.19, 0.19, 6), 0.34, k.mat('metal', 0x6d7aa0)); quad(k, cx + 0.12, cy + 0.32, 0.28, 0.32, 0.24, rim);
      if (r.chance(0.72)) flash(cx + 0.12, cy + 0.34, 0.3, r.chance(0.18)); else if (r.chance(0.25)) quad(k, cx - 0.2, cy + 0.08, 0.36, 0.1, 0.1, glowMat(k, 0xff3344, 0.3));
      k.pop();
    }
  });
  // old press flashbulbs in round reflectors, on tall stands
  for (let i = 0; i < (W > 15 ? 5 : 3); i++) { const x = -W + 2 + ((W * 2 - 4) * (i + r.range(0.2, 0.8))) / (W > 15 ? 5 : 3), y = r.range(7.4, 9.6), z = -5.2; k.strut([x, 0, z], [x, y, z], 0.09, rim, 4); disc(k, x, y, z, 0.25, 0.5, 10, chrome(k), glowMat(k, 0xffe7b8, 0.08), 0.95); quad(k, x, y, z + 0.55, 0.3, 0.3, glowMat(k, 0xfff3d6, 0.5)); k.glow(x, y, z + 0.7, 0xfff0cf, 1.6, 'steady', 0.55); k.glow(x, y, z + 0.8, FLASH, 4.4, 'strobe', 0.5); }
  // step ladders at the back
  for (const s of [-1, 1]) { const x = s * r.range(W * 0.4, W * 0.75); for (const e of [-0.5, 0.5]) k.strut([x + e * 1.7, 0, 2.2], [x + e, 4.2, 1.8], 0.07, rim, 3); for (let i = 1; i < 5; i++) k.box(x, i * 0.9, 2, 1.7 - i * 0.16, 0.08, 0.3, rim); }
  const P = []; for (let x = -W; x <= W + 0.1; x += W > 15 ? 3.8 : 4) P.push([x, 3.6]); S.velvet(k, P, 1.9);
  k.box(0, 0, 6, W * 2.1, 0.12, 3.4, soft(k, 0xa5122f, 0.5)); k.box(0, 0.12, 4.35, W * 2.1, 0.05, 0.12, glowMat(k, 0xffb457, 0.3));
  k.light(-W * 0.55, 3, 6.5, 0xffb060, 1.3, 13); k.light(W * 0.55, 3, 6.5, 0xffb060, 1.3, 13); k.light(0, 6, 3, FLASH, 0.7, 16, 'strobe');
}

function redcarpet(k, o) {
  const { r } = o, red = soft(k, 0xc4142f, 0.62), redLo = soft(k, 0x8d0d24, 0.5), st = k.mat('marble', tint(k, 0x8a8794), 0x555566), dk = k.mat('matte', 0x161522), n = 9, steps = r.int(7, 10);
  for (let i = 0; i < steps; i++) { const z = 7 - i * 1.15, w = 25 - i * 0.35; k.box(0, i * 0.55, z - 3, w, 0.55, 7, st); k.box(0, i * 0.55 + 0.02, z + 0.53, 8.4, 0.57, 0.12, redLo); k.box(0, (i + 1) * 0.55, z - 3, 8.4, 0.05, 7, red); for (const s of [-1, 1]) k.box(s * 4.35, (i + 1) * 0.55, z, 0.16, 0.08, 1.15, glowMat(k, 0xffb457, 0.4)); }
  const top = steps * 0.55, zb = 7 - steps * 1.15 - 3; k.box(0, 0.01, 10, 8.4, 0.06, 5.5, red);
  // entrance: pillars, drapes, glowing doorway, starred pediment
  k.box(0, top, zb - 2.5, 24, 14, 2, dk); const door = 5;
  k.box(0, top, zb - 1.45, door * 2, 9.4, 0.1, glowMat(k, 0xffc06a, 0.32));
  for (let i = 0; i < 7; i++) quad(k, -door + 0.7 + (i * (door * 2 - 1.4)) / 6, top + 4.7, zb - 1.35, 0.16, 9.4, k.mat('wood', 0x3a1f18));
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const t = i / 5, x = s * (door - 0.2 - i * 0.62); plate(k, [[x - 0.4, top + 9.6], [x + 0.4, top + 9.6], [s * (door - 0.1 - i * 0.13) + 0.24, top + 3.6 + t * 1.2], [s * (door - 0.1 - i * 0.13) - 0.24, top + 3.6 + t * 1.2]], zb - 1.2, zb - 0.95 + (i % 2) * 0.2, i % 2 ? red : redLo); }
    k.box(s * 4.7, top, zb - 1, 0.9, 3.7, 0.5, redLo);
    for (const x of [6.4, 10.6]) { k.cyl(s * x, top, zb - 0.6, 0.85, 0.72, 10.2, 12, st); k.box(s * x, top + 10.2, zb - 0.6, 2.2, 0.6, 2, st); k.glow(s * x, top + 1, zb + 0.6, 0xffc277, 1.7, 'steady', 0.5); }
    // golden statuettes
    const g = gold(k), x = s * 8.5; k.cyl(x, top, zb + 0.8, 1, 0.9, 1.4, 10, k.mat('stone', 0x15151d)); k.lathe(x, top + 1.4, zb + 0.8, [[0.35, 0], [0.3, 0.6], [0.5, 1.9], [0.42, 2.6], [0.72, 3.7], [0.6, 4.1], [0.2, 4.3], [0.36, 4.7], [0.3, 5.2], [0, 5.45]], 8, g); k.light(x, top + 2, zb + 4, 0xffc05c, 2.2, 9); }
  k.box(0, top + 10.8, zb - 1, 25, 1.1, 3, st); const ped = [[-12.4, 0], [12.4, 0], [0, 4.4]].map(([x, y]) => [x, y + top + 11.9]); plate(k, ped, zb - 2, zb + 0.3, dk, st); S.bulbs(k, scaleTo(ped, 0.93, 0, top + 13.3), 0.95, 0.24, 0xffd691, true, 3, zb + 0.4);
  plate(k, at(STAR, 0, top + 13.6, 1.35), zb + 0.3, zb + 0.6, glowMat(k, 0xffd15e, 0.45)); k.glow(0, top + 13.6, zb + 1, 0xffc65c, 3.4, 'breathe', 0.7);
  const word = o.text || r.pick(['PREMIERE', 'TONIGHT', 'GALA', 'SUPERSTAR', 'FAME']); S.neonText(k, word, 0, top + 10.95, zb + 0.65, 0.95, tubeLight(k, k.pal.accent2), 0.09);
  for (const s of [-1, 1]) { S.velvet(k, [[s * 5.4, 12], [s * 5.4, 9], [s * 5.8, 5.9]].map(([x, z]) => [x, z]), 2); S.velvet(k, [[s * 5.4, 12.3], [s * 9.2, 12.3], [s * 13, 12.3]], 2);
    k.ray(s * 13.5, 1, zb, [s * 0.18, 1, -0.1], 62, 0.9, 5.5, mixColor(0xfff0d0, k.pal.accent, 0.25), { strength: 0.42, amp: 0.28, speed: 0.32 }); k.cyl(s * 13.5, 0, zb, 1.1, 1, 1.6, 10, dk); }
  // a star in a gown on her way up, press on both sides
  const gown = r.pick([0xf3e3c4, k.pal.accent2, 0xd8dcee]); k.push(); k.translate(0.8, 1.7, 6); person(k, 0, 0, 0, 4.1, soft(k, gown, 0.7), { kind: 'gown', arms: [[0.7, -0.9], [2.4, 2.9]] }); k.pop(); person(k, -1.4, 1.7, 5.9, 4.4, k.mat('matte', 0x0a0a11));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = s * r.range(7, 14.5), h = r.range(2.8, 3.4); person(k, x, 0, 10.3 + r.range(-0.8, 0.8), h, k.mat('matte', 0x0c0d15), { kind: 'bust', arms: [[0.5, 3.4], [0.5, 3.4]] }); if (i % 2) k.glow(x, h * 0.93, 11.6, FLASH, r.range(1.3, 2.4), 'strobe', 0.65); }
  k.light(0, top + 4, zb + 5, 0xffc27a, 2.2, 20); k.light(0, 5, 13, 0xffd9b0, 1.6, 17);
}

function limo(k, o) {
  const { r } = o, L = r.range(12.5, 16), paint = r.pick([0x11121b, 0x11121b, 0xd9dbe6, 0x3a1030]), go = () => { S.car(k, { L, paint, kind: 'limo', inside: r.pick([k.pal.accent, 0xffc27a, k.pal.accent2]) }); for (const s of [-1, 1]) { k.strut([L / 2 - 0.7, 1.2, s], [L / 2 - 0.7, 1.9, s], 0.03, chrome(k), 3); k.hinge(L / 2 - 0.7, 0, s, [{ swing: [0, 1, 0], amp: 0.3, speed: 5 }], () => quad(k, L / 2 - 1, 1.74, s, 0.55, 0.3, soft(k, k.pal.accent, 0.8))); } k.box(0, 0.14, 0, L * 0.7, 0.06, 2.3, glowMat(k, k.pal.accent, 0.2)); k.glow(-L * 0.2, 0.25, 1.6, k.pal.accent, 2.4, 'steady', 0.35); k.glow(L * 0.15, 0.25, 1.6, k.pal.accent, 2.4, 'steady', 0.35); };
  if (o.role === 'mover') k.actor([{ drift: [9, 0, 0], span: 420, offset: r() }], go);
  else k.at(0, 0, 0, 0, 1.45, () => { go(); // the chauffeur holds the door
    person(k, -L * 0.28, 0, 1.9, 1.9, k.mat('matte', 0x07070c)); person(k, -L * 0.18, 0, 2.1, 1.85, soft(k, 0xe9dcc6, 0.55), { kind: 'gown' }); k.light(0, 3.4, 3.4, 0xffd9a8, 1.6, 11); });
}

function truss(k, a, b, w, m) { const h = [0, w, 0]; k.strut(a, b, 0.09, m, 3); const up = (p) => [p[0] + (a[1] === b[1] ? 0 : w), p[1] + (a[1] === b[1] ? w : 0), p[2]]; k.strut(up(a), up(b), 0.09, m, 3); const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(l / w)); for (let i = 0; i < n; i++) { const f = (t) => a.map((v, j) => v + (b[j] - v) * t), p = f(i / n), q = f((i + 1) / n); k.strut(i % 2 ? up(p) : p, i % 2 ? q : up(q), 0.05, m, 3); } }
function crowdLine(k, r, W, z, n, { h = 3, phones = 0.12, col = 0x0a0b12, y = 0, arms = 0.5 } = {}) {
  const m = k.mat('matte', col), groups = 4;
  for (let g = 0; g < groups; g++) k.actor([{ bob: [0, 0.13 * h / 3, 0], speed: 4.4 + g * 0.23, phase: g * 1.7 }], () => {
    for (let i = g; i < n; i += groups) { const x = -W + (2 * W * (i + r.range(0.1, 0.9))) / n, zz = z + r.range(-0.7, 0.7), H = h * r.range(0.85, 1.12), up = r.chance(arms); const hands = person(k, x, y - 0.1, zz, H, m, { kind: 'bust', arms: up ? [r.chance(0.7) ? [r.range(2.2, 2.9), r.range(2.6, 3.5)] : null, r.chance(0.8) ? [r.range(2.2, 2.9), r.range(2.6, 3.5)] : null] : [null, null] });
      const hd = hands[0] || hands[1]; if (hd && r.chance(phones * 2)) { quad(k, hd[0], hd[1] + 0.12, zz + 0.1, 0.24, 0.38, glowMat(k, 0xdce9ff, 0.5)); k.glow(hd[0], hd[1] + 0.15, zz + 0.2, 0xcfe2ff, 0.9, 'steady', 0.5); } }
  });
}
function speakerBox(k, x, y, z, w, h, d, cones, c, r) {
  const cab = soft(k, 0x2b2d3d, 0.2), ringM = k.mat('metal', tint(k, 0x8b94b2)), coneM = k.mat('metal', 0x464b62), hot = tubeLight(k, c, 'beat'); k.box(x, y, z, w, h, d, cab); for (const [a, b] of [[-1, 0], [1, 0]]) k.box(x + a * (w / 2 - 0.08), y, z + d / 2, 0.14, h, 0.14, ringM);
  for (const [cy, rad] of cones) k.at(x, y + h * cy, z + d / 2, 0, 1, () => { annulus(k, 0, 0, 0.05, rad * 0.86, rad, 18, ringM); annulus(k, 0, 0, 0.09, rad * 0.76, rad * 0.86, 18, hot); k.actor([{ pulse: 0.045, speed: 8, phase: 0 }, { bob: [0, 0, 0.12 * rad], speed: 8 }], () => { k.push(); k.rotateX(Math.PI / 2); k.cyl(0, -0.25 * rad, 0, rad * 0.3, rad * 0.82, 0.3 * rad, 16, coneM, null); k.pop(); k.sphere(0, 0, -0.08 * rad, rad * 0.32, k.mat('metal', 0x687090), { rz: rad * 0.2, n: 10, rows: 5 }); }); });
}

function stage(k, o) {
  const { r } = o, tr = k.mat('metal', tint(k, 0x7d86a0)), dk = k.mat('matte', 0x12131d), A = k.pal.accent, B = k.pal.accent2, W = 15, H = r.range(14, 17);
  k.box(0, 0, -3, W * 2 + 2, 2.6, 12, dk); k.box(0, 2.5, 3.05, W * 2 + 2, 0.14, 0.1, glowMat(k, A, 0.5)); for (let x = -W; x <= W; x += 2) k.box(x, 0, 3.05, 0.1, 2.5, 0.08, k.mat('metal', 0x333849));
  for (const s of [-1, 1]) for (const z of [2.5, -8]) truss(k, [s * W, 0, z], [s * W, H, z], 0.9, tr);
  truss(k, [-W, H, 2.5], [W, H, 2.5], 1.1, tr); truss(k, [-W, H, -8], [W, H, -8], 1.1, tr);
  const roof = curve([[-W - 1.5, H + 1], [-W * 0.5, H + 3.8], [0, H + 4.8], [W * 0.5, H + 3.8], [W + 1.5, H + 1]], 3); for (let i = 0; i + 1 < roof.length; i++) k.poly([[...roof[i], 3.4], [...roof[i + 1], 3.4], [...roof[i + 1], -9], [...roof[i], -9]], dk); neon(k, roof, 3.45, 0.12, tubeLight(k, B, 'beat'));
  // LED wall with side wings
  k.box(0, 3.6, -8, 17, H - 5, 0.4, k.mat('screen', A, B, 0.55)); for (const s of [-1, 1]) k.at(s * 11.6, 3.6, -6.6, -s * 0.45, 1, () => k.box(0, 0, 0, 4.6, H - 5.5, 0.3, k.mat('screen', B, A, 0.45)));
  k.box(0, 2.6, -5, 9, 1.5, 3, dk); k.box(0, 4.05, -3.45, 9, 0.08, 0.08, glowMat(k, B, 0.5));
  const ink = k.mat('matte', 0x07070c); // band in front of the wall
  k.actor([{ swing: [0, 0, 1], amp: 0.05, speed: 2.4 }], () => { const h = person(k, 0, 2.6, 0.4, 4, ink, { arms: [[2.5, 2.9], [0.7, 2.6]] }); quad(k, h[1][0] - 0.2, h[1][1] + 0.2, 0.6, 0.25, 0.5, chrome(k)); }); k.strut([0.7, 2.6, 0.7], [0.7, 5.6, 0.7], 0.05, tr, 3);
  for (const s of [-1, 1]) k.actor([{ swing: [0, 0, 1], amp: 0.07, speed: 2.9, phase: s }], () => { const x = s * 5.2; person(k, x, 2.6, -0.6, 3.8, ink, { arms: [[0.5, 1.4], [0.7, -0.6]] }); stroke(k, [x - 1.5, 4], [x + 1.6, 5.4], 0.22, -0.4, ink); card(k, ell(x - 0.7, 4.35, 0.72, 0.5, 9), -0.35, soft(k, B, 0.8)); });
  person(k, 0, 4.1, -4.4, 2.8, ink, { kind: 'bust', arms: [[2.2, 3.1], [2, 2.6]] }); for (const x of [-1.6, 1.6, 0]) disc(k, x, x ? 5 : 4.9, -3.9, x ? 0.8 : 1.05, 0.5, 12, soft(k, x ? A : B, 0.5), soft(k, 0xdadfee, 0.35)); for (const x of [-2.4, 2.4]) k.at(x, 6.6, -4, 0, 1, (q) => { q.rotateX(0.35); q.cyl(0, 0, 0, 1, 0, 0.1, 10, gold(k)); });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) speakerBox(k, s * (W + 2.4), H - 3 - i * 2.3 + 0.2, 1.5 + Math.abs(1.5 - i) * -0.25, 3, 2.1, 1.8, [[0.5, 0.75]], A, r);
  for (let i = 0; i < 8; i++) { const x = -W + 2 + (i * (W * 2 - 4)) / 7, c = i % 2 ? A : B; k.box(x, H - 0.7, 2.6, 0.5, 0.7, 0.5, dk); k.glow(x, H - 0.8, 3, c, 1.4); k.ray(x, H - 0.8, 2.7, [(i - 3.5) * 0.09, -1, 0.35], 20, 0.25, 2.1, c, { strength: 0.32, amp: 0.3, speed: 0.9, phase: i * 0.6 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.ray(s * (6 + i * 5), 4, -7, [s * (0.3 + i * 0.25), 1, 0.1], 46, 0.4, 3.4, i ? A : B, { strength: 0.3, amp: 0.25, speed: 0.6, phase: i + s });
  k.light(0, 9, 4, A, 3, 22, 'pulse'); k.light(-9, 7, 3, B, 2.4, 17); k.light(9, 7, 3, B, 2.4, 17); k.light(0, 4, 7.5, 0xffd7b0, 1.4, 13);
  crowdLine(k, r, 19, 8.5, 26, { h: 3.1, arms: 0.7 }); crowdLine(k, r, 20, 6.4, 24, { h: 3.4, col: mixColor(0x0b0c14, A, 0.22), arms: 0.8 });
}

function djbooth(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, dk = k.mat('matte', 0x14151f), ink = k.mat('matte', 0x08080e), w = r.range(8, 10);
  k.box(0, 0, 0, w + 4, 1.1, 6, dk); k.box(0, 1.05, 3.05, w + 4, 0.1, 0.08, glowMat(k, A, 0.5)); k.at(0, 1.1, 1.4, 0, 1, () => { plate(k, [[-w / 2, 0], [w / 2, 0], [w / 2 + 0.7, 3], [-w / 2 - 0.7, 3]], -0.8, 0.8, k.mat('screen', A, B, 0.55), dk); neon(k, [[-w / 2, 0.05], [w / 2, 0.05], [w / 2 + 0.7, 3], [-w / 2 - 0.7, 3]], 0.86, 0.08, tubeLight(k, B, 'beat'), true); });
  for (const s of [-1, 1]) k.at(s * w * 0.27, 4.35, 1.25, 0, 1, () => { k.push(); k.rotateX(0.62); k.box(0, -0.1, 0, 2.7, 0.24, 2.4, k.mat('metal', 0x3a4055)); k.actor([{ spin: [0, 1, 0], speed: 3.4 }], () => { k.cyl(0, 0.16, 0, 1.05, 1.05, 0.12, 18, k.mat('metal', 0x15161f)); k.cyl(0, 0.29, 0, 0.4, 0.4, 0.03, 12, glowMat(k, s > 0 ? A : B, 0.5)); k.box(0.68, 0.29, 0, 0.55, 0.02, 0.1, k.mat('metal', 0xb8c2dc)); }); k.strut([1.1, 0.5, -0.9], [0.7, 0.4, 0.45], 0.06, chrome(k), 3); k.pop(); });
  k.box(0, 4.1, 1.2, 1.5, 0.5, 1.4, k.mat('metal', 0x2b2e3c)); for (let i = 0; i < 6; i++) quad(k, -0.55 + i * 0.22, 4.45, 1.95, 0.1, 0.1, glowMat(k, i % 2 ? A : 0x7dffb0, 0.6));
  k.push(); k.translate(0, 1.5, -0.4); k.actor([{ bob: [0, 0.14, 0], speed: 8 }], () => { person(k, 0, 0, 0, 6.6, ink, { kind: 'bust', arms: [[0.7, 0.2], null] }); neon(k, ell(0, 6.2, 0.55, 0.62, 10, 0, Math.PI), 0.15, 0.09, chrome(k)); for (const s of [-1, 1]) k.box(s * 0.52, 5.8, 0.1, 0.26, 0.6, 0.3, glowMat(k, B, 0.35)); k.push(); k.translate(0.85, 5.2, 0); k.actor([{ swing: [0, 0, 1], amp: 0.22, speed: 4 }], () => { stroke(k, [0, 0], [0.75, 1.5], 0.42, 0.05, ink); stroke(k, [0.75, 1.5], [0.6, 3], 0.34, 0.05, ink); }); k.pop(); }); k.pop();
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) speakerBox(k, s * (w / 2 + 3.6), i * 3.6, 0.2, 3.4, 3.5, 2.6, [[0.4, 1.15], [0.84, 0.36]], s > 0 ? A : B, r);
  // halo of light bars behind
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + (0.8 * i) / 8), c = i % 2 ? A : B; k.strut([Math.cos(a) * 5.2, 3.2 + Math.sin(a) * 5, -2.4], [Math.cos(a) * 8, 3.2 + Math.sin(a) * 7.4, -2.6], 0.13, tubeLight(k, c, 'beat'), 4); }
  for (let i = 0; i < 5; i++) k.ray(0, 5, -2.5, [(i - 2) * 0.42, 1, 0], 34, 0.3, 2, i % 2 ? A : B, { strength: 0.3, amp: 0.2, speed: 1, phase: i });
  k.light(0, 6, 4.5, A, 2.2, 14, 'pulse'); k.light(-6, 4, 5, B, 1.8, 12); k.light(6, 4, 5, A, 1.8, 12); if (o.role !== 'sky') crowdLine(k, r, 8, 4.8, 13, { h: 2.6 });
}

// Mirror ball whose tiles catch different colours while it turns.
export function mirrorball(k, x, y, z, R, r, { n = 26, rows = 15, speed = 0.35 } = {}) {
  const A = k.pal.accent, B = k.pal.accent2, body = [0x2c3244, 0x4d566f, 0x7c88a8, 0xaab6d4].map((c) => k.mat('metal', tint(k, c, 0.1))), hot = [glowMat(k, A, 0.35), glowMat(k, B, 0.35), glowMat(k, 0xeaf2ff, 0.5), glowMat(k, mixColor(A, B, 0.5), 0.16), glowMat(k, shade(mixColor(A, 0x8899cc, 0.4), 0.5), 0.05)];
  k.push(); k.translate(x, y, z); k.actor([{ spin: [0, 1, 0], speed }], () => { for (let j = 0; j < rows; j++) { const p = (j / rows) * Math.PI, q = ((j + 0.86) / rows) * Math.PI, c = Math.max(6, Math.round(n * Math.sin((p + q) / 2))); for (let i = 0; i < c; i++) { const a = (i / c) * TAU, b = ((i + 0.88) / c) * TAU, P = (t, u) => [Math.cos(u) * Math.sin(t) * R, -Math.cos(t) * R, Math.sin(u) * Math.sin(t) * R]; k.poly([P(p, a), P(p, b), P(q, b), P(q, a)], r.chance(0.3) ? r.pick(hot) : r.pick(body)); } } k.sphere(0, 0, 0, R * 0.97, k.mat('matte', 0x0a0b12), { n: 14, rows: 9 }); }); k.pop();
}
function discoball(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, sky = o.role === 'sky', R = sky ? r.range(5, 6.5) : r.range(7.5, 9), y = sky ? 0 : r.range(14, 17); k.strut([0, y + R, 0], [0, y + R + 70, 0], 0.13, chrome(k), 4); k.cyl(0, y + R - 0.2, 0, R * 0.16, R * 0.1, R * 0.16, 10, chrome(k)); mirrorball(k, 0, y, 0, R, r);
  k.push(); k.translate(0, y, 0); for (const d of [1, -1]) k.actor([{ spin: [0, 0, 1], speed: 0.13 * d }], () => { const n = 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r.range(-0.2, 0.2); k.ray(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0, [Math.cos(a), Math.sin(a), 0], R * r.range(2.2, 3.6), 0.12, r.range(0.9, 1.7), r.pick([A, B, 0xfff0d8]), { strength: 0.42 }); } }); k.pop();
  for (let i = 0; i < 5; i++) { const a = r() * TAU, d = R * r.range(0.35, 0.85); k.glow(Math.cos(a) * d, y + Math.sin(a) * d, R * 0.75, 0xffffff, R * 0.3, 'chase', 0.8); }
  k.glow(0, y, 0, mixColor(A, B, 0.5), R * 2.3, 'pulse', 0.35);
  if (!sky) { // drifting spots on the floor
    k.actor([{ spin: [0, 1, 0], speed: 0.22 }], () => { for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r.range(3, 17), c = r.pick([A, B, 0xfff0d8]); k.push(); k.translate(Math.cos(a) * d, 0.35, Math.sin(a) * d); k.rotateX(-Math.PI / 2); card(k, ell(0, 0, r.range(0.4, 0.8), r.range(0.5, 1), 6), 0, glowMat(k, c, 0.12)); k.pop(); } });
    k.light(0, 7, 6, A, 2, 22, 'breathe'); k.light(-9, 5, 6, B, 1.6, 17); k.light(9, 5, 6, B, 1.6, 17); }
}

function speakers(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, hero = o.role === 'hero', cols = hero ? 4 : 2, w = 5.4; for (let c = 0; c < cols; c++) { let y = 0; const x = (c - (cols - 1) / 2) * (w + 0.35), n = r.int(2, hero ? 4 : 3); for (let i = 0; i < n; i++) { const kind = r.int(0, 2), h = [5.2, 7.6, 3][kind], ww = w * r.range(0.9, 1); k.push(); k.translate(x + r.range(-0.2, 0.2), y, r.range(-0.4, 0.4)); if (i) k.rotateY(r.range(-0.1, 0.1)); speakerBox(k, 0, 0, 0, ww, h - 0.1, 4, [[[0.5, 2.15]], [[0.32, 2.05], [0.76, 1.15]], [[0.5, 1.05]]][kind], (c + i) % 2 ? A : B, r); if (kind === 2) for (const s of [-1, 1]) annulus(k, s * 1.85, 1.5, 2.06, 0.25, 0.55, 12, tubeLight(k, A, 'beat')); k.pop(); y += h; } }
  S.uplight(k, -w * cols * 0.4, 5, A, 2.4, 19); S.uplight(k, w * cols * 0.4, 5, B, 2.4, 19); k.light(0, 9, 8, mixColor(A, 0xffffff, 0.4), 1.6, 20, 'pulse');
}

const STRAT = curve([[0, 0], [3.2, 0.3], [5.1, 2.5], [4.7, 5.2], [3.7, 7.1], [4.2, 9], [4.9, 11.3], [3.8, 12.3], [2.4, 10.4], [1.1, 9.4], [-1.1, 9.4], [-2.3, 10.8], [-3.7, 13.7], [-5.1, 13.2], [-4.7, 9.7], [-3.8, 7], [-4.8, 4.9], [-5.1, 2.5], [-3.2, 0.3]], 3, true);
const PAUL = curve([[0, 0], [3.4, 0.5], [5.6, 3], [4.8, 6], [3.3, 7.6], [4.2, 9.4], [4.9, 11], [3.6, 11.5], [2, 10.2], [1, 11.4], [-1.4, 12.6], [-3.6, 11.6], [-4.1, 9.4], [-3.4, 7.4], [-4.8, 5.8], [-5.6, 3], [-3.4, 0.5]], 3, true);
const VEE = [[-1, 11], [-5.9, -1.4], [-4.4, -2.3], [-2.9, -2], [0, 3.6], [2.9, -2], [4.4, -2.3], [5.9, -1.4], [1, 11]];
function guitar(k, o) {
  const { r } = o, body = r.pick([STRAT, STRAT, PAUL, VEE]), [out, inn] = r.pick([[0x5a0f16, 0xf0a63a], [0x3a0a52, 0xb04cff], [0x7c0d1c, 0xe02a3c], [0x0c2f55, 0x37a8e8], [0x0b3d3a, 0x2ad1a8]]), tilt = r.range(0.12, 0.3) * r.sign(), ch = chrome(k), mid = body === VEE ? 4.6 : 5.4;
  k.push(); k.translate(-Math.sin(tilt) * -9, -1.4, 0); k.rotateZ(tilt); k.rotateY(-0.12 * Math.sign(tilt)); k.scale(1.12);
  plate(k, body, -0.9, 0.5, soft(k, out, 0.34), soft(k, 0xe8dcc0, 0.22)); for (let i = 1; i < 5; i++) card(k, scaleTo(body, 1 - i * 0.085, 0, mid), 0.5 + i * 0.03, soft(k, mixColor(out, inn, i / 4), 0.34 + i * 0.05));
  if (body !== VEE) { const pg = curve([[0.6, 2.6], [2.6, 1.6], [3.2, 3.4], [2.7, 6.6], [3, 8.8], [1.5, 8.6], [-1.5, 8.9], [-2.6, 8], [-1.8, 5.4], [-0.8, 3.6]], 3, true); card(k, pg, 0.7, soft(k, body === PAUL ? 0x1b1416 : 0xe9e4d6, 0.3)); }
  for (const y of body === VEE ? [4.6, 7] : [4.6, 6.4, 8]) { k.box(0, y - 0.32, 0.8, 2.7, 0.66, 0.3, k.mat('matte', 0x14141c)); for (let i = 0; i < 6; i++) quad(k, -1.02 + i * 0.41, y, 0.97, 0.18, 0.22, ch); }
  k.box(0, 2.5, 0.8, 2.7, 0.9, 0.4, ch); for (const [x, y] of [[2.6, 4.6], [2.8, 3.5], [2.4, 2.5]]) if (body !== VEE) disc(k, x, y, 0.7, 0.3, 0.3, 8, ch, soft(k, 0xf3ecd8, 0.5));
  k.strut([1.2, 2.9, 0.95], [2.4, 4, 1.4], 0.08, ch, 3);
  k.box(0, 8.8, 0.35, 1.7, 14.4, 0.7, k.mat('wood', tint(k, 0x6b4028), 0)); const fb = k.mat('matte', tint(k, 0x2a1a16)); k.box(0, 8.8, 0.74, 1.62, 14.4, 0.12, fb);
  for (let i = 0; i < 17; i++) { const y = 23.1 - 14.4 * (1 - Math.pow(0.945, i + 1)) * 1.5; if (y < 9) break; k.box(0, y, 0.83, 1.62, 0.08, 0.05, ch); if ([2, 4, 6, 8, 11, 14].includes(i)) quad(k, 0, y + 0.32, 0.84, 0.34, 0.26, glowMat(k, 0xfff0d2, 0.35)); }
  const hd = body === VEE ? [[-0.8, 23.1], [0.8, 23.1], [1.7, 25.6], [0, 29], [-1.7, 25.6]] : body === PAUL ? [[-0.8, 23.1], [0.8, 23.1], [1.35, 24.2], [1.2, 28], [0.4, 27.5], [-0.4, 27.5], [-1.2, 28], [-1.35, 24.2]] : [[-0.8, 23.1], [0.8, 23.1], [1.25, 24], [1.1, 27], [1.7, 28], [1, 29], [-0.3, 28.4], [-1.4, 25.2], [-1.5, 24.2]]; plate(k, hd, -0.2, 0.5, soft(k, body === STRAT ? 0xc99a5c : out, 0.34));
  for (let i = 0; i < 6; i++) { const s = body === STRAT ? -1 : i < 3 ? -1 : 1, y = body === STRAT ? 24.2 + i * 0.68 : 24.4 + (i % 3) * 1.1, x = s * (body === STRAT ? 1.5 + (i < 2 ? 0 : -i * 0.06) : 1.7); k.box(x, y, 0.2, 0.7, 0.3, 0.3, ch); k.strut([-0.55 + i * 0.22, 23, 0.95], [x * 0.6, y, 0.7], 0.025, ch, 3); k.strut([-0.62 + i * 0.25, 3, 1.05], [-0.55 + i * 0.22, 23, 0.95], 0.035, k.mat('metal', 0xe6ecff), 3); }
  k.pop(); k.blob(-tilt * 6, -0.6, 0, 6, k.mat('rock', tint(k, 0x3b3a45, 0.4)), { ry: 1.5 });
  S.uplight(k, -8, 6, k.pal.accent, 3, 24, 1); S.uplight(k, 8, 6, k.pal.accent2, 3, 24, 1); k.light(0, 17, 9, 0xffe2c0, 1.7, 20); k.glow(0, 7, -2, k.pal.accent, 13, 'breathe', 0.22);
}

function piano(k, o) {
  const { r } = o, col = r.pick([0x17171f, 0x17171f, 0x17171f, 0xe6e3ea, 0x5c1024]), pale = col > 0x800000, lac = k.mat('metal', tint(k, col, 0.1)), side = soft(k, pale ? 0xd9d6e2 : 0x20222e, pale ? 0.35 : 0.5), ivory = soft(k, 0xf5efe2, 0.72), gd = soft(k, 0xd99a3c, 0.75), edge = glowMat(k, mixColor(k.pal.accent, 0xffffff, 0.3), 0.05);
  const plan = curve([[-12, 7.5], [-6, 7.5]], 1).concat([[4, 7.5], [10, 7.5]], curve([[12, 6.6], [12.8, 4.6], [12.3, 2.4], [10, 0.6], [6.5, -0.8], [3, -3], [0, -6], [-3.5, -7.4], [-6, -7.5]], 3), [[-12, -7.5]]);
  S.afloat(k, o); k.push(); k.scale(1.12); k.rotateX(0.2); k.rotateY(0.62);
  const slab = (P, y0, y1, m, sm) => { k.push(); k.rotateX(-Math.PI / 2); plate(k, P, y0, y1, m, sm); k.pop(); };
  slab(plan, 4.6, 7.4, lac, side); slab(scaleTo(plan, 0.93, -1, 0), 7.42, 7.5, gd); // rim catches the light
  const rimLine = [...plan, plan[0]].map(([x, y]) => [x, 7.45, -y]); k.tube(rimLine, 0.1, edge, 3); k.tube(rimLine.map(([x, , z]) => [x, 4.7, z]), 0.07, k.mat('metal', 0x59617a), 3);
  for (let i = 0; i < 17; i++) { const z = 6.2 - i * 0.77, x1 = i < 3 ? -3.4 + i * 1.2 : i < 6 ? 0.8 + (i - 3) * 1.6 : Math.min(11, 5.6 + (i - 6) * 1.5); k.strut([-9.5, 7.62, z], [x1, 7.62, z * 0.96], 0.045, k.mat('metal', 0xf0d8a8), 3); } for (let i = 0; i < 4; i++) k.strut([-9.5, 7.7, 6 - i * 3.6], [3 + i * 2.6, 7.7, 2.5 - i * 2.9], 0.16, gd, 4);
  // lid
  k.push(); k.translate(0, 7.6, -7.5); k.rotateX(-0.72); slab(plan.map(([x, y]) => [x, y - 7.5]).filter(([x]) => x > -13), 0, 0.35, k.mat('metal', tint(k, pale ? 0xc8c4d4 : 0x31344a, 0.1)), side); k.push(); k.rotateX(-Math.PI / 2); card(k, scaleTo(plan, 0.9, 0, 0).map(([x, y]) => [x, y - 7.5]), -0.03, soft(k, pale ? 0xbfa6a0 : 0x6b4526, 0.42)); k.pop(); k.tube([...plan, plan[0]].map(([x, y]) => [x, 0.18, 7.5 - y]), 0.1, edge, 3); k.pop(); k.strut([4.5, 7.5, 2], [4.5, 13.6, -0.4], 0.16, gold(k), 4);
  // keyboard
  k.box(-13.7, 4.4, 0, 3.6, 0.9, 15, lac); for (const s of [-1, 1]) k.box(-13.6, 5.2, s * 7, 3.4, 1.4, 1, lac); k.box(-11.9, 5.3, 0, 0.4, 2.2, 13, soft(k, 0x8c1a2c, 0.4));
  const nk = 22; for (let i = 0; i < nk; i++) { const z = 6.35 - (i * 12.7) / (nk - 1); k.box(-13.7, 5.3, z, 3.1, 0.35, 0.5, ivory); if (![2, 6].includes(i % 7) && i < nk - 1) k.box(-13.1, 5.65, z - 0.3, 1.9, 0.28, 0.3, k.mat('matte', 0x0b0b10)); }
  for (const [x, z] of [[-9.5, 5.6], [-9.5, -5.6], [9.5, -4]]) k.lathe(x, -1.2, z, [[0.35, 0], [0.55, 0.5], [0.45, 1.2], [0.8, 4.6], [1.05, 5.8]], 8, lac); k.box(-8.5, 0.2, 0, 0.4, 4.4, 1.6, lac);
  k.push(); k.translate(-10.6, 7.5, 0); k.rotateZ(0.25); k.box(0, 0, 0, 0.15, 2.6, 5.5, soft(k, 0xf1e6cf, 0.5)); k.pop();
  // candelabra on the rim
  for (const x of [-7.6]) { k.cyl(x, 7.5, 5.6, 0.7, 0.3, 0.4, 8, gold(k)); k.strut([x, 7.6, 5.6], [x, 11, 5.6], 0.13, gold(k), 5); for (const s of [-1, 0, 1]) { if (s) k.tube(curve([[x, 9.4, 5.6], [x + s * 0.9, 9.1, 5.6], [x + s * 1.3, 10.3, 5.6]], 3), 0.1, gold(k), 4); const y = s ? 10.3 : 11; k.cyl(x + s * 1.3, y, 5.6, 0.17, 0.17, 1, 6, ivory); S.flame(k, x + s * 1.3, y + 1, 5.6, 0.9, { light: !s, power: 1.7, radius: 13 }); } }
  k.pop();
  // keys come loose and climb into the sky
  const n = r.int(16, 24), up = r.range(15, 22); for (let i = 0; i < n; i++) { const t = i / n, a = -1.7 + t * 4.6, rad = 13 + t * 5; k.push(); k.translate(-9 + Math.sin(a) * rad * 0.75, 9 + t * up, Math.cos(a) * 5 - 2); k.rotateZ(-0.5 + t * 1.6 + r.range(-0.15, 0.15)); k.actor([{ bob: [0, 0.35, 0], speed: 0.9, phase: i * 0.5 }], () => { const s = 1 - t * 0.35; k.box(0, 0, 0, 0.95 * s, 3.8 * s, 0.35, ivory); if (i % 3) k.box(0.48 * s, 1.5 * s, 0.05, 0.55 * s, 2.4 * s, 0.45, k.mat('matte', 0x0c0c12)); }); k.pop(); }
  k.light(-6, 9, 11, 0xffd9a0, 2.4, 21); k.light(9, 8, 9, k.pal.accent, 2.2, 20); k.light(1, 12, 3, 0xffb860, 1.8, 13); k.glow(3, 9.5, 0, 0xffb45a, 8, 'breathe', 0.3); k.ray(4, 44, -4, [-0.06, -1, 0.03], 44, 0.8, 11, 0xffe6bd, { strength: 0.3 });
}

function vinyl(k, o) {
  const { r } = o, R = r.range(15, 18), A = r.pick([k.pal.accent, k.pal.accent2, 0xe8b13a, 0xd23a45]), sunk = r.range(0.2, 0.42), tint2 = r.chance(0.22) ? shade(k.pal.accent, 0.4) : 0x11121a; k.push(); k.translate(0, R * (1 - sunk), 0); k.rotateX(-r.range(0.1, 0.22)); k.rotateZ(0);
  disc(k, 0, 0, -0.45, R, 0.5, 56, k.mat('metal', 0x4a5168), k.mat('matte', tint2));
  k.actor([{ spin: [0, 0, 1], speed: -0.55 }], () => {
    let q = R * 0.985, i = 0; while (q > R * 0.38) { const w = R * r.range(0.018, 0.04); annulus(k, 0, 0, 0.07, q - w, q, 56, k.mat('matte', mixColor(tint2, 0x5b6482, i % 5 === 4 ? 0.6 : i % 2 ? 0.24 : 0.06))); q -= w; i++; }
    const L = R * 0.36; annulus(k, 0, 0, 0.12, 0, L, 40, soft(k, A, 0.75)); annulus(k, 0, 0, 0.14, L * 0.92, L, 40, soft(k, 0xf5ead2, 0.7)); annulus(k, 0, 0, 0.14, L * 0.4, L * 0.44, 24, soft(k, 0xf5ead2, 0.7)); const pale = soft(k, 0xfaf0da, 0.85), dk = soft(k, shade(mixColor(A, 0, 0), 0.35), 0.4);
    S.flatText(k, o.text || r.pick(['HITS', 'SIDE A', 'LOVE', 'GOLD', 'SOUL']), 0, L * 0.54, 0.16, L * 0.2, pale); annulus(k, 0, 0, 0.13, L * 0.12, L * 0.9, 20, dk, Math.PI * 1.1, Math.PI * 1.9); for (let j = 0; j < 4; j++) quad(k, 0, -L * (0.5 + j * 0.1), 0.17, L * (0.9 - j * 0.14), L * 0.035, pale); annulus(k, 0, 0, 0.18, 0, L * 0.07, 12, k.mat('matte', 0x050508)); });
  // the sheen stays put while the record turns
  for (const [a, w, c, e] of [[0.95, 0.2, 0x8f9cc8, 0.12], [0.98, 0.1, 0xc4d0f4, 0.3], [1.3, 0.05, 0xdfe7ff, 0.35], [0.95 + Math.PI, 0.17, A, 0.14], [0.98 + Math.PI, 0.07, 0xc4d0f4, 0.3], [2.55, 0.07, k.pal.accent2, 0.3]]) for (let j = 0; j < 14; j++) { const q = R * (0.4 + j * 0.0415), f = 0.55 + (0.45 * j) / 13; annulus(k, 0, 0, 0.1 + e * 0.05, q, q + R * 0.0425, 5, k.mat('cloth', mixColor(tint2, c, 0.62), mixColor(tint2, c, 0.62), e), a - w * f, a + w * f); }
  k.pop();
  const y = R * (1 - sunk), arm = chrome(k); if (r.chance(0.75)) { const x = R + 3; k.cyl(x, 0, 1, 2.2, 1.8, 2.4, 14, k.mat('metal', 0x2c3040)); k.cyl(x, 2.4, 1, 0.6, 0.6, y * 1.45 - 2.4, 10, arm); k.sphere(x, y * 1.45, 1, 1.2, arm, { n: 10, rows: 6 }); k.tube(curve([[x + 2.4, y * 1.52, 1.4], [x, y * 1.45, 1.6], [x - 5, y * 1.35, 2], [R * 0.62, y * 1.12, 1.6]], 4), 0.34, arm, 6); k.push(); k.translate(R * 0.62, y * 1.12, 1.5); k.rotateZ(0.35); k.box(0, -1.2, 0, 1.1, 2.6, 0.8, soft(k, A, 0.5)); k.pop(); k.glow(R * 0.6, y * 1.06, 2.3, 0xfff0d0, 1.6, 'breathe'); }
  for (let i = 0; i < 9; i++) { const a = r() * Math.PI; k.blob(r.range(-R, R) * 0.95, 0, r.range(-2, 2.6), r.range(0.8, 2.2), k.mat('rock', tint(k, 0x4a4852, 0.4)), { ry: r.range(0.5, 1.4), n: 6, rows: 4 }); }
  S.uplight(k, -R * 0.7, 6, k.pal.accent, 3, R * 1.4); S.uplight(k, R * 0.6, 6, k.pal.accent2, 2.6, R * 1.3); k.light(0, y, 9, 0xffe0b8, 1.5, R * 1.1); k.glow(0, y, 1.5, A, R * 0.62, 'breathe', 0.28);
}

function cassette(k, o) {
  const { r } = o, W = 24, H = 15.2, c = r.pick([0xe9e4d8, 0x2a2c3a, k.pal.accent2, 0xd8d2ea]), pale = soft(k, 0xf6f0df, 0.55), A = k.pal.accent, B = k.pal.accent2, body = soft(k, c, 0.35), dk = k.mat('matte', 0x0e0f16), tilt = r.range(-0.16, 0.16);
  k.push(); k.translate(0, -1.2, 0); k.rotateZ(tilt); k.rotateX(-0.08); const P = [[-W / 2 + 0.7, 0], [W / 2 - 0.7, 0], [W / 2, 0.7], [W / 2, H - 0.7], [W / 2 - 0.7, H], [-W / 2 + 0.7, H], [-W / 2, H - 0.7], [-W / 2, 0.7]]; plate(k, P, -1.2, 1.2, body); neon(k, scaleTo(P, 0.985, 0, H / 2), 1.24, 0.08, k.mat('metal', shade(c, 0.5)), true);
  plate(k, [[-8.6, 0], [8.6, 0], [7.8, 3.6], [-7.8, 3.6]], 1.2, 1.7, soft(k, shade(c, 0.8), 0.35)); for (const x of [-6, -3, 3, 6]) disc(k, x, 1.4, 1.7, 0.45, 0.03, 10, dk); k.box(0, 0.9, 1.72, 1.4, 0.9, 0.04, dk);
  card(k, [[-10.6, 4.6], [10.6, 4.6], [10.6, 14], [-10.6, 14]], 1.24, pale); const bands = r.pick([[A, B, 0xffc04a], [0xe8483c, 0xf29c38, 0xf6d55c], [B, 0x6a5cff, A]]); bands.forEach((b, i) => quad(k, 0, 6 + i * 0.75, 1.27, 21.2, 0.7, soft(k, b, 0.6)));
  S.flatText(k, o.text || r.pick(['MIXTAPE 86', 'FOR YOU', 'SUMMER 99', 'NIGHT DRIVE', 'SLOW JAMS']), 0, 11.9, 1.28, 1.35, soft(k, 0x2b2a3c, 0.3)); quad(k, 0, 11.5, 1.28, 18.5, 0.1, soft(k, 0x8a8592, 0.3)); quad(k, -9.4, 12.6, 1.28, 1.2, 1.4, soft(k, 0x2b2a3c, 0.3)); 
  card(k, [[-7, 6.2], [7, 6.2], [7.6, 6.8], [7.6, 10], [7, 10.6], [-7, 10.6], [-7.6, 10], [-7.6, 6.8]], 1.3, dk); card(k, [[-2.6, 6.9], [2.6, 6.9], [2.6, 9.9], [-2.6, 9.9]], 1.33, glowMat(k, shade(0xffb060, 0.45), 0.1));
  for (const s of [-1, 1]) { const x = s * 5, rr = s < 0 ? 2.05 : 1.5; annulus(k, x, 8.4, 1.36, 0, rr, 20, k.mat('metal', 0x4a332c)); k.push(); k.translate(x, 8.4, 1.4); k.actor([{ spin: [0, 0, 1], speed: -1.3 }], () => { annulus(k, 0, 0, 0, 0.62, 1.12, 18, pale); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; stroke(k, [Math.cos(a) * 0.72, Math.sin(a) * 0.72], [Math.cos(a) * 0.36, Math.sin(a) * 0.36], 0.26, 0.01, pale); } }); k.pop(); }
  for (const x of [-11.2, 11.2]) for (const y of [0.8, 14.4]) disc(k, x, y, 1.2, 0.32, 0.06, 6, chrome(k)); k.pop();
  // tape spills out and curls over the ground
  const tp = k.mat('metal', 0x6a4a3c), pts = []; for (let i = 0; i <= 34; i++) { const t = i / 34; pts.push([-3 + t * 17 + Math.sin(t * 19) * 2.2 * t, Math.max(0.35, 1.4 - t * 9 + Math.abs(Math.sin(t * 9.4)) * 4.4 * (1 - t * 0.4)), 2.4 + Math.cos(t * 19) * 1.5 * t + t * 2]); } for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; k.poly([[a[0], a[1] - 0.24, a[2]], [b[0], b[1] - 0.24, b[2]], [b[0], b[1] + 0.24, b[2]], [a[0], a[1] + 0.24, a[2]]], tp); }
  S.uplight(k, -9, 6, A, 2.4, 20); S.uplight(k, 9, 7, B, 2.4, 20); k.light(0, 10, 9, 0xffe3c4, 1.4, 17); k.glow(0, 8.4, 2.4, 0xffa95a, 5, 'breathe', 0.35);
}

function boombox(k, o) {
  const { r } = o, W = 26, H = 14, c = r.pick([0xb8bfd0, 0xc93442, 0x2b2e3e, k.pal.accent2, 0xe0a53a]), A = k.pal.accent, B = k.pal.accent2, body = soft(k, c, 0.3), dk = k.mat('matte', 0x12131c), ch = chrome(k); k.push(); k.translate(0, -0.6, 0); k.rotateZ(r.range(-0.07, 0.07));
  k.box(0, 0, 0, W, H, 6, body); k.box(0, H - 3.3, 3.05, W - 0.8, 2.9, 0.2, dk); k.box(0, 0.5, 3.05, W - 0.8, 9.8, 0.16, k.mat('metal', tint(k, 0x3a3f52))); k.tube([[-W * 0.4, H - 0.4, 0], [-W * 0.4, H + 3, 0], [W * 0.4, H + 3, 0], [W * 0.4, H - 0.4, 0]], 0.5, ch, 6);
  for (const s of [-1, 1]) k.at(s * 8.2, 5.4, 3.2, 0, 1, () => { annulus(k, 0, 0, 0.05, 3.9, 4.5, 26, ch); annulus(k, 0, 0, 0.09, 3.65, 3.9, 26, tubeLight(k, s > 0 ? A : B, 'beat')); k.actor([{ pulse: 0.035, speed: 8 }], () => { k.push(); k.rotateX(Math.PI / 2); k.cyl(0, -0.1, 0, 1.2, 3.65, 0.5, 22, k.mat('metal', 0x262938), null); k.pop(); annulus(k, 0, 0, 0.36, 2.4, 2.6, 22, k.mat('metal', 0x5c6480)); k.sphere(0, 0, 0.1, 1.25, k.mat('metal', 0x707a98), { rz: 0.7, n: 12, rows: 6 }); }); });
  k.box(0, 1.6, 3.2, 6.6, 5, 0.3, dk); neon(k, [[-3.3, 1.6], [3.3, 1.6], [3.3, 6.6], [-3.3, 6.6]], 3.4, 0.12, ch, true); quad(k, 0, 4.4, 3.38, 5, 2.4, glowMat(k, 0xffa450, 0.1)); for (const s of [-1, 1]) k.at(s * 1.3, 4.4, 3.45, 0, 1, () => k.actor([{ spin: [0, 0, 1], speed: -1.6 }], () => { annulus(k, 0, 0, 0, 0.3, 0.75, 12, soft(k, 0xf3ead8, 0.8)); stroke(k, [-0.4, 0], [0.4, 0], 0.16, 0.02, dk); })); for (let i = 0; i < 6; i++) k.box(-2.6 + i * 1.05, 7.3, 3.3, 0.9, 0.8, 0.5, i === 1 ? soft(k, 0xe23b3b, 0.8) : ch);
  // dancing level meters and the tuning scale
  for (let i = 0; i < 12; i++) { const n = r.int(2, 6); for (let j = 0; j < n; j++) quad(k, -11.4 + i * 0.75, H - 2.9 + j * 0.4, 3.2, 0.58, 0.28, tubeLight(k, j > 3 ? 0xff4a4a : j > 2 ? 0xffc545 : 0x62ff9a, i % 2 ? 'beat' : 'steady')); } quad(k, 4, H - 1.5, 3.2, 11, 1.1, glowMat(k, 0xffc06a, 0.16)); for (let i = 0; i < 18; i++) quad(k, -1 + i * 0.58, H - 1.7, 3.23, 0.07, i % 3 ? 0.3 : 0.6, dk); quad(k, 5.6, H - 1.5, 3.24, 0.14, 1.1, glowMat(k, 0xff3a3a, 0.6)); for (const x of [-1, 1.2, 8.4, 10.6]) disc(k, x, H - 2.75, 3.2, 0.42, 0.4, 9, ch);
  k.strut([W * 0.44, H, -2], [W * 0.44 + 6, H + 12, -2.4], 0.14, ch, 4, 0.06); k.sphere(W * 0.44 + 6, H + 12, -2.4, 0.3, ch, { n: 6, rows: 4 }); k.pop();
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) k.at(s * (W / 2 + 0.5 + i * 1.9), 6, 2, 0, 1, () => k.actor([{ pulse: 0.09, speed: 8, phase: -i * 0.8 }], () => { const a = s > 0 ? 0 : Math.PI; neon(k, ell(-s * i * 1.9, 0, 1.6 + i * 1.9, 1.6 + i * 1.9, 8, a - 0.5, a + 0.5), 0, 0.13, tubeLight(k, s > 0 ? A : B, 'beat')); }));
  S.uplight(k, -9, 7, B, 2.4, 19); S.uplight(k, 9, 7, A, 2.4, 19); k.light(0, 11, 9, 0xffe2c2, 1.5, 17);
}

function jukebox(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, wood = k.mat('wood', tint(k, 0x7a3a22), 0), ch = chrome(k), arch = (w, h) => [[-w, 0], [w, 0], ...ell(0, h - w, w, w, 14, 0, Math.PI)], cols = r.pick([[0xff7a2e, 0xffd75a, A], [A, B, 0xffd75a], [0x57e0c0, 0xffb84a, 0xff4d6d]]);
  plate(k, arch(7, 21), -2.4, 1.6, wood); plate(k, arch(5, 18.6), 1.6, 2, soft(k, 0x2b1720, 0.4)); cols.forEach((c, i) => { const w = 6.5 - i * 0.62; neon(k, [[-w, 0.6], ...ell(0, 21 - 7, w, w, 14, Math.PI, 0), [w, 0.6]], 1.85, 0.27, i === 1 ? tubeLight(k, c, 'beat') : glowMat(k, c, 0.42)); });
  // window with the record changer
  const win = [[-4.4, 0], [4.4, 0], ...ell(0, 2.6, 4.4, 4.4, 12, 0, Math.PI)].map(([x, y]) => [x, y + 11]); card(k, win, 2.05, glowMat(k, 0xffb35c, 0.16)); neon(k, win, 2.1, 0.18, ch, true); for (let i = 0; i < 9; i++) { const x = -3.2 + i * 0.8; k.box(x, 11.6, 2.2, 0.14, 2, 0.1, k.mat('metal', 0x171720)); } k.at(0, 14.7, 2.15, 0, 1, () => k.actor([{ spin: [0, 0, 1], speed: -1.8 }], () => { annulus(k, 0, 0, 0, 0.7, 1.9, 22, k.mat('metal', 0x14151e)); annulus(k, 0, 0, 0.03, 0, 0.72, 14, soft(k, A, 0.9)); quad(k, 0.38, 0, 0.05, 0.3, 0.2, soft(k, 0xffffff, 0.8)); annulus(k, 0, 0, 0.02, 1.2, 1.3, 20, k.mat('metal', 0x6d7694)); })); k.strut([3, 16, 2.4], [1.1, 14.4, 2.5], 0.12, ch, 4);
  k.box(0, 8.6, 2.6, 9.6, 1.9, 1.4, ch); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) quad(k, -4.1 + i * 0.91, 9.2 + j * 0.7, 3.34, 0.62, 0.42, glowMat(k, (i + j) % 4 ? 0xfff0cf : 0xff5a5a, 0.4));
  // grille
  card(k, [[-4.4, 1.2], [4.4, 1.2], [4.4, 8.2], [-4.4, 8.2]], 2.05, soft(k, 0x5a1a30, 0.6)); for (let i = 0; i < 7; i++) stroke(k, [-3.9 + i * 1.3, 1.2], [-3.9 + i * 1.3, 8.2], 0.2, 2.2, gold(k)); plate(k, at(STAR, 0, 4.8, 2), 2.2, 2.5, glowMat(k, cols[1], 0.32));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.push(), k.translate(s * 5.25, 1, 2.25), k.actor([{ path: [[0, 0, 0], [0.2 * s, 6, 0], [0, 12, 0]], speed: 1.6, offset: i / 5 }], () => { quad(k, 0, 0, 0.1, 0.34, 0.34, glowMat(k, 0xffffff, 0.45)); }), k.pop(); k.box(0, 0, 0, 15, 0.8, 5.2, ch); k.box(0, 21, -0.4, 3, 0.6, 3, ch);
  k.lamp(0, 14, 4, 0xffb35c, 1.4, 15); k.light(-6, 5, 5, cols[0], 2.2, 14); k.light(6, 5, 5, cols[2], 2.2, 14); k.glow(0, 12, 0, cols[0], 13, 'breathe', 0.3);
}

function microphone(k, o) {
  const { r } = o, ch = chrome(k, 0xc3cce0), dk = k.mat('metal', 0x2a2e3e), A = k.pal.accent, y = 17, slab = [[-3.4, 0.6], [-2.6, 0], [2.6, 0], [3.4, 0.6], [3.9, 3], [3.9, 6.6], [3.3, 9.2], [1.8, 10.7], [0, 11.1], [-1.8, 10.7], [-3.3, 9.2], [-3.9, 6.6], [-3.9, 3]];
  k.lathe(0, 0, 0, [[4.6, 0], [4.6, 0.5], [3.4, 1.1], [0.9, 1.6], [0.5, 2.4]], 18, dk); k.cyl(0, 2, 0, 0.42, 0.42, y - 3, 8, ch); k.cyl(0, 9, 0, 0.75, 0.75, 1.6, 8, dk); k.sphere(0, y - 0.6, 0, 1, ch, { n: 10, rows: 6 });
  k.push(); k.translate(0, y, 0); k.rotateX(-0.16); k.rotateZ(r.range(-0.12, 0.12)); k.rotateY(r.range(-0.35, 0.35)); puff(k, slab, 2.3, k.mat('metal', tint(k, 0x3a4056)), { cy: 5.4 }); neon(k, slab, 0, 0.4, ch, true);
  // the ribs of an old broadcast mic
  const wAt = (h) => { for (let i = 0; i < slab.length; i++) { const a = slab[i], b = slab[(i + 1) % slab.length]; if (a[0] > 0 && b[0] >= 0 && a[1] <= h && b[1] >= h) return a[0] + ((b[0] - a[0]) * (h - a[1])) / (b[1] - a[1] || 1); } return 3; };
  const ribs = [-0.72, -0.44, -0.16, 0.16, 0.44, 0.72]; for (const f of ribs) { const p = []; for (let i = 0; i <= 8; i++) { const h = 0.7 + i * 1.23; p.push([wAt(h) * f, h, 2.35 * Math.sqrt(Math.max(0.12, 1 - Math.pow((h - 5.4) / 5.9, 2))) * (1 - Math.abs(f) * 0.42) + 0.12]); } k.tube(p, 0.26, ch, 4); } for (const h of [3.6, 6.4]) { const w = wAt(h), p = []; for (let i = 0; i <= 8; i++) { const t = -1 + i / 4; p.push([w * t, h, 2.5 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.35]); } k.tube(p, 0.42, ch, 5); } k.box(0, 4.3, 2.75, 2.2, 1.4, 0.3, gold(k)); quad(k, 0, 5, 2.93, 1.1, 0.42, glowMat(k, 0xff3a3a, 0.4)); for (let i = 0; i < 5; i++) k.box(0, 1 + i * 2.1, -0.1, 7.2, 0.24, 2.4, glowMat(k, A, 0.1)); k.pop();
  const p = curve([[0, 3, -0.6], [2.6, 0.6, 1], [7, 0.25, 3], [5, 0.25, 6], [11, 0.25, 7.4]], 5); k.tube(p, 0.24, dk, 4);
  k.ray(-13, 34, -5, [0.42, -0.62, 0.16], 30, 0.6, 5, 0xffe6bd, { strength: 0.36 }); k.ray(13, 34, -5, [-0.42, -0.62, 0.16], 30, 0.6, 5, A, { strength: 0.32 }); k.light(-7, 22, 8, 0xffe0b4, 3, 19); k.light(8, 20, 7, A, 2.8, 19); k.light(0, 4, 6, k.pal.accent2, 1.8, 12); k.glow(0, 22, -1.5, 0xffd9a0, 12, 'breathe', 0.28);
}

function radio(k, o) {
  const { r } = o, W = 18, H = 12, wood = k.mat('wood', tint(k, r.pick([0x7d4526, 0x8a5a30, 0x5a2c24])), 0), cream = soft(k, 0xeadfc4, 0.4), A = k.pal.accent, body = [[-W / 2, 0], [W / 2, 0], [W / 2, H - 3], ...ell(W / 2 - 3, H - 3, 3, 3, 5, 0, Math.PI / 2), ...ell(-W / 2 + 3, H - 3, 3, 3, 5, Math.PI / 2, Math.PI)]; k.box(-6, -0.4, 0, 2, 0.8, 5, wood); k.box(6, -0.4, 0, 2, 0.8, 5, wood);
  plate(k, body, -3, 3, wood); neon(k, scaleTo(body, 0.94, 0, H / 2), 3.05, 0.16, gold(k), true); card(k, ell(-4.1, 6, 4, 4.2, 22), 3.06, soft(k, 0xb08850, 0.45)); for (let i = 0; i < 8; i++) { const x = -7.3 + i * 0.92, q = Math.sqrt(Math.max(0, 1 - ((x + 4.1) / 4) ** 2)) * 4.2; stroke(k, [x, 6 - q], [x, 6 + q], 0.34, 3.12, wood); }
  const dial = ell(4.4, 6.9, 3.5, 3.5, 20); card(k, dial, 3.08, glowMat(k, 0xffc873, 0.4)); annulus(k, 4.4, 6.9, 3.12, 3.4, 3.8, 22, gold(k)); for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI * 1.5 - Math.PI * 0.25; stroke(k, [4.4 + Math.cos(a) * 2.4, 6.9 + Math.sin(a) * 2.4], [4.4 + Math.cos(a) * (i % 2 ? 2.8 : 3.1), 6.9 + Math.sin(a) * (i % 2 ? 2.8 : 3.1)], 0.13, 3.14, k.mat('matte', 0x46200f)); } k.at(4.4, 6.9, 3.2, 0, 1, () => k.actor([{ swing: [0, 0, 1], amp: 0.8, speed: 0.4 }], () => stroke(k, [0, -0.4], [0, 2.8], 0.24, 0, glowMat(k, 0xe0291f, 0.5), 0.08)));
  for (const x of [2, 4.4, 6.8]) disc(k, x, 1.9, 3, 0.72, 0.7, 10, cream, gold(k)); k.strut([7, H - 1, -2], [12, H + 11, -2.5], 0.13, chrome(k), 4, 0.05);
  k.push(); k.translate(12, H + 11, -2.5); for (let i = 1; i < 5; i++) k.actor([{ pulse: 0.1, speed: 3, phase: -i }], () => { for (const a of [0.2, Math.PI - 0.2]) neon(k, ell(0, 0, i * 1.6, i * 1.6, 6, a - 0.55, a + 0.55), 0, 0.12, tubeLight(k, A, 'beat')); }); k.pop(); k.glow(12, H + 11, -2.3, A, 1.8, 'blink');
  k.lamp(4.4, 7, 5, 0xffc26a, 1.7, 14); k.light(-6, 7, 8, 0xffb070, 1.7, 14); k.light(7, 14, 4, A, 1.2, 12);
}

function headphones(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, c = r.pick([0x20222e, 0xe4e2ec, shade(A, 0.8), 0xc8283c]), body = soft(k, c, 0.36), R = 11.5, H = 13, ch = chrome(k), band = (q, w) => { const P = ell(0, H, q, q * 1.08, 22, Math.PI, 0), Q = ell(0, H, q - w, (q - w) * 1.08, 22, Math.PI, 0); for (let i = 0; i + 1 < P.length; i++) k.poly([[...P[i], 2.2], [...P[i + 1], 2.2], [...Q[i + 1], 2.2], [...Q[i], 2.2]], body), k.poly([[...P[i], 2.2], [...P[i + 1], 2.2], [...P[i + 1], -2.2], [...P[i], -2.2]], body), k.poly([[...Q[i], 2.2], [...Q[i + 1], 2.2], [...Q[i + 1], -2.2], [...Q[i], -2.2]], soft(k, 0x3a3240, 0.5)); neon(k, P, 2.25, 0.13, tubeLight(k, A, 'beat')); }; band(R, 1.5);
  for (const s of [-1, 1]) { k.box(s * (R - 0.8), 9.6, 0, 1.2, 5, 1.8, ch); k.push(); k.translate(s * (R - 1), 6.6, 0); k.rotateZ(s * 0.1); k.rotateY(s * 0.6); // cups turned so both faces show
    k.push(); k.rotateZ(Math.PI / 2 * -s); k.cyl(0, -2.4, 0, 4.4, 5, 1.7, 22, soft(k, 0x3a3644, 0.25)); k.cyl(0, -0.7, 0, 5, 5, 1.7, 22, body); k.cyl(0, 1, 0, 5, 3.6, 0.9, 22, body, ch); k.pop();
    k.push(); k.translate(s * 1.96, 0, 0); k.rotateY(s * Math.PI / 2); annulus(k, 0, 0, 0.02, 3, 3.5, 24, tubeLight(k, s > 0 ? A : B, 'beat')); annulus(k, 0, 0, 0.03, 0, 1.5, 16, glowMat(k, s > 0 ? A : B, 0.25)); k.pop(); k.pop(); k.glow(s * (R + 1), 6.6, 3.5, s > 0 ? A : B, 5, 'pulse', 0.45); }
  k.tube(curve([[-R, 2, 0], [-R + 1, 0.4, 3], [-4, 0.3, 6], [2, 0.3, 3.4], [5, 0.3, 7], [12, 0.3, 8]], 5), 0.24, k.mat('metal', 0x3a3f50), 4);
  // an equaliser grows where the head would be
  const n = 9; for (let i = 0; i < n; i++) { const h = 3 + 9 * Math.pow(Math.sin(((i + 0.5) / n) * Math.PI), 1.2) * r.range(0.55, 1); k.push(); k.translate(-5.4 + i * 1.35, 9, -0.5); k.actor([{ pulse: 0.22, speed: 5 + (i % 3), phase: i * 1.3 }], () => k.box(0, -h / 2, 0, 0.7, h, 0.5, glowMat(k, mixColor(B, A, i / (n - 1)), 0.32))); k.pop(); }
  k.light(0, 9, 5, mixColor(A, B, 0.5), 2.6, 17, 'pulse'); k.light(-12, 7, 7, B, 2, 15); k.light(12, 7, 7, A, 2, 15); if (o.role === 'hero') k.light(0, 22, 9, 0xffe2c8, 1.5, 17);
}

function drums(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, shell = soft(k, r.pick([0xc42a3a, shade(A, 0.9), 0x2a62c9, 0xe0a030]), 0.45), skin = soft(k, 0xf2ecdf, 0.5), ch = chrome(k), brass = soft(k, 0xe0a840, 0.5), drum = (x, y, z, R, h, tx = 0) => { k.push(); k.translate(x, y, z); k.rotateX(tx); k.cyl(0, 0, 0, R, R, h, 18, shell, skin); for (const q of [0.05, h - 0.1]) { k.push(); k.translate(0, q, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, R + 0.08, 0.16, ch, 18); k.pop(); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.strut([Math.cos(a) * (R + 0.12), 0.2, Math.sin(a) * (R + 0.12)], [Math.cos(a) * (R + 0.12), h - 0.2, Math.sin(a) * (R + 0.12)], 0.08, ch, 3); } k.pop(); };
  k.box(0, 0, 0, 25, 0.7, 13, k.mat('matte', 0x1a1a26)); k.box(0, 0.4, 6.52, 25, 0.12, 0.1, glowMat(k, A, 0.45)); k.translate(0, 0.7, 0);
  // kick drum faces us
  disc(k, 0, 5, -2.2, 4.8, 5, 26, shell, skin); k.ring(0, 5, 2.8, 4.8, 0.32, ch, 26); k.at(0, 5, 2.85, 0, 1, () => { annulus(k, 0, 0, 0, 0, 3.1, 24, soft(k, 0x15151e, 0.2)); const mk = r.pick([STAR, HEART]); k.actor([{ pulse: 0.05, speed: 8 }], () => card(k, at(mk, 0, 0, 2), 0.05, glowMat(k, A, 0.32))); });
  drum(-3.3, 10.4, 1, 2.6, 2.7, 0.42); drum(3.3, 10.4, 1, 2.8, 3, 0.42); drum(8.2, 2, 3, 3.4, 5.2, 0.12); drum(-7.6, 5.2, 2.6, 2.7, 1.7, 0.2); k.strut([-7.6, 0, 2.6], [-7.6, 5.2, 2.6], 0.2, ch, 4); for (const s of [-1, 1]) { k.strut([-7.6, 1.6, 2.6], [-7.6 + s * 2, 0, 3.4], 0.12, ch, 3); k.strut([s * 1, 9, 0], [s * 3, 10.8, 0.6], 0.2, ch, 4); }
  const cym = (x, y, z, R, ph) => { k.strut([x, 0, z], [x, y, z], 0.14, ch, 4); for (const s of [-1, 1]) k.strut([x, 1.6, z], [x + s * 1.6, 0, z + 0.8], 0.1, ch, 3); k.push(); k.translate(x, y, z); k.actor([{ swing: [1, 0, 0.6], amp: 0.13, speed: 5.3, phase: ph }], () => { k.push(); k.rotateX(0.36); k.cyl(0, 0, 0, R, R * 0.2, 0.34, 20, brass, null); k.sphere(0, 0.36, 0, R * 0.19, brass, { n: 8, rows: 5 }); k.pop(); }); k.pop(); k.glow(x + R * 0.4, y + 0.3, z + R * 0.4, 0xffd98a, 1.3, 'chase', 0.6); }; cym(-11, 13.6, -1, 3.7, 0); cym(11, 14.4, -1, 4.1, 2); cym(-11, 7.6, 3, 2.3, 4); cym(7, 17.4, -3, 2.4, 1);
  k.push(); k.translate(0, 15.6, 1.6); for (const s of [-1, 1]) { k.push(); k.translate(s * 3.4, 0, 0); k.actor([{ swing: [0, 0, 1], amp: 0.3, speed: 6, phase: s > 0 ? 0 : 3.1 }], () => { k.strut([s * 0.6, -1, 0], [s * 3.6, 3.8, 0], 0.2, soft(k, 0xe8c896, 0.7), 5); k.sphere(s * 0.6, -1, 0, 0.36, soft(k, 0xe8c896, 0.7), { n: 6, rows: 4 }); }); k.pop(); } k.pop();
  k.light(-9, 10, 8, B, 2.6, 17); k.light(9, 10, 8, A, 2.6, 17); k.light(0, 6, 9, 0xffe2c0, 1.8, 13, 'pulse'); for (const s of [-1, 1]) k.ray(s * 11, 30, -5, [-s * 0.3, -1, 0.15], 30, 0.4, 4.2, s > 0 ? A : B, { strength: 0.3, amp: 0.15 });
}

const VIOLIN = (() => { const h = [[0, 0], [2.9, 0.5], [4.2, 2.6], [3.7, 5.1], [2.6, 6.2], [2.35, 7.6], [2.9, 9], [3.5, 10.6], [3, 12.6], [1.5, 13.8], [0, 14]]; const R = curve(h, 3); return [...R, ...flip(R).slice(1, -1)]; })();
function violin(k, o) {
  const { r } = o, c = r.pick([0x9a4a1c, 0xb05c24, 0x7a2a18]), dk = soft(k, 0x1a1214, 0.3), tilt = r.range(0.1, 0.22) * r.sign(); k.push(); k.translate(Math.sin(tilt) * 9, -0.9, 0); k.rotateZ(tilt); k.rotateY(-tilt); k.scale(1.12);
  plate(k, VIOLIN, -1.1, 0.4, soft(k, shade(c, 0.6), 0.35), soft(k, shade(c, 0.75), 0.35)); for (let i = 0; i < 4; i++) card(k, scaleTo(VIOLIN, 0.95 - i * 0.13, 0, 7), 0.45 + i * 0.06, soft(k, mixColor(c, 0xf0a850, i * 0.2), 0.42 + i * 0.05));
  for (const s of [-1, 1]) neon(k, curve([[s * 1.5, 5], [s * 1.95, 5.3], [s * 1.6, 6.4], [s * 1.75, 7.6], [s * 1.2, 8.3], [s * 0.95, 7.9]], 3), 0.7, 0.13, dk); plate(k, [[-0.75, 0.8], [0.75, 0.8], [1, 4.4], [-1, 4.4]], 0.6, 1, dk); k.box(0, 5.9, 0.9, 2.4, 0.35, 0.9, soft(k, 0xe2b272, 0.6)); plate(k, [[-0.75, 9], [0.75, 9], [0.5, 22], [-0.5, 22]], 0.6, 1.1, dk); k.box(0, 13.5, 0.1, 1, 8.6, 0.8, soft(k, c, 0.4)); k.box(0, 22, 0.3, 0.9, 2.8, 0.9, soft(k, c, 0.4));
  neon(k, curve([[0, 24.6], [-0.2, 25.8], [0.6, 26.5], [1.3, 25.8], [0.9, 25.1], [0.4, 25.5]], 4), 0.4, 0.34, soft(k, c, 0.45)); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; k.box(s * 1.1, 22.5 + i * 0.55, 0.3, 1.4, 0.3, 0.3, dk); k.strut([-0.45 + i * 0.3, 4.4, 1.2], [-0.27 + i * 0.18, 22, 1.2], 0.045, k.mat('metal', 0xf4ead0), 3); } k.pop();
  // the bow draws itself across the strings
  k.push(); k.translate(0, 8.4, 2.4); k.rotateZ(tilt * 0.4 - 0.22 * Math.sign(tilt)); k.actor([{ bob: [3.6, 0, 0], speed: 0.9 }], () => { k.tube(curve([[-12, 0.6, 0], [-4, 1.15, 0], [5, 1.1, 0], [12.4, 0.8, 0]], 4), 0.19, soft(k, 0x7a2f1a, 0.5), 5); k.strut([-11.5, 0, 0], [12.2, 0, 0], 0.11, soft(k, 0xf5efe0, 0.8), 3); k.box(-11.4, -0.1, 0, 1.6, 0.9, 0.4, dk); k.box(12.4, -0.1, 0, 0.4, 1.1, 0.3, soft(k, 0xf5efe0, 0.6)); }); k.pop();
  k.blob(0, -0.6, -0.5, 6, k.mat('rock', tint(k, 0x3c3a44, 0.4)), { ry: 1.3 }); S.uplight(k, -7, 6, 0xffb060, 3, 22, 1); S.uplight(k, 7, 6, k.pal.accent2, 2.6, 22, 1); k.light(0, 17, 9, 0xffdfb4, 1.8, 18); k.glow(0, 8, -2, 0xff9a48, 11, 'breathe', 0.24);
}

function brassHorn(k, pts, bell, m, dark) { k.tube(pts, 0.55, m, 7); const a = pts[pts.length - 1], b = pts[pts.length - 2], d = [a[0] - b[0], a[1] - b[1]], l = Math.hypot(...d); k.push(); k.translate(a[0], a[1], a[2] || 0); k.rotateZ(Math.atan2(d[1] / l, d[0] / l) - Math.PI / 2); k.rotateX(0.42); k.lathe(0, -0.2, 0, bell, 20, m); const [R, y] = bell[bell.length - 1]; k.cyl(0, y - R * 0.12, 0, R * 0.5, R * 0.93, R * 0.1, 18, dark, null); k.push(); k.translate(0, y, 0); k.rotateX(Math.PI / 2); k.ring(0, 0, 0, R, 0.2, m, 22); k.pop(); k.pop(); return a; }
function trumpet(k, o) {
  const { r } = o, g = soft(k, 0xe8a83a, 0.42), hi = gold(k, 0xffd27a), A = k.pal.accent; k.push(); k.translate(-1, 8.6, 0); k.rotateZ(r.range(0.2, 0.34));
  const end = brassHorn(k, [[-13, 0, 0], [9, 0, 0]], [[0.55, 0], [0.75, 2.2], [1.15, 4], [1.9, 5.4], [3.2, 6.6], [4.4, 7.1]], g, glowMat(k, 0xffb54a, 0.3)); k.cyl(-14, 0, 0, 0.1, 0.1, 0.1, 3, g); k.push(); k.translate(-13, 0, 0); k.rotateZ(Math.PI / 2); k.cyl(0, 0, 0, 0.5, 1.15, 1.2, 10, hi); k.pop();
  k.tube(curve([[7, 0, 0.4], [8.6, -0.6, 0.5], [9, -2.2, 0.6], [8, -3.7, 0.6], [5, -4, 0.6], [-5, -4, 0.6], [-7.4, -3.4, 0.6], [-8, -2, 0.5], [-7, -0.5, 0.4], [-5, 0, 0.4]], 3), 0.5, g, 6); for (let i = 0; i < 3; i++) { const x = -2.4 + i * 2.2; k.cyl(x, -5, 0.4, 0.85, 0.85, 6.6, 10, i % 2 ? hi : g); k.push(); k.translate(x, 1.6, 0.4); k.actor([{ bob: [0, 0.45, 0], speed: 3.4 + i, phase: i * 2 }], () => { k.cyl(0, 0, 0, 0.2, 0.2, 1.3, 5, chrome(k)); k.cyl(0, 1.3, 0, 0.6, 0.6, 0.32, 9, soft(k, 0xf6efe0, 0.7)); }); k.pop(); } k.ring(5.2, 1, 0.4, 0.8, 0.18, hi, 10); k.pop();
  // sound pours out of the bell
  const bx = 14.5, by = 14; for (let i = 0; i < 4; i++) k.ray(bx - 1, by - 1, 0.5, [1, 0.1 + i * 0.24, 0], 17, 0.7, 2.4, i % 2 ? 0xffd68a : A, { strength: 0.32, amp: 0.08, speed: 1.4 }); for (let i = 0; i < 6; i++) k.push(), k.translate(bx, by, 1), k.actor([{ path: [[0, 0, 0], [5, 3 + (i % 3), 0], [9, 5 + (i % 3) * 2, 0], [14, 10 + (i % 2) * 3, 0]], speed: 2.6, offset: i / 6 }, { swing: [0, 0, 1], amp: 0.25, speed: 2, phase: i }], () => { const m = glowMat(k, i % 2 ? 0xffd68a : A, 0.4); card(k, ell(0, 0, 0.75, 0.55, 8), 0, m); stroke(k, [0.62, 0], [0.62, 2.6], 0.2, 0, m); if (i % 2) stroke(k, [0.6, 2.6], [1.6, 1.8], 0.34, 0, m); else { card(k, ell(2.2, 0.2, 0.75, 0.55, 8), 0, m); stroke(k, [2.82, 0.2], [2.82, 2.8], 0.2, 0, m); stroke(k, [0.55, 2.6], [2.9, 2.8], 0.4, 0, m); } }), k.pop();
  k.strut([-3, 0, 0.4], [-3.5, 4, 0.4], 0.4, k.mat('stone', 0x3a3d4c), 6); k.lathe(-3, 0, 0.4, [[3.4, 0], [3, 0.8], [1, 1.4], [0.5, 2.4]], 12, k.mat('stone', tint(k, 0x4a4d5c))); S.uplight(k, -8, 6, 0xffc070, 3, 19); S.uplight(k, 7, 7, 0xffd38c, 3, 19); k.light(3, 15, 7, 0xffe6b8, 1.8, 15); k.glow(bx - 2, by - 2, 1, 0xffc46a, 6, 'pulse', 0.4);
}

function saxophone(k, o) {
  const { r } = o, g = soft(k, 0xe0a035, 0.42), hi = gold(k, 0xffd27a), f = r.sign(); k.push(); k.scale(f, 1, 1); k.translate(-1, 0.4, 0); k.rotateZ(-0.12);
  const body = curve([[-4, 25, 0], [-3.4, 18, 0], [-2.6, 11, 0], [-1.8, 5, 0], [0, 1.6, 0], [3, 0.9, 0], [5.4, 3, 0], [6.2, 7, 0]], 5), n = body.length; for (let i = 0; i + 1 < n; i++) k.tube([body[i], body[i + 1]], 0.55 + (i / n) * 1.55, g, 9, 0.55 + ((i + 1) / n) * 1.55); k.push(); k.translate(6.2, 6.6, 0); k.rotateZ(-0.12); k.rotateX(0.3); k.lathe(0, 0, 0, [[2.05, 0], [2.4, 2.6], [3.3, 5], [5, 6.8]], 20, g); k.cyl(0, 5.8, 0, 2.4, 4.6, 0.7, 18, glowMat(k, 0xffb04a, 0.25), null); k.pop();
  k.tube(curve([[-4, 25, 0], [-4, 27, 0], [-5.6, 28.4, 0], [-8, 28, 0], [-9.6, 27, 0]], 4), 0.5, hi, 7, 0.4); k.tube([[-9.4, 27.1, 0], [-11.6, 25.9, 0]], 0.62, k.mat('matte', 0x111118), 7, 0.3); for (let i = 0; i < 9; i++) { const p = body[3 + i * 2]; if (!p) break; disc(k, p[0] + 0.3, p[1], p[2] + 0.9 + i * 0.07, 0.62 + i * 0.05, 0.3, 10, hi, soft(k, i % 3 ? 0xf0c060 : 0xf5efe2, 0.6)); } k.tube(body.slice(4, 20).map(([x, y]) => [x + 1.5, y, 0.8]), 0.14, hi, 4); k.tube(body.slice(8, 24).map(([x, y]) => [x - 1.6, y, 0.8]), 0.14, hi, 4); k.pop();
  k.blob(f, -0.4, 0, 5, k.mat('rock', tint(k, 0x3c3a46, 0.4)), { ry: 1.4 }); for (let i = 0; i < 9; i++) k.push(), k.translate(f * 6, 13.5, 1), k.actor([{ path: [[0, 0, 0], [f * 2, 5, 0], [-f * 1, 10, 0], [f * 3, 17, 0]], speed: 1.7, offset: i / 9 }], () => k.glow(0, 0, 0, i % 2 ? 0xffd08a : k.pal.accent, 1.3, 'steady', 0.7)), k.pop();
  S.uplight(k, -7, 6, 0xffb868, 3, 22, 1); S.uplight(k, 8, 6, k.pal.accent2, 3, 22, 1); k.light(0, 18, 9, 0xffe0b0, 1.9, 18); k.glow(0, 12, -2, k.pal.accent, 13, 'breathe', 0.22);
}

function crowd(k, o) {
  const { r } = o, W = 12, ink = k.mat('matte', 0x0b0c14);
  const C = k.pal.accent, tone = (t) => mixColor(0x0b0c14, C, t); crowdLine(k, r, W, -2.2, 15, { h: 3.4, col: tone(0.42), phones: 0.3, y: 1.5, arms: 0.75 }); crowdLine(k, r, W, 0, 16, { h: 3.3, col: tone(0.2), phones: 0.3, y: 0.7, arms: 0.65 }); crowdLine(k, r, W, 2, 15, { h: 3.1, phones: 0.25, arms: 0.55 });
  for (const s of [-1, 1]) if (r.chance(0.7)) { const x = s * r.range(3, 9); k.push(); k.translate(x, 3, 0.6); k.actor([{ swing: [0, 0, 1], amp: 0.16, speed: 1.8, phase: s }], () => { k.strut([0, 0, 0], [0, 4.4, 0], 0.06, ink, 3); card(k, curve([[0, 4.4], [1.3, 4.6], [2.6, 4.2], [3.4, 4.4], [3.4, 2.8], [2.6, 2.6], [1.3, 3], [0, 2.8]], 2, true), 0, soft(k, s > 0 ? k.pal.accent : k.pal.accent2, 0.8, 0.4)); }); k.pop(); }
  k.light(0, 4.5, -4.5, k.pal.accent, 2.6, 16, 'pulse'); k.light(-8, 4, -4, k.pal.accent2, 2, 13); k.light(8, 4, -4, k.pal.accent2, 2, 13); k.glow(0, 2.5, -4, k.pal.accent, 10, 'pulse', 0.3);
}

function lasers(k, o) {
  const { r } = o, A = k.pal.accent, B = k.pal.accent2, dk = k.mat('metal', 0x232633), hero = o.role === 'hero', n = hero ? 5 : 3, sp = hero ? 6 : 4.4;
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * sp, c = i % 2 ? A : B, y = 1.6 + Math.sin(((i + 0.5) / n) * Math.PI) * (hero ? 5 : 3); k.strut([x, 0, 0], [x, y, 0], 0.24, dk, 4); k.box(x, 0, 0, 2.2, 0.3, 2.2, dk); k.box(x, y, 0, 1.8, 1.1, 1.6, dk); k.box(x, y + 1.1, 0.2, 1.2, 0.12, 0.9, glowMat(k, c, 0.9)); k.glow(x, y + 1.2, 0.6, c, 2.4, 'pulse', 0.9); k.push(); k.translate(x, y + 1.2, 0); k.actor([{ swing: [0, 0, 1], amp: 0.5, speed: 0.55, phase: i * 0.9 }], () => { const m = hero ? 6 : 5; for (let j = 0; j < m; j++) { const a = (j / (m - 1) - 0.5) * 1.3; k.ray(0, 0, 0, [Math.sin(a), Math.cos(a), 0], 62, 0.13, 0.34, c, { strength: 0.95, mode: j % 2 ? 'steady' : 'pulse' }); } }); k.pop(); k.light(x, y + 2, 2.5, c, 1.3, 9, 'pulse'); }
  k.tube([[-sp * n / 2, 0.15, 1.5], [0, 0.15, 2], [sp * n / 2, 0.15, 1.3]], 0.12, dk, 3);
}

// A singer alone in the light of two lamps: a small stage with a curtain and a truss above it.
function spotlight(k, o) {
  const { r } = o, dk = k.mat('metal', tint(k, 0x2d3142)), c = 0xffeccb, f = r.sign(), wood = k.mat('wood', tint(k, 0x5a3a30)), H = 11.5, red = r.pick([0x7a1f2c, 0x3a2050, k.pal.accent]);
  k.cyl(0, -1, 0, 9.4, 9, 1.9, 30, k.mat('wood', tint(k, 0x3a2a2c)), wood); for (const q of [3.2, 6]) k.cyl(0, 0.9, 0, q + 0.06, q + 0.06, 0.02, 26, k.mat('wood', shade(wood.a, 0.8)), wood);
  k.cyl(f * 0.6, 0.93, 0.8, 3.1, 3.1, 0.05, 22, dk, soft(k, 0xffe2b0, 0.9));
  // Curtain hanging from the arc of the truss.
  const n = 22, P = (i, y, d = 0) => { const a = Math.PI * (0.06 + (0.88 * i) / n), R = 8.2 + (i % 2) * 0.45 + d; return [Math.cos(a) * R, y, -Math.sin(a) * R * 0.62]; };
  for (let i = 0; i < n; i++) k.poly([P(i, 0.9), P(i + 1, 0.9), P(i + 1, H - 0.6), P(i, H - 0.6)].reverse(), soft(k, shade(red, i % 2 ? 0.95 : 0.62), 0.16));
  k.tube(Array.from({ length: 12 }, (_, i) => P((i * n) / 11, H - 0.4)), 0.24, dk, 5); for (const i of [0, n]) k.strut(P(i, 0), P(i, H - 0.4), 0.24, dk, 5); k.tube([P(0, H - 0.4), [5, H + 1.2, 3.4], [-5, H + 1.2, 3.4], P(n, H - 0.4)], 0.2, dk, 5);
  for (const s of [-1, 1]) { const x = s * 4.6, y = H + 0.6, tx = f * 0.6 - x, ty = 1 - y, tz = -2.6, l = Math.hypot(tx, ty, tz); k.sphere(x, y, 3.4, 0.75, dk, { n: 9, rows: 6 }); k.glow(x + (tx / l) * 0.9, y + (ty / l) * 0.9, 3.4, c, 2.6); k.ray(x, y, 3.4, [tx / l, ty / l, tz / l], l, 0.7, 3, c, { strength: 0.6 }); }
  // The one who sings, with a stool beside the stand.
  k.push(); k.translate(f * 0.6, 0.95, 0.6); k.scale(1.35); const gown = r.chance(0.5), coat = soft(k, gown ? k.pal.accent : 0x22242e, 0.35), skin = k.mat('matte', r.pick([0xc89878, 0x8a6048, 0xd8b090, 0x6a4a3a])); if (gown) k.frustum(0, 0, 0, 1.1, 0.8, 0.44, 0.3, 1.1, coat); else for (const s of [-0.13, 0.13]) k.box(s, 0, 0, 0.19, 0.95, 0.22, k.mat('matte', 0x14151c)); k.frustum(0, 0.9, 0, 0.46, 0.3, 0.58, 0.3, 0.68, coat); k.sphere(0, 1.8, 0, 0.21, skin, { n: 8, rows: 6 }); k.sphere(0, 1.88, -0.04, 0.23, k.mat('matte', r.pick([0x1a1418, 0x4a3020])), { n: 8, rows: 4, from: 0.45 }); k.strut([0.24, 1.5, 0], [0.12, 1.45, 0.5], 0.08, coat, 4); k.strut([-0.26, 1.5, 0], [-0.62, 1.1, 0.15], 0.08, coat, 4);
  k.cyl(0.1, 0, 0.62, 0.34, 0.3, 0.07, 9, dk); k.strut([0.1, 0, 0.62], [0.1, 1.55, 0.58], 0.035, dk, 4); k.sphere(0.1, 1.66, 0.52, 0.1, chrome(k), { n: 6, rows: 5 }); k.box(-1.7, 0, -0.3, 0.6, 0.75, 0.6, k.mat('wood', 0x3a2016)); k.pop();
  k.light(f * 0.6, 5, 4.5, c, 3, 11); k.light(-f * 6, 5, 2, red, 1.6, 11);
}

// Rack of stage lamps shaped like a tower. Good filler for concerts.
function lamptower(k, o) {
  const { r } = o, m = k.mat('metal', tint(k, 0x6a728c)), h = r.range(11, 15), A = k.pal.accent; truss(k, [-1, 0, 0], [-1, h, 0], 2, m); truss(k, [-1, 0, -2], [-1, h, -2], 2, m); k.box(0, h, -1, 5.6, 4, 0.5, k.mat('matte', 0x14151f)); for (let i = 0; i < 12; i++) { const x = -2 + (i % 4) * 1.35, y = h + 0.8 + Math.floor(i / 4) * 1.2; disc(k, x, y, -0.75, 0.42, 0.2, 8, m, glowMat(k, 0xffe6b0, 0.75)); if (i % 2) k.glow(x, y, -0.3, 0xffe0a8, 1.7, 'chase', 0.7); } k.light(0, h, 3, 0xffe0a8, 2, 16); k.ray(0, h + 1, 0, [r.range(-0.3, 0.3), -0.5, 1], 14, 1.5, 5, A, { strength: 0.2 });
}

const ALL = [
  { id: 'paparazzi', name: 'Wall of Flashes', size: [42, 12, 14], roles: ['hero', 'mid', 'near'], tags: { luxury: 1, urban: 0.3, city: 0.3, party: 0.4 }, not: ['undersea', 'skyisles', 'crater'], rare: 0.12, build: paparazzi },
  { id: 'redcarpet', name: 'Red Carpet', size: [30, 26, 24], roles: ['hero'], tags: { luxury: 1.1, party: 0.6, gold: 0.7, city: 0.5, urban: 0.4 }, not: ['undersea'], rare: 0.6, build: redcarpet },
  { id: 'limo', name: 'Stretch Limousine', size: [22, 4, 7], roles: ['mid', 'mover'], tags: { luxury: 1, vehicle: 1, city: 0.6, urban: 0.6, party: 0.4 }, layouts: ['street', 'valley', 'dunes', 'mirror'], build: limo },
  { id: 'stage', name: 'Midnight Stage', size: [40, 22, 20], roles: ['hero'], tags: { music: 1.2, party: 0.9, light: 0.5, urban: 0.3 }, not: ['undersea', 'rooftops'], build: stage },
  { id: 'djbooth', name: 'Dance Altar', size: [17, 12, 9], roles: ['mid', 'hero'], tags: { music: 1, party: 1.1, neon: 0.7, tech: 0.4 }, not: ['undersea'], build: djbooth },
  { id: 'discoball', name: 'Mirror Ball', size: [20, 26, 18], roles: ['hero', 'sky'], tags: { party: 1.1, music: 0.9, retro: 0.8, dreamy: 0.4, light: 0.5 }, build: discoball },
  { id: 'speakers', name: 'Wall of Sound', size: [23, 22, 8], roles: ['hero', 'mid'], tags: { music: 1.1, party: 0.7, tech: 0.4, urban: 0.4 }, not: ['undersea'], build: speakers },
  { id: 'guitar', name: 'Giant Guitar', size: [18, 32, 10], roles: ['hero'], tags: { music: 1.2, retro: 0.6, roadtrip: 0.6, fire: 0.2 }, build: guitar },
  { id: 'piano', name: 'Grand Piano', size: [30, 30, 20], roles: ['hero'], tags: { music: 1.1, melancholy: 0.8, romance: 0.7, dreamy: 0.8, water: 0.4, luxury: 0.3 }, floats: true, build: piano },
  { id: 'vinyl', name: 'Turning Record', size: [38, 28, 9], roles: ['hero'], tags: { music: 1.1, retro: 1, dreamy: 0.4 }, build: vinyl },
  { id: 'cassette', name: 'Mixtape', size: [26, 17, 8], roles: ['hero', 'mid'], tags: { music: 0.9, retro: 1.2, romance: 0.3, childhood: 0.3 }, build: cassette },
  { id: 'boombox', name: 'Boombox', size: [30, 20, 9], roles: ['hero', 'mid'], tags: { music: 1, retro: 1, urban: 0.7, party: 0.7 }, build: boombox },
  { id: 'jukebox', name: 'Jukebox', size: [16, 22, 7], roles: ['hero', 'mid'], tags: { music: 1, retro: 1.2, roadtrip: 0.5, neon: 0.4, cozy: 0.2 }, build: jukebox },
  { id: 'microphone', name: 'Silver Microphone', size: [18, 30, 14], roles: ['hero', 'mid'], tags: { music: 1.1, retro: 0.7, luxury: 0.4, light: 0.3 }, build: microphone },
  { id: 'radio', name: 'Old Radio', size: [20, 20, 8], roles: ['hero', 'mid'], tags: { music: 0.9, retro: 1, cozy: 0.6, lonely: 0.4 }, build: radio },
  { id: 'headphones', name: 'Headphone Gate', size: [30, 27, 12], roles: ['hero', 'mid'], tags: { music: 1.1, tech: 0.7, urban: 0.4, dreamy: 0.4 }, build: headphones },
  { id: 'drums', name: 'Thunder Kit', size: [27, 20, 14], roles: ['hero', 'mid'], tags: { music: 1.1, party: 0.5, storm: 0.3, epic: 0.3 }, build: drums },
  { id: 'violin', name: 'Violin', size: [18, 31, 9], roles: ['hero'], tags: { music: 1, romance: 0.7, melancholy: 0.8, sacred: 0.2 }, build: violin },
  { id: 'trumpet', name: 'Golden Trumpet', size: [32, 22, 9], roles: ['hero', 'mid'], tags: { music: 1, gold: 0.7, retro: 0.5, hope: 0.4, party: 0.4 }, build: trumpet },
  { id: 'saxophone', name: 'Saxophone', size: [20, 30, 10], roles: ['hero'], tags: { music: 1, romance: 0.7, retro: 0.6, city: 0.4, melancholy: 0.4, gold: 0.4 }, build: saxophone },
  { id: 'crowd', name: 'Singing Crowd', size: [26, 8, 8], roles: ['mid'], tags: { music: 0.9, party: 1, sport: 0.4, hope: 0.3 }, not: ['undersea', 'rooftops', 'crater'], rare: 0.15, build: crowd },
  { id: 'lasers', name: 'Laser Garden', size: [24, 9, 6], roles: ['mid', 'hero'], tags: { party: 1, neon: 0.9, music: 0.7, tech: 0.7, cyber: 0.7, light: 0.6 }, not: ['undersea'], build: lasers },
  { id: 'spotlight', name: 'Lone Spotlight', size: [20, 14, 13], roles: ['mid', 'hero'], tags: { music: 0.8, lonely: 0.7, light: 0.7, melancholy: 0.5, luxury: 0.3 }, not: ['undersea'], build: spotlight },
  { id: 'lamptower', name: 'Lamp Tower', size: [7, 18, 4], roles: ['mid'], tags: { music: 0.8, sport: 0.8, party: 0.5, light: 0.5 }, not: ['undersea'], build: lamptower },
  ...love, ...places,
];

// Real scenery may turn up on any ride where it fits. Everything else is a prop for a song: on ordinary
// rides it stays uncommon and only its strongest tags count.
const SCENERY = new Set(['candles', 'roses', 'cinema', 'bench', 'swingset', 'umbrella_couple', 'hospital', 'courthouse', 'prison', 'smoke_stack', 'coffee_shop', 'pizza', 'supermarket', 'school', 'rollerink', 'iceRink', 'pool', 'palmsneon', 'beachbar', 'surfboards', 'church_neon', 'christmastree', 'snowman', 'gingerbread', 'presents', 'santa_sleigh']);
export default ALL.map((a) => {
  if (SCENERY.has(a.id)) return a.id === 'candles' || a.id === 'bench' ? { ...a, rare: 0.4 } : a;
  const top = Math.max(...Object.values(a.tags)), tags = Object.fromEntries(Object.entries(a.tags).map(([t, v]) => [t, v < top * 0.7 ? +(v * 0.45).toFixed(2) : v]));
  return { ...a, tags, rare: a.rare ?? (a.roles.includes('sky') ? 0.12 : 0.3) };
});
