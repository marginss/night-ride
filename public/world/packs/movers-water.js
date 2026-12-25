// Ships and boats, whales and everything that swims.
import { TAU, HALF, tint, lit, world, glide, loft, twoTone, hull, pane, windows, person, beam, spot, only, spanAt, eyeOf, sync, mixColor, shade } from './movers-kit.js';

const SEA = ['coast', 'lake', 'mirror'];
// Hull with a raised bow. Returns the deck height at t (0 stern .. 1 bow).
export function boat(k, { L, B, D, sheer = 0.5, stern = 0.75, bow = 0.4, draft = 0.8, rail }, m, deck, stripe) {
  const n = 12, at = (t) => { const b = t > 1 - bow ? Math.pow(Math.max(0, 1 - (t - 1 + bow) / bow), 0.6) : stern + (1 - stern) * Math.min(1, t * 3); return [(t - 0.5) * L, (B / 2) * b, D + sheer * Math.pow(Math.abs(t - 0.35) / 0.65, 2)]; };
  let p = null;
  for (let i = 0; i <= n; i++) {
    const [x, b, y] = at(i / n), rake = i === n ? 0.94 : 1, q = [[x, y, b], [x * rake, 0.05, b * 0.84], [x * rake * 0.97, -draft, b * 0.3], [x * rake * 0.97, -draft, -b * 0.3], [x * rake, 0.05, -b * 0.84], [x, y, -b]];
    if (p) { for (let j = 0; j < 5; j++) k.poly([p[j], q[j], q[j + 1], p[j + 1]], m); k.poly([p[0], q[0], q[5], p[5]].map((a) => [a[0], a[1] - 0.12, a[2]]), deck); if (stripe) k.poly([p[0], q[0], [q[0][0], q[0][1] + 0.16, q[0][2] + 0.03], [p[0][0], p[0][1] + 0.16, p[0][2] + 0.03]], stripe); if (rail) k.poly([[p[0][0], p[0][1] + rail, p[0][2]], [q[0][0], q[0][1] + rail, q[0][2]], [q[0][0], q[0][1] + rail - 0.07, q[0][2]], [p[0][0], p[0][1] + rail - 0.07, p[0][2]]], stripe || deck); }
    else k.poly(q, m);
    p = q;
  }
  return (t) => at(t)[2];
}
const swell = (r, a = 1) => [{ bob: [0, 0.12 * a, 0], speed: r.range(0.6, 0.9), phase: r() * 6 }, { swing: [0, 0, 1], amp: 0.018 * a, speed: r.range(0.5, 0.8), phase: r() * 6 }, { swing: [1, 0, 0], amp: 0.03 * a, speed: r.range(0.6, 0.9), phase: r() * 6 }];
const wake = (k, x, b, len, y = 0.06) => { const m = k.mat('snow', tint(k, 0xb9c9dc, 0.45)); for (const s of [-1, 1]) k.poly([[x, y, s * b], [x - len, y, s * (b + len * 0.16)], [x - len * 0.9, y, s * (b + len * 0.1)]], m); };
const garland = (k, r, a, b, sag, cols, size = 0.4, n = 12) => k.cable(a, b, sag, 0.03, k.mat('metal', 0x2a2f3c), n, (p, i) => k.glow(p[0], p[1], p[2], cols[i % cols.length], size, 'steady', 0.85));
// Lane on the water for the layout.
const lane = (o, z) => (o.layout === 'swamp' ? -11.5 : z - (o.z < -33 ? 7 : 0) - (o.place === 'beach' ? 28 : 0)); // off a beach the water begins further out

function cruise(k, o) {
  const { r } = o;
  world(k, o, () => {
    const L = r.range(66, 82), z = lane(o, -37), n = 2, dir = r.sign(), white = tint(k, 0xd4d9e4, 0.14), hc = tint(k, r.pick([0x1f2c4c, 0xd4d9e4, 0x3a1c26]), 0.1), fun = tint(k, r.pick([0xb5352f, 0xd08a2a, 0x2f7f9a]), 0.1), decks = r.int(5, 6), win = k.pal.window;
    for (let g = 0; g < n; g++) glide(k, { y: o.level, z, v: dir * 2.2, len: L, offset: 0.4 + g / n + r.range(0, 0.14), extra: [{ swing: [1, 0, 0], amp: 0.006, speed: 0.4 }] }, () => {
      const m = k.mat('metal', hc), wm = k.mat('matte', white), d = k.mat('wood', 0x7d6450), dark = k.mat('metal', 0x1a1e2b);
      boat(k, { L, B: 10, D: 5, sheer: 1.7, bow: 0.3, draft: 1, rail: 0.9 }, m, d, wm); wake(k, L / 2 - 1, 1, 30); wake(k, -L / 2, 3.5, 16);
      for (const y of [1.6, 3.3]) for (let x = -L * 0.44; x < L * 0.36; x += 1.7) if (r.chance(0.8)) pane(k, x, y, 5.04, 0.55, 0.5, lit(k, r.chance(0.8) ? win : 0xe8f0ff, 0.25));
      pane(k, -L * 0.05, 0.5, 5.05, L * 0.78, 0.22, k.mat('matte', fun));
      const deck = k.mat('office', shade(white, 0.8), win, 0.82), slab = k.mat('matte', shade(white, 1.05));
      let y = 5.1, x0 = -L * 0.45, x1 = L * 0.3;
      for (let i = 0; i < decks; i++) { const w = x1 - x0, b = 9.4 - i * 0.55; k.box((x0 + x1) / 2, y, 0, w, 2.3, b, deck); k.box((x0 + x1) / 2 - 0.4, y + 2.12, 0, w + 1.4, 0.24, b + 1.1, slab); if (i % 2 === 0) pane(k, (x0 + x1) / 2, y + 2.02, b / 2 + 0.56, w + 1, 0.07, lit(k, i ? k.pal.accent : win, 0.35)); y += 2.36; x0 += r.range(1.4, 3.4); x1 -= r.range(1.2, 2.8); }
      for (let i = 0; i < 6; i++) { const x = -L * 0.32 + i * L * 0.1; k.at(x, 7.8, 5.25, 0, 1, () => { loft(k, [[-1.6, 0, 0, 0.1], [-1, -0.05, 0, 0.5, 0.5], [1, -0.05, 0, 0.5, 0.5], [1.6, 0, 0, 0.1]], k.mat('matte', tint(k, 0xe07a2c, 0.1)), 6); }); }
      k.box(x1 - 2.2, y, 0, 4.4, 1.9, 9.4, k.mat('matte', white)); pane(k, x1 - 2.2, y + 0.7, 4.73, 4, 0.8, lit(k, 0xbfe6ff, 0.05)); k.box(x1 + 0.02, y + 0.7, 0, 0.06, 0.8, 8.6, lit(k, 0xbfe6ff, 0.05));
      for (const x of r.chance(0.5) ? [x0 + 6] : [x0 + 4, x0 + 12]) { k.push(); k.translate(x, y, 0); k.rotateZ(0.12); k.cyl(0, 0, 0, 2, 1.7, 5, 12, k.mat('matte', fun)); k.cyl(0, 3.7, 0, 1.82, 1.72, 1.3, 12, dark); k.box(0, 1.6, 1.75, 1.5, 1.5, 0.2, lit(k, 0xffffff, 0)); k.pop(); k.light(x + 1, y + 1.5, 5, win, 1.4, 12); k.glow(x - 0.8, y + 5.5, 0, 0xff3a2a, 1.3, 'blink'); }
      const mast = [x1 - 7, y + 7, 0]; k.strut([x1 - 7, y, 0], mast, 0.16, dark); k.actor([], () => {}); garland(k, r, [L * 0.49, 8.2, 0], mast, 1.6, [win, k.pal.accent, 0xffffff, k.pal.accent2], 0.75, 16); garland(k, r, mast, [-L * 0.48, 7.2, 0], 3, [win, k.pal.accent, 0xffffff, k.pal.accent2], 0.75, 22);
      k.box((x0 + x1) / 2 - 4, y, 2.4, 9, 0.18, 3.4, lit(k, 0x49d8e8, 0.25)); k.glow((x0 + x1) / 2 - 4, y + 0.8, 3, 0x49d8e8, 5, 'steady', 0.4); for (let i = 0; i < 10; i++) { const x = x0 + 2 + i * (x1 - x0 - 6) / 9; pane(k, x, y, 3.9 + r() * 0.3, 0.3, 1.1, dark); }
      for (const x of [-L * 0.25, L * 0.12]) { k.light(x, 6, 9, win, 2, 20); }
    });
  });
}

function sailboats(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 11, dir = r.sign(), pal = [0xf2dcb4, 0xe7a86a, k.pal.accent, 0xd96a4a, 0xe9e4f2, k.pal.accent2];
    for (let i = 0; i < n; i++) { const z = lane(o, -17 - (i % 4) * 7.4 - r() * 2), s = r.range(0.85, 1.25); if (o.layout === 'coast' && z < -46 && o.place !== 'beach') continue;
      glide(k, { y: o.level, z, v: dir * (0.8 + (i % 4) * 0.28), len: 12, offset: 0.5 + i / n + r.range(-0.03, 0.03), extra: [{ bob: [0, 0.1, 0], speed: 0.8, phase: i }, { swing: [1, 0, 0], amp: 0.05, speed: r.range(0.5, 0.8), phase: r() * 6 }, { swing: [0, 0, 1], amp: 0.025, speed: r.range(0.6, 0.9), phase: r() * 6 }] }, () => k.at(0, 0, 0, 0, s, () => {
        const L = 7, H = r.range(8, 9.6), c = tint(k, r.pick([0xd9dce6, 0x6b3a2c, 0x27405f, 0x7a2c30]), 0.12), sc = mixColor(r.pick(pal), 0xffe3b8, 0.35), sail = k.mat('cloth', sc, shade(sc, 0.86), r.range(0.5, 0.9), 0.1, r.range(0.4, 1.6)), junk = r.chance(0.3), wood = k.mat('wood', tint(k, 0x7a5a40, 0.15));
        boat(k, { L, B: 2.2, D: 0.75, sheer: 0.45, bow: 0.55, draft: 0.4 }, k.mat('matte', c), wood, k.mat('gold', 0xb98a4c)); k.box(-0.5, 0.7, 0, 2.2, 0.55, 1.2, k.mat('wood', tint(k, 0x8a6a4a))); windows(k, r, -1.4, 0.4, 0.88, 0.61, 0.35, 0.22, 0.2, 0xffc878, { people: 0, e: 0.4 });
        k.strut([0.6, 0.6, 0], [0.6, H, 0], 0.07, wood);
        const bellied = (A, B2, C, b) => { const N = 5; for (let a = 0; a < N; a++) { const row = (t) => { const p = A.map((v, q) => v + (C[q] - v) * t), q2 = B2.map((v, q) => v + (C[q] - v) * t); return [0, 0.33, 0.67, 1].map((u) => [p[0] + (q2[0] - p[0]) * u, p[1] + (q2[1] - p[1]) * u, p[2] + b * Math.sin(u * 3.14) * Math.sin(Math.min(1, t * 1.1 + 0.15) * 3.14)]); }, a0 = row(a / N), a1 = row((a + 1) / N); for (let u = 0; u < 3; u++) k.poly([a0[u], a0[u + 1], a1[u + 1], a1[u]], sail, [[u, a], [u + 1, a], [u + 1, a + 1], [u, a + 1]]); } };
        if (junk) for (let j = 0; j < 5; j++) { const y0 = 1.5 + j * (H - 2) / 5, y1 = y0 + (H - 2) / 5, w = 3.3 - j * 0.25; k.poly([[0.9, y0, 0.1], [0.9, y1, 0.1], [0.6 - w + 0.4, y1 + 0.5, 0.35], [0.5 - w, y0 + 0.4, 0.4]], sail); k.strut([1, y0, 0.12], [0.4 - w, y0 + 0.4, 0.42], 0.04, wood); }
        else { k.strut([0.6, 1.5, 0], [-2.9, 1.6, 0.35], 0.05, wood); bellied([0.45, 1.6, 0], [-2.8, 1.7, 0.35], [0.5, H - 0.2, 0], 0.5); bellied([3.4, 1.1, 0], [0.8, 1.4, 0.3], [0.7, H * 0.86, 0], 0.45); }
        k.glow(0.6, H + 0.15, 0, 0xfff0c8, 0.6); k.glow(-3.3, 1.7, 0, 0xffb04e, 1.7, 'candle'); k.strut([-3.3, 0.8, 0], [-3.3, 1.6, 0], 0.03, wood); k.at(-2.4, 1, 0, 0, 1, () => person(k, k.mat('matte', 0x24283a), { lean: -0.1, arms: [-0.5, -0.1] })); if (i % 3 === 0) k.light(-1, 2.4, 2, 0xffc27a, 1.1, 8); wake(k, 3, 0.3, 7);
      })); }
  });
}

const gull = (k, c, s = 1, sp = 5, amp = 0.4) => { const m = k.mat('matte', c), w = k.mat('matte', shade(c, 0.85)); loft(k, [[-0.45 * s, 0, 0, 0.02, 0.1 * s], [-0.2 * s, 0, 0, 0.08 * s], [0.15 * s, 0.02 * s, 0, 0.1 * s], [0.4 * s, 0.05 * s, 0, 0.02]], m, 5); for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.actor([{ swing: [1, 0, 0], amp, speed: sp }], () => k.poly([[0.18 * s, 0.03, 0], [-0.14 * s, 0.03, 0], [-0.28 * s, 0.12 * s, 0.95 * s], [0.02, 0.14 * s, 0.6 * s]], w)); k.pop(); } };

function fishingboat(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 4, dir = r.sign(), z = lane(o, -29);
    for (let g = 0; g < n; g++) glide(k, { y: o.level, z: z - (g % 2) * 6, v: dir * 1.7, len: 20, offset: 0.48 + g / n + r.range(-0.06, 0.06), extra: swell(r, 1.3) }, () => {
      const L = r.range(11.5, 15), c = tint(k, r.pick([0x2c5f73, 0x9a3a2f, 0x33684c, 0x2e3f6b]), 0.12), squid = r.chance(0.5), w = k.mat('matte', tint(k, 0xd8d6cc, 0.15)), d = k.mat('wood', tint(k, 0x6c5644)), iron = k.mat('metal', tint(k, 0x5d6474)), win = 0xffcf8a;
      const top = boat(k, { L, B: 4, D: 1.5, sheer: 1.3, bow: 0.4, draft: 0.8, rail: 0.5 }, k.mat('wood', c), d, w); pane(k, -0.6, 0.35, 2.03, L * 0.55, 0.12, w);
      const cx = r.pick([-L * 0.2, L * 0.12]); k.box(cx, 1.5, 0, 3.6, 2, 2.7, w); k.box(cx + 0.3, 3.5, 0, 2.6, 1.5, 2.3, w); k.box(cx + 0.3, 5, 0, 3.2, 0.16, 2.8, k.mat('matte', c)); windows(k, r, cx - 0.9, cx + 1.5, 3.95, 1.17, 0.6, 0.65, 0.12, win, { e: 0.4, people: 0.4 }); windows(k, r, cx - 1.4, cx + 1.4, 2.2, 1.37, 0.5, 0.5, 0.5, win, { e: 0.3, people: 0 }); k.box(cx + 1.62, 3.95, 0, 0.05, 0.65, 1.9, lit(k, win, 0.3));
      const mx = cx > 0 ? -L * 0.12 : L * 0.16, H = 8.5; k.strut([mx, 1.4, 0], [mx, H, 0], 0.13, iron); for (const s of [1, -1]) { k.strut([mx, 2.4, 0], [mx + s * 4.4, H - 1.5, s > 0 ? 1.6 : 0.6], 0.08, iron); k.strut([mx, H, 0], [mx + s * 4.4, H - 1.5, s > 0 ? 1.6 : 0.6], 0.03, iron, 3); }
      k.strut([mx, H, 0], [L / 2 - 0.3, top(1), 0], 0.025, iron, 3); k.strut([mx, H, 0], [-L / 2 + 0.3, top(0), 0], 0.025, iron, 3);
      const net = k.mat('holo', tint(k, 0x4c6d62, 0.2), 0x1f2f33, 0); k.actor([{ swing: [0, 0, 1], amp: 0.06, speed: 1.1 }], () => k.cone(mx + (cx > 0 ? -4.2 : 4.2), H - 5.2, 0.6, 1.1, 3.6, 7, net));
      if (squid) { for (let i = 0; i < 9; i++) { const x = -L * 0.38 + (i * L * 0.76) / 8, y = 5.6 + 0.4 * Math.cos(i); k.sphere(x, y, 0.9, 0.2, lit(k, 0xf3ffe8, 0.9), { n: 6, rows: 4 }); k.glow(x, y, 1, r.pick([0xe9fff0, 0xc8ffe6]), 1.9, 'steady', 0.75); } k.strut([-L * 0.4, 6, 0.9], [L * 0.4, 6, 0.9], 0.04, iron); k.light(0, 5, 3, 0xd8ffee, 3, 20); for (let i = -1; i < 2; i++) k.ray(i * 3, 5.6, 1, [i * 0.12, -1, 0.35], 9, 0.4, 3, 0xd8ffee, { strength: 0.2 }); }
      else { k.lamp(mx, H + 0.1, 0, 0xffe2a8, 1.3, 14); k.lamp(cx - 2.4, 3.4, 1, 0xffb35c, 1.4, 11); }
      k.glow(L / 2 - 1.5, 2.7, 1.2, 0x4bff8a, 0.7); k.glow(-L / 2 + 0.4, 2.6, 1, 0xff4a3a, 0.7); for (const [x, q] of [[-L * 0.38, -0.5], [mx + 1.6, 0.5]]) k.at(x, 2.1, 0.7, 0, 1, () => person(k, k.mat('matte', tint(k, 0xd99a2e, 0.15)), { arms: [q, -0.1], hat: k.mat('matte', 0xc98a22), legs: [[0, -0.35], [0, -0.75]] }));
      for (let i = 0; i < 4; i++) k.box(-L * 0.42 + i * 0.7, 1.5 + (i % 2) * 0.4, -0.6 + r() * 0.8, 0.6, 0.4, 0.6, k.mat('wood', tint(k, r.pick([0x8a6a45, 0xb0533a, 0x3f7a80]))));
      for (let i = 0; i < 4; i++) k.push().translate(-3, 7.5 + r() * 2.5, 0) && k.actor([{ orbit: [r.range(4, 7), 0.6, r.range(2, 4)], speed: r.range(0.4, 0.7), phase: r() * 6, face: true }], () => gull(k, 0xcfd4e0, 1.1, r.range(4, 6))) && k.pop();
      wake(k, L / 2 - 1.5, 0.6, 14);
    });
  });
}

function gondolas(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 8, dir = r.sign(), z0 = o.layout === 'swamp' ? -11.5 : -17.5;
    for (let i = 0; i < n; i++) glide(k, { y: o.level, z: z0 - (o.layout === 'swamp' ? 0 : (i % 3) * 5.5), v: dir * (0.95 + (i % 3) * 0.2), len: 12, offset: 0.5 + i / n + r.range(-0.025, 0.025), extra: swell(r, 0.7) }, () => {
      const L = 9.6, c = tint(k, r.pick([0x14151d, 0x171a26, 0x2a1518]), 0.08), m = k.mat('metal', c), gold = k.mat('gold', 0xd2a24e), red = tint(k, r.pick([0x9c2434, 0x4c2f86, 0x1f6a72]), 0.08), n2 = 14; let p = null;
      for (let j = 0; j <= n2; j++) { const t = (j / n2) * 2 - 1, b = 0.72 * Math.pow(Math.max(0, 1 - t * t), 0.6), y = 0.42 + 1.5 * Math.pow(Math.abs(t), 4.5), q = [[t * L / 2, y, b], [t * L / 2 * 0.96, y * 0.55 - 0.35 + 0.5 * t * t, 0], [t * L / 2, y, -b]]; if (p) { k.poly([p[0], q[0], q[1], p[1]], m); k.poly([p[1], q[1], q[2], p[2]], m); k.poly([p[0], q[0], q[2], p[2]].map((a) => [a[0], a[1] - 0.12, a[2]]), k.mat('wood', 0x3a2620)); k.tube([p[0], q[0]], 0.035, gold, 3); } p = q; }
      k.poly([[L / 2, 1.9, 0.02], [L / 2 + 0.25, 2.5, 0.02], [L / 2 - 0.35, 2.75, 0.02], [L / 2 - 0.25, 1.6, 0.02]], k.mat('metal', 0xc4ccda)); for (let j = 0; j < 5; j++) k.box(L / 2 + 0.15, 1.5 + j * 0.2, 0, 0.4, 0.07, 0.03, k.mat('metal', 0xc4ccda));
      if (r.chance(0.45)) { const cl = k.mat('cloth', red, shade(red, 0.8), 0.12); for (const x of [-0.9, 0.9]) for (const s of [-0.5, 0.5]) k.strut([x, 0.4, s], [x, 1.75, s], 0.03, gold, 3); k.cyl(0, 1.75, 0, 1.4, 0.2, 0.42, 6, cl); for (let j = 0; j < 6; j++) k.poly([[-1.1 + j * 0.37, 1.76, 0.62], [-0.74 + j * 0.37, 1.76, 0.62], [-0.92 + j * 0.37, 1.5, 0.64]], gold); }
      k.box(-0.35, 0.35, 0, 0.7, 0.55, 1.05, k.mat('cloth', red, red, 0.1)); k.at(0, 0.75, 0.18, 0, 0.92, () => person(k, k.mat('matte', 0x23273a), { lean: -0.12, arms: [0.3, -0.25], legs: [[0.42, -0.05], [0.5, -0.4]] })); k.at(0.1, 0.72, -0.28, 0, 0.86, () => person(k, k.mat('cloth', tint(k, r.pick([0xc94a6a, 0xd9c6a6, 0x5a86b8]), 0.1)), { lean: -0.25, arms: [0.3, -0.25] }));
      k.push(); k.translate(-3.5, 1.65, 0); k.actor([{ swing: [0, 0, 1], amp: 0.09, speed: 1.25 }], () => { person(k, k.mat('cloth', 0xd9dbe4, 0x26345e, 0, 0, 5), { lean: 0.18, hat: k.mat('cloth', 0xd6b87a, 0xb0303a), arms: [0.62, -0.02], legs: [[0.06, -0.42], [0, -0.86]] }); k.push(); k.translate(0.65, 0.3, 0.35); k.rotateZ(-0.62); k.actor([{ swing: [0, 0, 1], amp: 0.3, speed: 1.25, phase: 1.2 }, { swing: [1, 0, 0], amp: 0.12, speed: 1.25, phase: 2.6 }], () => { k.strut([0, 0.7, 0], [0, -2.4, 0], 0.035, k.mat('wood', 0x8a6440)); k.box(0, -2.9, 0, 0.2, 0.7, 0.05, k.mat('wood', 0x8a6440)); }); k.pop(); }); k.pop();
      k.strut([3.4, 0.6, 0], [3.4, 1.8, 0], 0.03, gold, 3); k.box(3.4, 1.8, 0, 0.26, 0.36, 0.26, lit(k, 0xffb55a, 0.6)); k.glow(3.4, 2, 0, 0xffa64a, 1.7, 'candle'); k.glow(0, 1.3, 0.6, 0xffb868, 1.7, 'candle', 0.4); k.light(1.6, 1.8, 1, 0xffb35c, 1.3, 6.5, 'candle');
    });
  });
}

function submarine(k, o) {
  const { r } = o, deep = o.layout === 'undersea';
  world(k, o, () => {
    const z = deep ? spot(o, 34, 0)[1] : lane(o, -31), n = 3, dir = r.sign(), old = r.chance(0.55), c = tint(k, old ? r.pick([0xd29a2c, 0xb5532f, 0x3f8f86]) : 0x3f4a5c, 0.12);
    for (let g = 0; g < n; g++) glide(k, { y: deep ? eyeOf(o) + r.range(0, 5) : o.level + 0.1, z: z - (g % 2) * 6, v: dir * 2.4, len: 30, offset: 0.48 + g / n + r.range(-0.05, 0.05), extra: [{ bob: [0, deep ? 0.6 : 0.15, 0], speed: 0.4, phase: g }, { swing: [0, 0, 1], amp: 0.02, speed: 0.33, phase: g }] }, () => {
      const L = old ? 13 : 22, R = old ? 2.1 : 1.8, m = k.mat('metal', c), d = k.mat('metal', shade(c, 0.5)), brass = k.mat('gold', 0xc89b50), win = mixColor(k.pal.window, 0xfff0a8, 0.4);
      loft(k, [[-L / 2, 0, 0, 0.25], [-L * 0.36, 0, 0, R * 0.62], [-L * 0.2, 0, 0, R * 0.95], [L * 0.2, 0, 0, R], [L * 0.38, 0, 0, R * 0.82], [L * 0.47, 0, 0, R * 0.45], [L / 2, 0, 0, 0.01]], m, 14);
      for (const x of [-L * 0.2, 0, L * 0.2]) loft(k, [[x - 0.09, 0, 0, R * 1.03], [x + 0.09, 0, 0, R * 1.03]], old ? brass : d, 14);
      k.push(); k.scale(1, 1, 0.55); k.cyl(L * 0.06, R * 0.8, 0, L * 0.12, L * 0.1, R * 1.1, 10, m, d); k.pop(); k.box(L * 0.06, R * 1.25, 0, L * 0.19, 0.12, 1.9, d); k.strut([L * 0.08, R * 1.8, 0], [L * 0.08, R * 2.9, 0], 0.09, d); k.strut([L * 0.08, R * 2.9, 0], [L * 0.08 + 0.6, R * 2.9, 0], 0.11, d); k.glow(L * 0.03, R * 2.1, 0, 0xff4334, 1.1, 'blink');
      const P = old ? 5 : 8; for (let i = 0; i < P; i++) { const x = -L * 0.24 + (i * L * 0.5) / (P - 1); k.push(); k.translate(x, 0.35, R * 0.985); k.rotateX(HALF); k.cyl(0, -0.1, 0, 0.44, 0.44, 0.16, 10, brass); k.cyl(0, 0, 0, 0.32, 0.32, 0.12, 10, lit(k, win, 0.5)); k.pop(); k.glow(x, 0.35, R + 0.2, win, 0.9, 'steady', 0.4); }
      if (old) { k.sphere(L * 0.42, 0.1, 0, R * 0.72, k.mat('glass', 0x18303c, win, 0.7), { n: 10, rows: 7 }); k.glow(L * 0.45, 0.2, 0.6, win, 1.6, 'steady', 0.6); }
      for (const s of [1, -1]) { k.poly([[-L * 0.34, 0.1, s * 0.9], [-L * 0.45, 0.1, s * 0.5], [-L * 0.47, 0.1, s * 2.3], [-L * 0.4, 0.1, s * 2.4]], d); k.poly([[-L * 0.35, s * 0.8, 0], [-L * 0.46, s * 0.3, 0], [-L * 0.48, s * 2.3, 0], [-L * 0.41, s * 2.3, 0]], d); k.poly([[L * 0.32, 0.2, s * 1.4], [L * 0.26, 0.2, s * 1.4], [L * 0.24, 0.2, s * 2.7], [L * 0.28, 0.2, s * 2.7]], d); }
      k.push(); k.translate(-L / 2 - 0.15, 0, 0); k.actor([{ spin: [1, 0, 0], speed: 5 }], () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, q = [Math.cos(a), Math.sin(a)], t = [-q[1] * 0.35, q[0] * 0.35]; k.poly([[0.1, 0, 0], [-0.1, q[0] * 1.3 + t[0], q[1] * 1.3 + t[1]], [0.12, q[0] * 1.3 - t[0], q[1] * 1.3 - t[1]]], brass); } }); k.pop();
      if (deep) { for (const s of [0.4, -0.1]) k.ray(L * 0.46, s, 0.6, [1, -0.16 - s * 0.3, 0.05], 34, 0.3, 4.4, 0xdff4ff, { strength: 0.42, amp: 0.1, speed: 0.35 }); k.lamp(L * 0.47, -0.2, 0.8, 0xe8f8ff, 1.8, 14); for (let i = 0; i < 9; i++) k.push().translate(-L / 2 - 0.6, 0, 0) && k.actor([{ drift: [-1.6, 1.1, 0], span: 9, offset: i / 9 }], () => k.sphere(-3.6, 2.5, r.range(-0.4, 0.4), r.range(0.08, 0.2), k.mat('crystal', 0x8fd8f0, 0xd8f8ff, 0.4), { n: 5, rows: 4 })) && k.pop(); }
      else { wake(k, L * 0.46, 0.5, 18); k.lamp(L * 0.1, R * 1.7, 1, 0xffd9a0, 1.3, 11); beam(k, L * 0.12, R * 2, 0, 30, 0xeaf6ff, 0.4); k.at(L * 0.05, R * 1.9, 0, 0, 1, () => person(k, k.mat('matte', 0x1f2638), { hat: k.mat('matte', 0xd4d8e2), arms: [0.4, 0.2] })); }
      k.light(0, 1, R + 3, win, 1.2, 10);
    });
  });
}

function ferry(k, o) {
  const { r } = o;
  world(k, o, () => {
    const L = r.range(36, 44), z = lane(o, -31), n = 2, dir = r.sign(), w = k.mat('matte', tint(k, 0xd6d8da, 0.14)), hc = tint(k, r.pick([0x2f6b52, 0x23406f, 0x8e342c, 0x2a2d3a]), 0.12), win = mixColor(k.pal.window, 0xffe0a0, 0.3);
    for (let g = 0; g < n; g++) glide(k, { y: o.level, z, v: dir * 2.9, len: L, offset: 0.42 + g / n + r.range(0, 0.12), extra: swell(r, 0.3) }, () => {
      const m = k.mat('metal', hc), deck = k.mat('metal', 0x2b303d), dark = k.mat('metal', 0x1b1f2b);
      hull(k, [[4.4, 1.7], [-4.4, 1.7], [-3.6, -0.6], [3.6, -0.6]], [[-L / 2, 0.86, 1], [-L * 0.4, 1, 1], [L * 0.4, 1, 1], [L / 2, 0.86, 1]], m, m); pane(k, 0, 1.3, 4.42, L * 0.8, 0.14, w); k.box(0, 1.7, 0, L * 0.98, 0.08, 8.4, deck);
      for (const s of [-1, 1]) { k.push(); k.translate(s * L * 0.49, 1.7, 0); k.rotateZ(-s * 0.7); k.box(0, 0, 0, 0.25, 3.6, 6, m); k.pop(); } // ramps
      k.box(0, 4.5, 0, L * 0.72, 0.3, 9, w); for (let x = -L * 0.35; x <= L * 0.351; x += L * 0.0875) k.box(x, 1.7, 4.2, 0.4, 2.8, 0.4, w); k.box(0, 1.7, -3.9, L * 0.7, 2.8, 0.2, lit(k, 0xffb867, 0)); // open car deck
      for (let x = -L * 0.3, i = 0; x < L * 0.31; x += 5.2, i++) { const c = tint(k, r.pick([0x8d1f2b, 0x20345c, 0xc9ccd6, 0x3c5a4c, 0xb8772c]), 0.1); k.box(x, 2, 2, 4.2, 0.75, 1.8, k.mat('metal', c)); k.box(x - 0.2, 2.75, 2, 2.2, 0.6, 1.6, k.mat('glass', 0x141824, win, 0.3)); k.glow(x, 4.2, 3, 0xffc27a, 1.5, 'steady', 0.5); }
      k.box(0, 4.8, 0, L * 0.62, 2.5, 7.4, w); windows(k, r, -L * 0.29, L * 0.29, 5.5, 3.72, 1.5, 1.15, 0.35, win, { people: 0.55, e: 0.28 }); k.box(0, 7.3, 0, L * 0.7, 0.22, 8.6, w); pane(k, 0, 7.55, 4.3, L * 0.7, 0.06, w); pane(k, 0, 8.1, 4.3, L * 0.7, 0.06, w); for (let x = -L * 0.35; x <= L * 0.36; x += 1.8) pane(k, x, 7.5, 4.3, 0.06, 0.65, w);
      for (const s of [-1, 1]) { k.box(s * L * 0.24, 7.5, 0, 4.2, 2.3, 5, w); windows(k, r, s * L * 0.24 - 1.9, s * L * 0.24 + 1.9, 8.4, 2.52, 1, 0.85, 0.2, 0xc8ecff, { e: 0.1, people: 0.4 }); k.box(s * L * 0.24, 9.8, 0, 4.8, 0.2, 5.6, m); k.strut([s * L * 0.24, 10, 0], [s * L * 0.24, 13, 0], 0.09, dark); k.glow(s * L * 0.24, 13.1, 0, s > 0 ? 0xffffff : 0xff4a3a, 1.2); }
      for (const s of [-2, 2]) { k.cyl(s, 7.5, 0, 0.9, 0.8, 4, 10, m); k.cyl(s, 10.6, 0, 0.86, 0.84, 0.5, 10, w); } garland(k, r, [L * 0.24, 12.6, 0.2], [2, 11.4, 0.2], 0.7, [win, k.pal.accent], 0.55, 8); garland(k, r, [-L * 0.24, 12.6, 0.2], [-2, 11.4, 0.2], 0.7, [win, k.pal.accent2], 0.55, 8);
      for (let i = 0; i < 7; i++) k.at(r.range(-L * 0.12, L * 0.12), 8.35, 3.6 + r() * 0.4, 0, 1, () => person(k, k.mat('matte', tint(k, r.pick([0x3a2f4c, 0x6d3340, 0x2d4a5c]), 0.1)), { legs: [[0, -0.4], [0, -0.85]] }));
      k.light(-L * 0.2, 5, 8, win, 1.7, 16); k.light(L * 0.2, 5, 8, win, 1.7, 16); k.glow(L / 2, 3.4, 3.4, 0x4cff90, 0.9); beam(k, L * 0.27, 9.6, 1, 34, 0xf4f8ff, 0.28); wake(k, L / 2, 3, 22);
    });
  });
}

// Whale swimming towards +x. s = length in metres.
export function whale(k, r, s, { back, belly, spots = 0x9fe8ff, glow = 0.3, speed = 0.75, hump = r.chance(0.5), amp = 1 } = {}) {
  const top = k.mat('skin', back, spots, glow, 0, 2 / Math.sqrt(s / 12)), mid = k.mat('skin', mixColor(back, belly, 0.3), spots, glow * 0.8, 0, 2 / Math.sqrt(s / 12)), low = k.mat('skin', belly, spots, 0), m = (a) => { const c = Math.cos(a * TAU); return c < -0.35 ? low : c < 0.1 ? mid : top; };
  const J = s / 100, N = 14, flip = k.mat('skin', shade(back, 0.92), belly, 0);
  k.actor([{ swing: [0, 0, 1], amp: 0.035 * amp, speed, phase: 0.9 }], () => {
    loft(k, [[50 * J, -1 * J, 0, 0.01, 0.01], [48.5 * J, -0.6 * J, 0, 3 * J, 4 * J], [42 * J, 0.4 * J, 0, 6 * J, 7 * J], [30 * J, 0.8 * J, 0, 9 * J, 9.4 * J], [14 * J, 0, 0, 10.6 * J, 10.6 * J], [0, 0, 0, 10 * J, 9.8 * J], [-9 * J, 0.3 * J, 0, 8.6 * J, 8 * J]], m, N);
    const groove = k.mat('matte', shade(belly, 0.55)); for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.22; k.tube([[45 * J, -Math.sin(a) * 5.2 * J, Math.cos(a) * 6 * J], [30 * J, 0.8 * J - Math.sin(a) * 9.1 * J, Math.cos(a) * 9.5 * J], [12 * J, -Math.sin(a) * 10.6 * J, Math.cos(a) * 10.6 * J], [0, -Math.sin(a) * 9.9 * J, Math.cos(a) * 9.7 * J]], 0.16 * J, groove, 3); }
    k.tube([[49 * J, -1.4 * J, 2.5 * J], [40 * J, -1.8 * J, 7.2 * J], [31 * J, -2.4 * J, 9.1 * J], [28 * J, -3.8 * J, 8.9 * J]], 0.24 * J, groove, 3);
    k.sphere(28.5 * J, -1.2 * J, 9.05 * J, 0.75 * J, k.mat('matte', 0x05070c), { n: 6, rows: 5 }); k.glow(28.8 * J, -0.9 * J, 9.8 * J, 0xe9f8ff, 0.9 * J, 'steady', 0.8);
    for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.translate(20 * J, -4.5 * J, 8.4 * J); k.rotateX(0.55); k.rotateY(0.5); k.actor([{ swing: [1, 0, 0], amp: 0.28, speed: speed * 0.8, phase: 0.6 }, { swing: [0, 0, 1], amp: 0.12, speed: speed * 0.8 }], () => { const F = hump ? 27 : 17; k.push(); k.scale(1, 0.18, 1); loft(k, [[0, 0, 0, 3 * J], [-1.5 * J, 0, F * 0.35 * J, 3.6 * J], [-4 * J, 0, F * 0.7 * J, 2.6 * J], [-7 * J, 0, F * J, 0.01]], flip, 6); k.pop(); }); k.pop(); }
    if (glow > 0.05) for (let i = 0; i < 9; i++) k.glow((36 - i * 5) * J, (3 + 2.2 * Math.sin(i * 1.7)) * J, 9.6 * J, spots, (0.8 + r() * 0.8) * J * 1.4, 'breathe', 0.55);
    const seg = (j, x0) => { // tail, jointed so the wave runs through it
      const R = [8.6, 6, 3.6, 1.7], Z = [8, 5.4, 3, 1.4], len = 13.5; k.push(); k.translate(x0 * J, 0.3 * J, 0);
      k.actor([{ swing: [0, 0, 1], amp: (0.07 + j * 0.045) * amp, speed, phase: -0.75 * j }], () => {
        if (j < 3) { const l = len; loft(k, [[2.5 * J, 0, 0, R[j] * 1.0 * J, Z[j] * 1.0 * J], [-l * 0.5 * J, 0.2 * J, 0, (R[j] + R[j + 1]) * 0.51 * J, (Z[j] + Z[j + 1]) * 0.51 * J], [-l * J, 0.3 * J, 0, R[j + 1] * J, Z[j + 1] * J]], m, N); if (j === 1) k.poly([[-1 * J, 5.4 * J, 0], [-9 * J, 3.8 * J, 0], [-10 * J, 9 * J, 0], [-7 * J, 8.4 * J, 0]], flip); seg(j + 1, -len); }
        else for (const q of [1, -1]) { const P = [[2 * J, 0, 0], [-3 * J, 0, 6 * J * q], [-10.5 * J, 0.6 * J, 15.5 * J * q], [-8.6 * J, 0.3 * J, 6 * J * q], [-6 * J, 0, 0]]; k.poly(P.map((p) => [p[0], p[1] + 0.55 * J, p[2]]), flip); k.poly(P.map((p) => [p[0], p[1] - 0.45 * J, p[2]]), low); k.tube([P[0], P[1], P[2]], 0.8 * J, flip, 5, 0.1 * J); }
      }); k.pop();
    };
    seg(0, -9);
  });
}
const WHALES = [[0x33496b, 0xb9c8d8], [0x222c40, 0xd5dbe2], [0x4a5f78, 0xa8b8c0], [0x2c3a5e, 0x93a9c8]];

function whales(k, o) {
  const { r } = o, deep = o.layout === 'undersea';
  world(k, o, () => {
    const dir = r.sign(), [bc, wc] = r.pick(WHALES).map((c) => tint(k, c, 0.12)), n = 4;
    for (let g = 0; g < n; g++) {
      const S = r.range(17, 24), calf = r.chance(0.6), spots = k.pal.accent2;
      if (deep) { const [y, z] = spot(o, r.range(30, 52), r.range(2.5, 10)); glide(k, { y, z, v: dir * r.range(1.7, 2.1), len: S * 1.6, offset: 0.5 + g / n + r.range(-0.05, 0.05), extra: [{ bob: [0, 1, 0], speed: 0.25, phase: r() * 6 }, { swing: [1, 0, 0], amp: 0.14, speed: 0.2, phase: r() * 6 }] }, () => { k.rotateX(0.16); whale(k, r, S, { back: bc, belly: wc, spots, glow: r.range(0.12, 0.35), speed: 0.8 }); if (calf) k.at(-S * 0.24, -S * 0.26, 4, 0, 1, () => k.actor([{ bob: [0.8, 0.5, 0], speed: 0.4 }], () => whale(k, r, S * 0.36, { back: shade(bc, 1.2), belly: wc, spots, glow: 0.2, speed: 1.4 }))); k.light(S * 0.2, 5, S * 0.35, 0x9fdcff, 1.1, S * 0.9); }); continue; }
      // Rolling along the surface: rise, blow, fluke, sink.
      const w = 0.62, ph = r() * 6, z = lane(o, -26 - (g % 2) * 9), T = TAU / w;
      glide(k, { y: o.level - S * 0.02, z, v: dir * 1.9, len: S, offset: 0.5 + g / n + r.range(-0.05, 0.05) }, () => {
        k.actor([{ bob: [0, S * 0.075, 0], speed: w, phase: ph }, { swing: [0, 0, 1], amp: 0.2, speed: w, phase: ph + HALF }], () => whale(k, r, S, { back: bc, belly: wc, spots, glow: 0.1, speed: w, amp: 1.9 }));
        const x = S * 0.3, y = S * 0.17, mist = k.mat('snow', 0xb8cbe0); for (let i = 0; i < 7; i++) { k.push(); k.translate(x, y, 0); k.scale(1, 1, 1); k.actor([{ bob: [0.35 * (i - 3), 0.7 + i * 0.3, 0], speed: w, phase: ph + 0.1 }, { pulse: 1, speed: w, phase: ph + i * 0.06 }], () => k.blob((i - 3) * 0.12, i * 0.35, 0, 0.3 + (i % 3) * 0.1, mist, { n: 6, rows: 4 })); k.pop(); }
        const foam = k.mat('snow', tint(k, 0xb9c9dc, 0.35)); for (const s of [1, -1]) k.poly([[S * 0.4, S * 0.022, s * 0.8], [-S * 0.7, S * 0.022, s * S * 0.2], [-S * 0.6, S * 0.022, s * S * 0.15]], foam); k.light(S * 0.1, 7, 9, k.pal.moon, 1.3, 20);
      });
    }
  });
}

function dolphins(k, o) {
  const { r } = o, deep = o.layout === 'undersea';
  world(k, o, () => {
    const dir = r.sign(), pods = 4, back = tint(k, r.pick([0x4a6484, 0x3c4c66, 0x5b7a92]), 0.1), belly = tint(k, 0xc9d6e2, 0.1), W = 1.6;
    for (let g = 0; g < pods; g++) { const n = r.int(4, 6); for (let i = 0; i < n; i++) {
      const s = r.range(2.7, 3.5), z = deep ? spot(o, r.range(18, 34), 0)[1] : lane(o, -17 - r() * 12), ph = -i * 0.75 + g * 2 + r.range(-0.2, 0.2), v = dir * 4.6;
      glide(k, { y: deep ? eyeOf(o) + r.range(-1, 6) : o.level - 0.35, z, v, len: 70, offset: 0.5 + g / pods + (i - n / 2) * 0.0115, extra: [] }, () => {
        k.actor(deep ? [{ bob: [0, 0.8, 0], speed: 0.9, phase: ph }, { swing: [0, 0, 1], amp: 0.16, speed: 0.9, phase: ph + HALF }, { swing: [1, 0, 0], amp: 0.3, speed: 0.4, phase: ph }] : [{ bob: [0, 2.5, 0], speed: W, phase: ph }, { swing: [0, 0, 1], amp: 0.72, speed: W, phase: ph + HALF }], () => {
          const m = twoTone(k, back, belly, 'skin', k.pal.accent2, 0), fin = k.mat('skin', shade(back, 0.9), back, 0), J = s / 10, sp = deep ? 5 : 4.8;
          loft(k, [[5.6 * J, -0.25 * J, 0, 0.12 * J], [4.6 * J, -0.2 * J, 0, 0.28 * J], [4.1 * J, 0, 0, 0.62 * J], [3 * J, 0.1 * J, 0, 0.92 * J], [1 * J, 0, 0, 1.12 * J], [-0.8 * J, 0, 0, 0.98 * J]], m, 9);
          k.poly([[1 * J, 1 * J, 0], [-0.6 * J, 0.9 * J, 0], [-1 * J, 2.2 * J, 0]], fin); for (const q of [1, -1]) k.poly([[2 * J, -0.5 * J, 0.7 * J * q], [1 * J, -0.6 * J, 0.7 * J * q], [0.4 * J, -1.4 * J, 1.9 * J * q]], fin); k.glow(3.6 * J, 0.15 * J, 0.8 * J, 0xffffff, 0.16, 'steady', 0.7);
          k.push(); k.translate(-0.7 * J, 0, 0); k.actor([{ swing: [0, 0, 1], amp: 0.16, speed: sp }], () => { loft(k, [[0.3 * J, 0, 0, 0.99 * J], [-1.5 * J, 0, 0, 0.66 * J], [-2.8 * J, 0, 0, 0.36 * J]], m, 9); k.push(); k.translate(-2.7 * J, 0, 0); k.actor([{ swing: [0, 0, 1], amp: 0.34, speed: sp, phase: -0.9 }], () => { loft(k, [[0.2 * J, 0, 0, 0.37 * J], [-1.4 * J, 0, 0, 0.16 * J]], m, 7); for (const q of [1, -1]) k.poly([[-1.1 * J, 0, 0], [-2.4 * J, 0, 1.4 * J * q], [-1.9 * J, 0, 0]], fin); }); k.pop(); }); k.pop();
        });
        if (!deep) { const foam = k.mat('snow', 0xc3d3e6); for (const [q, x] of [[Math.PI, 0.4], [0, -0.8]]) for (let j = 0; j < 3; j++) { k.push(); k.translate(x + j * 0.3, 0.32, (j - 1) * 0.35); k.actor([{ pulse: 1, speed: W * 2, phase: 2 * ph - q + HALF + 3.14 - 0.3 }], () => { for (let q = 0; q < 4; q++) k.sphere(r.range(-0.4, 0.4), r.range(0, 0.4), r.range(-0.3, 0.3), r.range(0.05, 0.11), foam, { n: 4, rows: 3 }); k.sphere(0, -0.02, 0, 0.5, foam, { ry: 0.05, n: 8, rows: 3 }); }); k.pop(); } }
        if (i === 1) k.light(0, 3, 4, k.pal.moon, 0.9, 11);
      });
    } }
  });
}

function jellyfish(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = o.role === 'sky' ? 7 : 16, dir = r.sign();
    for (let i = 0; i < n; i++) {
      const big = i % 5 === 0, d = o.role === 'sky' ? 0 : big ? r.range(34, 46) : r.range(15, 34), [y, z] = o.role === 'sky' ? [Math.min(o.y, eyeOf(o) + 30) + r.range(-10, 6), o.z + r.range(-14, 14)] : spot(o, d, r.range(-1, d * 0.3)), R = (o.role === 'sky' ? 2.4 : 1) * (big ? r.range(2, 3) : r.range(0.6, 1.3));
      const c = r.pick([k.pal.accent, k.pal.accent2, k.pal.accent2, 0x9fd8ff, 0xff9ad8]), c2 = mixColor(c, 0xffffff, 0.45), sp = r.range(0.9, 1.5), ph = r() * 6;
      glide(k, { y, z, v: dir * r.range(0.35, 0.8), len: 10, offset: 0.5 + i / n + r.range(-0.03, 0.03), extra: [{ bob: [0, 1.4, 0], speed: r.range(0.2, 0.35), phase: ph }, { swing: [0, 0, 1], amp: 0.16, speed: 0.3, phase: ph }] }, () => {
        k.actor([{ pulse: 0.09, speed: sp * 1.6, phase: ph }, { bob: [0, R * 0.12, 0], speed: sp * 1.6, phase: ph - 1 }], () => {
          const bell = k.mat('holo', shade(c, 0.6), shade(c2, 0.6), 0), inner = k.mat('crystal', shade(c, 0.6), c2, 0.35);
          k.sphere(0, 0, 0, R, bell, { from: 0.42, to: 1, n: 14, rows: 6, ry: R * 0.85 }); k.sphere(0, R * 0.05, 0, R * 0.6, inner, { from: 0.45, to: 1, n: 10, rows: 4, ry: R * 0.55 }); for (let j = 0; j < 4; j++) k.sphere(Math.cos(j * 1.57 + 0.5) * R * 0.28, R * 0.28, Math.sin(j * 1.57 + 0.5) * R * 0.28, R * 0.16, lit(k, c2, 0.3), { n: 6, rows: 4 });
          for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU; k.sphere(Math.cos(a) * R * 0.98, -R * 0.2, Math.sin(a) * R * 0.98, R * 0.055, lit(k, c2, 0.4), { n: 4, rows: 3 }); }
          k.glow(0, R * 0.2, 0, c, R * 2.3, 'breathe', 0.5); if (big) k.light(0, 0, R, c, 1.6, R * 8, 'breathe');
        });
        const seg = (j) => { k.push(); k.translate(0, j ? -R * 0.95 : -R * 0.15, 0); k.actor([{ swing: [0, 0, 1], amp: 0.1 + j * 0.07, speed: sp, phase: ph - j * 0.9 }, { swing: [1, 0, 0], amp: 0.07, speed: sp * 0.8, phase: ph - j * 0.9 }], () => {
          const m = k.mat('glow', shade(c, 0.55 - j * 0.12), c, 0), arm = k.mat('glow', shade(c2, 0.6 - j * 0.12), c2, 0), f = 1 - j * 0.24;
          for (let q = 0; q < 8; q++) { const a = (q / 8) * TAU, x = Math.cos(a) * R * 0.8 * f, zz = Math.sin(a) * R * 0.8 * f, g = 1 - (j + 1) * 0.24; k.poly([[x - R * 0.02, 0, zz], [x + R * 0.02, 0, zz], [x * g / f, -R * 0.97, zz * g / f]], m); if (j < 2 && q % 2) k.poly([[x * 0.3 - R * 0.11, 0, zz * 0.3], [x * 0.3 + R * 0.11, 0, zz * 0.3], [x * 0.25 + R * 0.08, -R * 0.97, zz * 0.3], [x * 0.25 - R * 0.05, -R * 0.97, zz * 0.3]], arm); }
          if (j < 2) seg(j + 1);
        }); k.pop(); }; seg(0);
      });
    }
  });
}

function mantas(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = o.role === 'sky' ? 4 : 9, dir = r.sign(), sky = o.role === 'sky' ? 2.6 : 1;
    for (let i = 0; i < n; i++) {
      const [y0, z0] = spot(o, r.range(18, 40), r.range(1, 9)), y = sky > 1 ? y0 + r.range(-8, 5) : y0, z = sky > 1 ? z0 + r.range(-15, 15) : z0, s = sky * r.range(1, 1.8), sp = r.range(1.1, 1.5), ph = r() * 6, back = tint(k, r.pick([0x24304c, 0x2c2a4a, 0x1f3a48]), 0.1), belly = tint(k, 0xc6d4e4, 0.08), g = r.pick([k.pal.accent, k.pal.accent2, 0x8fe4ff]);
      glide(k, { y, z, v: dir * r.range(2, 2.7) * Math.sqrt(sky), len: 14, offset: 0.5 + Math.floor(i / 2) / Math.ceil(n / 2) + (i % 2) * 0.045 + r.range(-0.012, 0.012), extra: [{ bob: [0, 0.35 * s, 0], speed: sp, phase: ph - 1.6 }, { swing: [0, 0, 1], amp: 0.1, speed: 0.4, phase: ph }] }, () => { k.rotateX(y > eyeOf(o) + 4 ? -0.35 : 0.5); k.at(0, 0, 0, 0, s, () => k.actor([{ swing: [1, 0, 0], amp: 0.2, speed: 0.33, phase: ph }], () => {
        const top = k.mat('skin', back, g, 0.5, 0, 1.2), low = k.mat('skin', belly, back, 0);
        loft(k, [[1.6, 0, 0, 0.05, 0.4], [1.3, 0, 0, 0.2, 0.55], [0.3, 0, 0, 0.32, 0.62], [-0.9, 0, 0, 0.18, 0.4], [-1.6, 0, 0, 0.05, 0.1]], (a) => (Math.cos(a * TAU) < -0.2 ? low : top), 10);
        const panel = (P, up) => { k.poly(P.map((p) => [p[0], p[1] + 0.05, p[2]]), top); k.poly(P.map((p) => [p[0], p[1] - 0.05, p[2]]), low); };
        for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.poly([[1.4, 0.02, 0.32], [1.4, 0.02, 0.5], [2.1, -0.1, 0.42]], top); k.translate(0, 0, 0.35); k.actor([{ swing: [1, 0, 0], amp: 0.42, speed: sp, phase: ph }], () => { panel([[1.35, 0, 0], [-1.05, 0, 0], [-0.75, 0, 1.2], [0.75, 0, 1.2]]); k.glow(0.2, 0.15, 0.7, g, 0.3, 'breathe', 0.8); k.push(); k.translate(0, 0, 1.2); k.actor([{ swing: [1, 0, 0], amp: 0.5, speed: sp, phase: ph - 0.9 }], () => { panel([[0.75, 0, 0], [-0.75, 0, 0], [-0.75, 0, 0.8], [0.1, 0, 0.9]]); panel([[0.1, 0, 0.9], [-0.75, 0, 0.8], [-1, 0.05, 1.7]]); k.glow(-0.2, 0.1, 0.6, g, 0.24, 'breathe', 0.8); }); k.pop(); }); k.pop(); }
        k.push(); k.translate(-1.5, 0, 0); k.actor([{ swing: [0, 1, 0], amp: 0.12, speed: sp, phase: ph }, { swing: [0, 0, 1], amp: 0.08, speed: sp, phase: ph - 1 }], () => k.tube([[0, 0, 0], [-1.4, 0.02, 0], [-3, 0, 0]], 0.05, top, 4, 0.01)); k.pop(); if (i % 3 === 0) k.light(0, 1.5, 1.6, g, 0.8, 6);
      })); });
    }
  });
}

function fishschool(k, o) {
  const { r } = o;
  world(k, o, () => {
    const schools = 4, dir = r.sign();
    for (let g = 0; g < schools; g++) {
      const [y, z] = spot(o, r.range(18, 34), r.range(1, 7)), c = r.pick([0xb9cde0, 0xe0b04c, 0x6fc7d8, 0xe07a5a, k.pal.accent2]), form = r.pick(['ball', 'ribbon', 'arrow']), s = r.range(0.85, 1.35);
      glide(k, { y, z, v: dir * r.range(1.9, 2.8), len: 26, offset: 0.5 + g / schools + r.range(-0.05, 0.05), extra: [{ bob: [0, 1, 0], speed: 0.35, phase: g }] }, () => {
        for (let q = 0; q < 14; q++) { const ph = q * 0.45; k.actor([{ bob: [0.7, 0.75, 0.5], speed: 0.8, phase: ph }, { swing: [0, 0, 1], amp: 0.12, speed: 0.8, phase: ph + HALF }, { swing: [0, 1, 0], amp: 0.05, speed: 9, phase: q }], () => {
          for (let i = 0; i < 9; i++) {
            const t = r(), u = r.range(-1, 1), a = r() * TAU, w = Math.sqrt(1 - u * u) * Math.cbrt(r()); let p = form === 'ball' ? [u * 6 + q * 0.1, w * Math.cos(a) * 3.8, w * Math.sin(a) * 3.2] : form === 'ribbon' ? [(q / 14 - 0.5) * 24 + t * 2, 2.2 * Math.sin(q * 0.55) + u * 0.9, w * 1.2] : [5 - q * 0.9 - t, u * (0.4 + q * 0.27), w * Math.sin(a) * (0.4 + q * 0.2)];
            const L = s * r.range(0.4, 0.62), h = L * 0.26, m = k.mat('metal', shade(tint(k, c, 0.1), r.range(0.75, 1.15))), f = k.mat('metal', shade(tint(k, c, 0.2), 0.6)), [x, yy, zz] = p;
            const N = [x + L, yy, zz], T = [x - L * 0.75, yy, zz], U = [x + L * 0.15, yy + h, zz], D = [x + L * 0.15, yy - h, zz], F = [x + L * 0.15, yy, zz + h * 0.6], B = [x + L * 0.15, yy, zz - h * 0.6];
            k.poly([N, U, F], m); k.poly([N, F, D], m); k.poly([T, F, U], m); k.poly([T, D, F], m); k.poly([N, B, U], f); k.poly([T, U, B], f); k.poly([[x - L * 0.65, yy, zz], [x - L * 1.15, yy + h, zz], [x - L * 1.15, yy - h, zz]], f); if (i === 0) k.glow(x, yy, zz + 0.2, c, 0.35, 'breathe', 0.7);
          }
        }); }
        k.light(0, 4, 5, mixColor(c, 0xffffff, 0.5), 1.3, 14);
      });
    }
  });
}

function turtle(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 6, dir = r.sign();
    for (let i = 0; i < n; i++) {
      const [y, z] = spot(o, r.range(15, 28), r.range(0, 6)), s = r.range(0.9, 1.7), sp = r.range(0.9, 1.2), ph = r() * 6, sc = tint(k, r.pick([0x8a9a4c, 0xa87a42, 0x5a9a86]), 0.1), skin = tint(k, 0xb4c48a, 0.1), g = r.pick([k.pal.accent2, 0x9fffd8]);
      glide(k, { y, z, v: dir * r.range(0.9, 1.3), len: 8, offset: 0.5 + i / n + r.range(-0.05, 0.05), extra: [{ bob: [0, 0.3, 0], speed: sp, phase: ph }, { swing: [0, 0, 1], amp: 0.09, speed: 0.45, phase: ph }] }, () => { k.rotateX(0.32); k.at(0, 0, 0, 0, s, () => {
        const sh = k.mat('skin', sc, g, 0.35, 0, 1.8), rim = k.mat('matte', shade(sc, 0.6)), m = k.mat('skin', skin, shade(skin, 0.4), 0, 0, 2), low = k.mat('matte', tint(k, 0xd8c890, 0.15));
        k.sphere(-0.1, 0, 0, 1.35, sh, { ry: 0.68, rz: 1.02, from: 0.48, n: 12, rows: 5 }); k.sphere(-0.1, 0.02, 0, 1.38, low, { ry: 0.26, rz: 1.05, to: 0.52, n: 12, rows: 3 }); loft(k, Array.from({ length: 2 }, (_, j) => [-0.1, 0.02 + j * 0.08, 0, 1.42, 1.08]), rim, 12);
        for (let j = 0; j < 5; j++) k.tube([[1 - j * 0.5, 0.33 + 0.3 * Math.sin((j + 0.7) * 0.6), 0.75 * Math.sin((j + 0.8) * 0.58)], [1 - j * 0.5, 0.5 + 0.2 * Math.sin((j + 0.7) * 0.6), 0]], 0.03, rim, 3);
        k.push(); k.translate(1.2, 0.05, 0); k.actor([{ swing: [0, 0, 1], amp: 0.12, speed: sp * 0.6, phase: ph }], () => { loft(k, [[-0.2, 0, 0, 0.24], [0.35, 0.06, 0, 0.2], [0.6, 0.12, 0, 0.27, 0.24], [0.92, 0.08, 0, 0.16], [1.05, 0.03, 0, 0.03]], m, 7); k.sphere(0.72, 0.2, 0.21, 0.05, k.mat('matte', 0x05060a), { n: 5, rows: 4 }); }); k.pop();
        for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.translate(0.75, 0, 0.75); k.actor([{ swing: [1, 0, 0], amp: 0.62, speed: sp, phase: ph }, { swing: [0, 1, 0], amp: 0.3, speed: sp, phase: ph + 1.3 }], () => { k.push(); k.scale(1, 0.2, 1); loft(k, [[0.1, 0, 0, 0.3], [0.05, 0, 0.7, 0.36], [-0.35, 0, 1.4, 0.24], [-0.8, 0, 1.95, 0.02]], m, 6); k.pop(); }); k.pop(); k.push(); k.scale(1, 1, q); k.translate(-1.1, 0, 0.55); k.actor([{ swing: [0, 1, 0], amp: 0.35, speed: sp, phase: ph + 2 }], () => { k.push(); k.scale(1, 0.25, 1); loft(k, [[0, 0, 0, 0.2], [-0.45, 0, 0.3, 0.22], [-0.85, 0, 0.45, 0.03]], m, 5); k.pop(); }); k.pop(); }
        k.glow(-0.1, 0.9, 0.4, g, 1, 'breathe', 0.35); k.light(0.3, 1.8, 1.8, 0xbfeaff, 1.8, 7);
      }); });
    }
  });
}

// Small paper boxes with a candle, set adrift on still water.
function paperlanterns(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 76, dir = r.sign(), tones = [0xffb457, 0xffc87a, 0xff9a4a, mixColor(k.pal.accent, 0xffb060, 0.45), mixColor(k.pal.accent2, 0xffd0a0, 0.4)];
    for (let i = 0; i < n; i++) {
      const kindOf = () => r.int(0, 2), deepZ = { coast: -44, lake: -40, mirror: -60, swamp: -15, terraces: -23, floes: -14, canyon: -23 }[o.layout] ?? -30, t = Math.pow(r(), 1.2), z = -10.5 + (deepZ + 10.5) * t, s = r.range(0.75, 1.25), c = r.pick(tones);
      glide(k, { y: o.level, z, v: dir * r.range(0.28, 0.42), len: 4, offset: (i + r()) / n, extra: [{ bob: [0, 0.035, 0], speed: r.range(0.8, 1.3), phase: r() * 6 }, { swing: [0, 1, 0], amp: 0.5, speed: r.range(0.08, 0.2), phase: r() * 6 }, { swing: [0, 0, 1], amp: 0.05, speed: r.range(0.7, 1.1), phase: r() * 6 }] }, () => { for (let g = 0, m = r.int(1, 3); g < m; g++) k.at(g ? r.range(1.4, 3) * r.sign() : 0, 0, g ? r.range(-1.1, 1.1) : 0, r() * 1.5, s, () => {
        const kind = kindOf(), paper = k.mat('glow', shade(c, 0.95), c, 0.25), hot = k.mat('glow', mixColor(c, 0xfff2c8, 0.55), c, 0.45), wood = k.mat('wood', 0x3c2a22);
        k.box(0, -0.06, 0, 0.72, 0.1, 0.72, wood);
        if (kind === 0) { k.frustum(0, 0.04, 0, 0.5, 0.5, 0.56, 0.56, 0.3, hot, paper); k.frustum(0, 0.34, 0, 0.56, 0.56, 0.58, 0.58, 0.32, paper, wood); for (const x of [-0.28, 0.28]) k.box(x, 0.02, 0.28, 0.04, 0.68, 0.04, wood); }
        else if (kind === 1) { for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, x = Math.cos(a), q = Math.sin(a), e = [-q * 0.22, x * 0.22]; k.poly([[x * 0.16, 0.04, q * 0.16], [x * 0.42 + e[0], 0.18, q * 0.42 + e[1]], [x * 0.55, 0.42, q * 0.55], [x * 0.42 - e[0], 0.18, q * 0.42 - e[1]]], paper); } k.cyl(0, 0.04, 0, 0.1, 0.09, 0.3, 6, hot); }
        else { k.cyl(0, 0.04, 0, 0.3, 0.38, 0.28, 8, hot, null); k.cyl(0, 0.32, 0, 0.38, 0.34, 0.3, 8, paper, wood); }
        k.glow(0, 0.4, 0, c, 1.15, 'candle', 0.75); if (i % 9 === 0 && !g) k.light(0, 0.9, 0, c, 0.8, 5, 'candle');
      }); });
    }
  });
}

// A tall ship that has been at sea for far too long.
function ghostship(k, o) {
  const { r } = o;
  world(k, o, () => {
    const L = 34, z = lane(o, -35), g0 = r.pick([0x8dffd0, 0x7fd8ff, k.pal.accent2]), wood = k.mat('wood', tint(k, 0x3b3338, 0.2)), dark = k.mat('wood', 0x1d1a21), n = 2, dir = r.sign();
    for (let g = 0; g < n; g++) glide(k, { y: o.level, z, v: dir * 1.8, len: L, offset: 0.44 + g / n + r.range(0, 0.1), extra: swell(r, 0.9) }, () => {
      const top = boat(k, { L, B: 8, D: 3.6, sheer: 2.6, bow: 0.42, draft: 1, rail: 0.9 }, wood, dark, k.mat('gold', 0x7a6640));
      k.box(-L * 0.4, 4.4, 0, 6, 3.2, 6.4, wood); k.box(-L * 0.4, 7.6, 0, 6.6, 0.25, 7, dark); windows(k, r, -L * 0.47, -L * 0.33, 5.2, 3.23, 0.8, 1.3, 0.45, g0, { e: 0.35, people: 0.5 }); windows(k, r, -L * 0.3, L * 0.24, 2.1, 3.98, 0.6, 0.6, 1.7, g0, { e: 0.2, on: 0.75, people: 0 });
      k.strut([L * 0.45, top(0.95), 0], [L * 0.68, 9.4, 0], 0.22, dark);
      for (const [x, H] of [[L * 0.24, 20], [-L * 0.02, 24], [-L * 0.29, 18]]) {
        k.strut([x, 3, 0], [x, H, 0], 0.26, dark, 5, 0.1); for (let j = 0; j < 3; j++) { const y0 = 6.4 + j * (H - 8) / 3, y1 = y0 + (H - 8) / 3 - 0.6, w0 = 5 - j * 1.1, w1 = 4.4 - j * 1.1; k.strut([x - w1, y1 + 0.2, 0], [x + w1, y1 + 0.2, 0], 0.1, dark);
          k.push(); k.translate(x, y1, 0); k.actor([{ swing: [1, 0, 0], amp: 0.05, speed: 0.7, phase: j + x }], () => { const h = y1 - y0, sc = tint(k, 0x9aa79f, 0.25), M = k.mat('cloth', sc, shade(sc, 0.82), 0.14, 0.25, 0.8), N = 6; for (let a = 0; a < N; a++) for (let b = 0; b < 3; b++) { if (b === 2 && r.chance(0.3)) continue; const P = (u, v) => [(u / N * 2 - 1) * (w1 + (w0 - w1) * v / 3), -h * v / 3, 1.1 * Math.sin((v / 3) * 2.6) * Math.cos((u / N - 0.5) * 2.4)]; k.poly(b === 2 ? [P(a, b), P(a + 1, b), P(a + 0.5 + r.range(-0.3, 0.3), b + r.range(0.5, 1))] : [P(a, b), P(a + 1, b), P(a + 1, b + 1), P(a, b + 1)], M); } }); k.pop(); }
        for (const s of [-1, 1]) k.strut([x, H - 3, 0], [x + s * 3.4, 4, 3.6], 0.04, dark, 3); k.glow(x, H + 0.4, 0, g0, 1.7, 'candle', 0.8);
      }
      k.actor([{ swing: [0, 1, 0], amp: 0.3, speed: 1.5 }], () => k.poly([[-0.7, 24, 0], [-0.7, 22.6, 0], [-3.8, 23, 0]], k.mat('cloth', 0x17151c, 0x17151c, 0, 0.5)));
      for (const x of [-L * 0.47, L * 0.4]) k.lamp(x, 8.6, 1.5, g0, 1.7, 14, 'candle'); k.light(0, 5, 7, g0, 1.6, 18); wake(k, L * 0.45, 0.6, 24);
      for (let i = 0; i < 4; i++) k.at(r.range(-L * 0.25, L * 0.25), 5, 2.8, 0, 1.1, () => person(k, k.mat('holo', shade(g0, 0.5), g0, 0), { hat: dark, skin: 0xbfeadc, legs: [[0, -0.4], [0, -0.85]] }));
    });
  });
}

const ship = only(...SEA);
export default [
  { id: 'cruise', name: 'Ocean Liner', size: [80, 26, 11], roles: ['mover'], tags: { ocean: 0.9, luxury: 1, travel: 0.8, harbor: 0.6, party: 0.4, romance: 0.4, water: 0.4 }, ...ship, build: cruise },
  { id: 'sailboats', name: 'Regatta', size: [8, 10, 3], roles: ['mover'], tags: { harbor: 0.8, ocean: 0.8, water: 0.7, travel: 0.4, dreamy: 0.5, romance: 0.4, hope: 0.4, sport: 0.3 }, ...ship, build: sailboats },
  { id: 'fishingboat', name: 'Fishing Fleet', size: [15, 9, 5], roles: ['mover'], tags: { harbor: 1.1, ocean: 0.7, water: 0.6, storm: 0.4, lonely: 0.4, cozy: 0.3, eastern: 0.2 }, ...ship, build: fishingboat },
  { id: 'gondolas', name: 'Gondolas', size: [10, 3, 2], roles: ['mover'], tags: { romance: 1.1, water: 0.7, travel: 0.5, city: 0.2, music: 0.2, dreamy: 0.4 }, ...only('coast', 'lake', 'mirror', 'swamp'), build: gondolas },
  { id: 'submarine', name: 'Submarine', size: [22, 7, 5], roles: ['mover'], tags: { underwater: 0.9, ocean: 0.5, tech: 0.4, travel: 0.3, childhood: 0.3, danger: 0.2, war: 0.3 }, ...only('undersea', 'coast', 'mirror', 'lake'), build: submarine },
  { id: 'ferry', name: 'Last Ferry', size: [44, 14, 9], roles: ['mover'], tags: { harbor: 1, travel: 0.8, water: 0.6, ocean: 0.6, melancholy: 0.4, lonely: 0.3, city: 0.2 }, ...ship, build: ferry },
  { id: 'ghostship', name: 'Ghost Ship', size: [36, 26, 9], roles: ['mover'], tags: { spooky: 1, ocean: 0.7, storm: 0.7, danger: 0.5, fantasy: 0.5, dark: 0.4, epic: 0.3 }, ...ship, build: ghostship },
  { id: 'whales', name: 'Whale Song', size: [24, 8, 12], roles: ['mover'], tags: { ocean: 1, underwater: 1.1, animal: 0.7, dreamy: 0.5, melancholy: 0.4, epic: 0.3, water: 0.4, lonely: 0.3 }, ...only('undersea', 'coast', 'lake', 'mirror'), build: whales },
  { id: 'dolphins', name: 'Leaping Dolphins', size: [4, 3, 2], roles: ['mover'], tags: { ocean: 0.9, animal: 0.8, underwater: 0.7, water: 0.5, tropical: 0.7, hope: 0.4, childhood: 0.3 }, ...only('undersea', 'coast', 'lake', 'mirror'), build: dolphins },
  { id: 'jellyfish', name: 'Moon Jellies', size: [6, 10, 6], roles: ['mover', 'sky'], tags: { underwater: 1.1, dreamy: 0.8, ocean: 0.4, alien: 0.4, light: 0.5, magic: 0.4, abstract: 0.3 }, ...only('undersea', 'skyisles', 'mirror'), build: jellyfish },
  { id: 'mantas', name: 'Manta Rays', size: [6, 3, 7], roles: ['mover', 'sky'], tags: { underwater: 1, ocean: 0.6, animal: 0.6, dreamy: 0.5, tropical: 0.3 }, ...only('undersea', 'skyisles', 'mirror'), build: mantas },
  { id: 'fishschool', name: 'Silver Shoal', size: [20, 8, 6], roles: ['mover'], tags: { underwater: 1.1, ocean: 0.5, animal: 0.6, tropical: 0.4 }, ...only('undersea'), build: fishschool },
  { id: 'turtle', name: 'Old Sea Turtles', size: [4, 2, 4], roles: ['mover'], tags: { underwater: 0.9, animal: 0.8, tropical: 0.5, ocean: 0.4, childhood: 0.3, ancient: 0.2 }, ...only('undersea'), build: turtle },
  { id: 'paperlanterns', name: 'River of Lanterns', size: [1, 1, 1], roles: ['mover'], tags: { eastern: 0.9, romance: 0.7, melancholy: 0.7, sacred: 0.6, hope: 0.7, water: 0.5, dreamy: 0.6, light: 0.5, cozy: 0.3 }, ...only('coast', 'lake', 'mirror', 'swamp', 'terraces'), build: paperlanterns },
];
