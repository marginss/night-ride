// Birds, bats, butterflies, dragons, koi, ghosts and angels.
import { TAU, HALF, tint, lit, world, spot, farScale, glide, loft, twoTone, person, only, eyeOf, mixColor, shade } from './movers-kit.js';

// Bird facing +x; s = half wingspan. Two-part wings, the tips lagging behind.
function bird(k, { s, L = s * 0.75, body, wing, tip = wing, sp, amp, ph = 0, chord = 0.36, neck = 0.25, beak = 0xd9963a, tail = 0.35, lift = 0.1, eye, feathers = 0 }) {
  const m = k.mat('matte', body), w = k.mat('matte', wing), t = k.mat('matte', tip), c = s * chord;
  k.actor([{ bob: [0, s * 0.12 * amp, 0], speed: sp, phase: ph }], () => {
    loft(k, [[-L * 0.5, 0, 0, L * 0.03, L * 0.05], [-L * 0.2, 0, 0, L * 0.12], [L * 0.15, 0, 0, L * 0.15], [L * 0.38, L * 0.05, 0, L * 0.09], [L * (0.42 + neck), L * 0.09, 0, L * 0.06], [L * (0.52 + neck), L * 0.11, 0, L * 0.085], [L * (0.6 + neck), L * 0.09, 0, L * 0.03]], m, 6);
    k.poly([[L * (0.58 + neck), L * 0.12, 0], [L * (0.58 + neck), L * 0.06, 0], [L * (0.74 + neck), L * 0.07, 0]], k.mat('matte', beak)); k.poly([[-L * 0.35, 0.01, 0], [-L * (0.5 + tail), 0.01, -L * 0.16], [-L * (0.5 + tail), 0.01, L * 0.16]], w);
    if (eye) k.glow(L * (0.56 + neck), L * 0.14, L * 0.06, eye, s * 0.09, 'steady', 1);
    for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.translate(L * 0.12, L * 0.06, L * 0.06); k.rotateX(-lift); k.actor([{ swing: [1, 0, 0], amp, speed: sp, phase: ph }], () => {
      k.poly([[c * 0.5, 0, 0], [-c * 0.6, 0, 0], [-c * 0.62, 0, s * 0.45], [c * 0.6, 0, s * 0.45]], w); k.push(); k.translate(0, 0, s * 0.45); k.actor([{ swing: [1, 0, 0], amp: amp * 0.85, speed: sp, phase: ph - 0.95 }], () => {
        if (feathers) { k.poly([[c * 0.6, 0, 0], [-c * 0.62, 0, 0], [-c * 0.4, 0, s * 0.3], [c * 0.4, 0, s * 0.36]], w); for (let i = 0; i < feathers; i++) { const f = i / (feathers - 1), x = c * (0.4 - 0.8 * f); k.poly([[x + c * 0.1, 0, s * (0.35 - 0.06 * f)], [x - c * 0.12, 0, s * (0.33 - 0.06 * f)], [x - c * (0.35 + f * 0.5), 0.02, s * (0.62 - 0.22 * f)]], t); } }
        else { k.poly([[c * 0.6, 0, 0], [-c * 0.62, 0, 0], [-c * 0.75, 0, s * 0.3], [c * 0.05, 0, s * 0.36]], w); k.poly([[c * 0.05, 0.003, s * 0.36], [-c * 0.75, 0.003, s * 0.3], [-c * 0.95, 0.01, s * 0.58]], t); }
      }); k.pop(); }); k.pop(); }
  });
}

function birds(k, o) {
  const { r } = o, S = farScale(o);
  world(k, o, () => {
    const flocks = o.role === 'sky' ? 2 : 3, dir = r.sign(), c = r.pick([[0xe8ebf4, 0xcfd6e6], [0xdfe6f0, 0x7d8aa6], [0xf0dfd4, 0xd89a90], [0x9fb4d8, 0x5f78b0]]);
    for (let g = 0; g < flocks; g++) { const [y, z] = spot(o, r.range(26, 42), r.range(6, 11)), n = 14, shape = r.pick(['swarm', 'ribbon', 'pair']);
      glide(k, { y, z, v: dir * r.range(5.5, 7) * Math.sqrt(S), len: 60, offset: 0.48 + g / flocks + r.range(-0.08, 0.08), extra: [{ bob: [0, 1.4 * S, 0], speed: 0.35, phase: g }] }, () => { for (let i = 0; i < n; i++) {
        const t = i / n, x = shape === 'ribbon' ? (t - 0.5) * 26 : (r() - 0.5) * 17, yy = shape === 'ribbon' ? 2.6 * Math.sin(t * 7) : (r() - 0.5) * 6, s = r.range(1.15, 1.7), ph = r() * 6;
        k.push(); k.scale(S); k.translate(x, yy, r.range(-4, 4)); k.actor([{ bob: [0.8, 0.7, 0], speed: r.range(0.35, 0.7), phase: ph }, { swing: [1, 0, 0], amp: 0.22, speed: 0.5, phase: ph }], () => k.at(0, 0, 0, r.range(-0.35, 0.35), 1, () => { k.rotateX(0.45); bird(k, { s, body: tint(k, c[0], 0.12), wing: tint(k, c[1], 0.12), tip: tint(k, shade(c[1], 0.55), 0.1), sp: r.range(6, 8.5), amp: r.range(0.55, 0.75), ph, tail: 0.6 }); })); k.pop();
      } if (S < 1.3) k.light(0, 3, 5, k.pal.moon, 1.3, 16); });
    }
  });
}

function geese(k, o) {
  const { r } = o, S = farScale(o);
  world(k, o, () => {
    const vs = o.role === 'sky' ? 2 : 3, dir = r.sign(), swan = r.chance(0.35), b = swan ? 0xf2f3f8 : r.pick([0xa39a92, 0xc9c4bf]), w = swan ? 0xdfe4ef : 0x7c7674;
    for (let g = 0; g < vs; g++) { const [y, z] = spot(o, r.range(32, 48), r.range(7, 13)), n = r.int(7, 11), L1 = Math.ceil(n * r.range(0.4, 0.65));
      glide(k, { y, z, v: dir * 5.2 * Math.sqrt(S), len: 60, offset: 0.48 + g / vs + r.range(-0.07, 0.07), extra: [{ bob: [0, 0.7 * S, 0], speed: 0.25, phase: g }] }, () => { k.rotateX(0.42); k.scale(1.35); for (let i = 0; i < n; i++) { const side = i < L1 ? 1 : -1, j = i < L1 ? i : i - L1 + 1; k.push(); k.scale(S); k.translate(7 - j * 2.1 + r.range(-0.2, 0.2), r.range(-0.15, 0.15), side * j * 1.7); k.actor([{ bob: [0.18, 0.14, 0.1], speed: r.range(0.4, 0.8), phase: r() * 6 }], () => bird(k, { s: 1.35, L: 1.15, body: tint(k, b, 0.08), wing: tint(k, w, 0.1), tip: swan ? tint(k, 0xe8ecf6, 0.05) : 0x1d1c22, sp: 4.1, amp: 0.46, ph: -j * 0.55 + r.range(-0.2, 0.2), neck: 0.62, tail: 0.12, beak: 0xe08a34 })); k.pop(); } if (S < 1.3) k.light(0, 4, 7, k.pal.moon, 1.4, 18); });
    }
  });
}

function owls(k, o) {
  const { r } = o, S = farScale(o);
  world(k, o, () => {
    const n = o.role === 'sky' ? 2 : 5, dir = r.sign(), snowy = r.chance(0.4);
    for (let g = 0; g < n; g++) { const [y, z] = spot(o, r.range(13, 20), r.range(2, 5)), c = tint(k, snowy ? 0xe9ebf2 : r.pick([0x9a7a58, 0xb8946a, 0x7d6a5c]), 0.1), s = S * r.range(1.9, 2.5), sp = r.range(2, 2.4), ph = r() * 6, eye = r.pick([0xffc83a, 0xff9a2e, 0xffe27a]);
      glide(k, { y, z, v: dir * r.range(3, 3.8) * Math.sqrt(S), len: 12, offset: 0.5 + g / n + r.range(-0.05, 0.05), extra: [{ bob: [0, 0.9 * S, 0], speed: 0.45, phase: ph }, { swing: [1, 0, 0], amp: 0.3, speed: 0.37, phase: ph }] }, () => { k.rotateY(-0.55); k.rotateX(0.35);
        bird(k, { s, L: s * 0.62, body: c, wing: shade(c, 0.82), tip: shade(c, 0.55), sp, amp: 0.42, ph, chord: 0.46, neck: -0.12, beak: c, tail: 0.25, feathers: 6 });
        k.actor([{ bob: [0, s * 0.05, 0], speed: sp, phase: ph }], () => { const hx = s * 0.3, h = s * 0.155; k.sphere(hx, s * 0.05, 0, h, k.mat('matte', c), { n: 9, rows: 6 }); for (const q of [1, -1]) { k.sphere(hx + h * 0.5, s * 0.07, h * 0.52 * q, h * 0.5, k.mat('matte', mixColor(c, 0xffffff, 0.5)), { rx: h * 0.3, n: 7, rows: 5 }); k.sphere(hx + h * 0.78, s * 0.08, h * 0.62 * q, h * 0.24, lit(k, eye, 0.7), { n: 6, rows: 4 }); k.glow(hx + h, s * 0.08, h * 0.65 * q, eye, h * 1.1, 'steady', 0.7); k.poly([[hx, s * 0.05 + h * 0.9, h * 0.35 * q], [hx + h * 0.3, s * 0.05 + h * 0.8, h * 0.7 * q], [hx - h * 0.1, s * 0.05 + h * 1.5, h * 0.75 * q]], k.mat('matte', shade(c, 0.7))); } });
        k.light(0.4, 2.2 * S, 2 * S, k.pal.moon, 2.2, 9 * S);
      });
    }
  });
}

function bats(k, o) {
  const { r } = o, S = farScale(o) * 1.7;
  world(k, o, () => {
    const swarms = o.role === 'sky' ? 2 : 4, dir = r.sign(), c = tint(k, r.pick([0x2b2236, 0x33252b, 0x1f2030]), 0.1), eye = r.pick([0xff4a3a, 0xffb03a, k.pal.accent]);
    for (let g = 0; g < swarms; g++) { const [y, z] = spot(o, r.range(18, 32), r.range(4, 8)), n = o.role === 'sky' ? 16 : 13;
      glide(k, { y, z, v: dir * r.range(3.2, 4.4) * Math.sqrt(S), len: 50, offset: 0.5 + g / swarms + r.range(-0.07, 0.07) }, () => { for (let i = 0; i < n; i++) {
        const ph = r() * 6, s = r.range(0.45, 0.85), sp = r.range(9, 13); k.push(); k.scale(S); k.translate(r.range(-9, 9), r.range(-3, 3), r.range(-3, 3));
        k.actor([{ bob: [r.range(1, 2.6), 0, 0], speed: r.range(0.7, 1.2), phase: ph }, { bob: [0, r.range(0.5, 1.3), 0], speed: r.range(1.2, 2.2), phase: ph * 2 }, { swing: [1, 0, 0], amp: 0.4, speed: r.range(0.8, 1.5), phase: ph }], () => {
          k.rotateY(r.range(0.3, 1.3) * r.sign()); k.rotateX(0.3); const m = k.mat('matte', c), w = k.mat('cloth', shade(c, 1.25), shade(c, 0.9), 0.1); loft(k, [[-0.28 * s, 0, 0, 0.02], [-0.05 * s, 0, 0, 0.13 * s], [0.2 * s, 0.03 * s, 0, 0.12 * s], [0.34 * s, 0.06 * s, 0, 0.02]], m, 6); for (const q of [1, -1]) { k.poly([[0.2 * s, 0.1 * s, 0.03 * q], [0.12 * s, 0.1 * s, 0.09 * s * q], [0.15 * s, 0.3 * s, 0.1 * s * q]], m); }
          k.glow(0.3 * s, 0.09 * s, 0.05, eye, 0.12 * S, 'steady', 0.9);
          for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.actor([{ swing: [1, 0, 0], amp: 0.75, speed: sp, phase: ph }], () => { k.poly([[0.2 * s, 0, 0], [-0.22 * s, 0, 0], [-0.1 * s, 0.03, 0.3 * s], [-0.3 * s, 0.08 * s, 0.5 * s], [0.26 * s, 0.1 * s, 0.5 * s]], w); k.poly([[0.26 * s, 0.1 * s, 0.5 * s], [-0.3 * s, 0.08 * s, 0.5 * s], [-0.06 * s, 0.02 * s, 0.7 * s], [-0.34 * s, -0.08 * s, 0.98 * s]], w); }); k.pop(); }
        }); k.pop();
      } });
    }
  });
}

function butterflies(k, o) {
  const { r } = o;
  world(k, o, () => {
    const n = 34, dir = r.sign(), cols = [k.pal.accent, k.pal.accent2, 0x6fc8ff, 0xffb45e, 0xf6e7ff];
    for (let i = 0; i < n; i++) {
      const [y0, z] = spot(o, r.range(7, 15), r.range(-3, 4)), s = r.range(0.6, 1.05), c = r.pick(cols), sp = r.range(6, 9), ph = r() * 6, y = Math.max(y0, o.layout === 'skyisles' || o.layout === 'undersea' ? y0 : o.height(130, z) + 1);
      glide(k, { y, z, v: dir * r.range(0.5, 1.1), len: 6, offset: (Math.floor(i / 5) + 0.5) / 7 + r.range(-0.022, 0.022), extra: [{ bob: [1.2, 0, 0.8], speed: r.range(0.4, 0.8), phase: ph }, { bob: [0, r.range(0.4, 0.9), 0], speed: r.range(0.9, 1.6), phase: ph * 2 }, { swing: [0, 1, 0], amp: 0.6, speed: r.range(0.4, 0.7), phase: ph }] }, () => { k.rotateY(r.range(0.2, 1.2) * r.sign()); k.rotateX(0.5); k.rotateZ(0.5);
        const a = k.mat('glow', shade(c, 0.85), c, 0.3), b = k.mat('glow', shade(mixColor(c, 0xffffff, 0.35), 0.75), c, 0.2), d = k.mat('matte', 0x14121b); k.tube([[-s * 0.45, 0, 0], [0, 0, 0], [s * 0.35, 0.02, 0]], s * 0.05, d, 4); for (const q of [1, -1]) k.tube([[s * 0.35, 0.02, 0], [s * 0.65, 0.12 * s, s * 0.18 * q]], 0.008, d, 3);
        for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.rotateX(-0.45); k.actor([{ swing: [1, 0, 0], amp: 0.85, speed: sp, phase: ph }], () => { const e = [0, 0.004, 0]; k.poly([[s * 0.15, 0, 0], [s * 0.75, 0, s * 0.7], [s * 0.6, 0, s * 1.05], [s * 0.1, 0, s * 0.95], [-s * 0.1, 0, 0]], d); k.poly([[s * 0.15, e[1], s * 0.05], [s * 0.6, e[1], s * 0.68], [s * 0.45, e[1], s * 0.9], [s * 0.12, e[1], s * 0.8], [-s * 0.02, e[1], s * 0.05]], a); k.poly([[0.02, 0, 0], [s * 0.05, 0, s * 0.72], [-s * 0.5, 0, s * 0.72], [-s * 0.72, 0, s * 0.35], [-s * 0.2, 0, 0]], d); k.poly([[0, e[1], s * 0.08], [0, e[1], s * 0.58], [-s * 0.42, e[1], s * 0.58], [-s * 0.55, e[1], s * 0.34], [-s * 0.18, e[1], s * 0.08]], b); }); k.pop(); }
        k.glow(0, 0, 0, c, s * 2.2, 'breathe', 0.42); if (i % 8 === 0) k.light(0, 0.2, 0, c, 0.8, 5);
      });
    }
  });
}

// Long eastern dragon: every ring follows the wave of the one before it.
function serpent(k, o, r, S) {
  const N = 30, step = 1.15, v = 4.2, kap = 0.34, w = v * kap, hz = 0.22, back = tint(k, r.pick([0x1f8a6a, 0xb8322c, 0x2f5fb8, 0x8a3fa8, 0xc89a2c]), 0.08), gold = r.pick([0xf0c050, k.pal.accent2]), belly = tint(k, 0xe8d49a, 0.1), ph = r() * 6, A = 1.5;
  const R = (t) => 0.95 * Math.pow(Math.sin(Math.min(1, t * 1.05 + 0.3) * Math.PI), 0.6) * (1 - t * 0.35), mane = k.mat('cloth', gold, shade(gold, 0.7), 0.7, 0.35, 2), fin = k.mat('cloth', gold, k.pal.accent, 0.45, 0.1, 2), m = twoTone(k, back, belly, 'skin', gold, 0.4), horn = k.mat('gold', 0xe8c878), P = k.mat('skin', back, gold, 0.4);
  const ring = (i, x, fn) => { k.push(); k.translate(x, 0, 0); const a = ph + kap * x; k.actor([{ bob: [0, A, 0], speed: w, phase: a }, { bob: [0, 0, 1.5], speed: v * hz, phase: ph + hz * x }, { swing: [0, 0, 1], amp: Math.atan(A * kap), speed: w, phase: a + HALF }, { swing: [0, 1, 0], amp: -Math.atan(1.5 * hz), speed: v * hz, phase: ph + hz * x + HALF }], fn); k.pop(); };
  k.at(12, 0, 0, 0, S, () => {
    for (let i = 0; i < N; i++) { const t = i / (N - 1), a = R(t), b = R(Math.min(1, (i + 1) / (N - 1))) * (i === N - 1 ? 0.2 : 1); ring(i, -i * step, () => {
      loft(k, [[step * 0.62, 0, 0, a, a * 0.92], [0, 0, 0, a * 1.02, a * 0.95], [-step * 0.62, 0, 0, Math.max(0.05, b), Math.max(0.05, b * 0.92)]], m, 8); k.poly([[0.5, a * 0.9, 0], [-0.55, a * 0.9, 0], [-0.75, a + 0.55, 0]], fin); if (i % 3 === 1) k.glow(0, 0, a + 0.15, gold, 0.7 * S, 'breathe', 0.45);
      if (i === 5 || i === 17) for (const q of [1, -1]) { k.push(); k.translate(0, -a * 0.6, a * 0.7 * q); k.actor([{ swing: [0, 0, 1], amp: 0.35, speed: 1.4, phase: i + q }], () => { k.tube([[0, 0.2, 0], [0.7, -0.6, 0.25 * q], [0.1, -1.35, 0.3 * q]], 0.24, P, 6, 0.13); for (let j = -1; j < 2; j++) k.tube([[0.1, -1.35, 0.3 * q], [0.45, -1.55 + j * 0.05, 0.3 * q + j * 0.2], [0.55, -1.85, 0.3 * q + j * 0.25]], 0.06, horn, 4, 0.01); k.poly([[0, -0.5, 0.2 * q], [0, -0.9, 0.2 * q], [-1.1, -0.4, 0.3 * q]], mane); }); k.pop(); }
      if (i === N - 1) for (let j = -2; j < 3; j++) k.poly([[0, 0.12, 0], [0, -0.12, 0], [-2.2 + Math.abs(j) * 0.3, j * 0.55, j * 0.15]], mane);
      if (i % 9 === 4) k.light(0, 1.8, 2.4, gold, 1.5, 10 * S);
    }); }
    ring(0, 1.1, () => { // head
      loft(k, [[-0.6, 0, 0, 0.8, 0.75], [0.1, 0.18, 0, 0.98, 0.9], [0.7, 0.24, 0, 0.86, 0.8], [1.3, 0.12, 0, 0.5, 0.56], [2.1, 0.12, 0, 0.42, 0.5], [2.5, 0.16, 0, 0.36, 0.42], [2.7, 0.1, 0, 0.05]], m, 9);
      k.push(); k.translate(0.7, -0.35, 0); k.rotateZ(-0.2); k.actor([{ swing: [0, 0, 1], amp: 0.12, speed: 1.1 }], () => { loft(k, [[-0.2, 0, 0, 0.3, 0.5], [0.8, -0.05, 0, 0.2, 0.42], [1.6, 0, 0, 0.13, 0.3], [1.75, 0.02, 0, 0.02]], m, 7); for (let j = 0; j < 4; j++) k.cone(0.7 + j * 0.27, 0.1, 0.28, 0.06, 0.28, 4, k.mat('matte', 0xf4efe0)); k.poly([[1.1, -0.1, 0], [0.6, -0.15, 0], [0.5, -1.2, 0]], mane); }); k.pop(); k.glow(1.6, -0.2, 0.3, 0xff8a3a, 0.9 * S, 'candle', 0.6);
      for (const q of [1, -1]) { k.tube([[0.2, 0.95, 0.35 * q], [-0.5, 1.6, 0.6 * q], [-1.3, 1.85, 0.75 * q]], 0.13, horn, 5, 0.03); k.strut([-0.5, 1.6, 0.6 * q], [-0.55, 2.2, 0.75 * q], 0.08, horn, 4, 0.02); k.sphere(1.05, 0.62, 0.52 * q, 0.19, lit(k, 0xfff2a8, 0.9), { n: 6, rows: 5 }); k.glow(1.1, 0.64, 0.66 * q, 0xffe28a, 0.75 * S); k.sphere(2.4, 0.4, 0.24 * q, 0.16, P, { n: 6, rows: 4 }); k.poly([[1.3, 0.62, 0.3 * q], [0.75, 0.85, 0.5 * q], [0.3, 1.25, 0.72 * q], [0.8, 0.7, 0.62 * q]], fin);
        k.push(); k.translate(2.4, 0.15, 0.42 * q); k.actor([{ swing: [0, 0, 1], amp: 0.22, speed: 1.6, phase: q }], () => { k.tube([[0, 0, 0], [0.6, -0.35, 0.5 * q], [-0.3, -1.1, 1 * q], [-1.9, -0.9, 1.3 * q], [-3.2, -1.3, 1.4 * q]], 0.07, k.mat('glow', shade(gold, 0.7), gold, 0.1), 4, 0.015); }); k.pop(); for (let j = 0; j < 6; j++) k.poly([[0, 0.9 - j * 0.3, 0.6 * q], [-0.1, 0.5 - j * 0.3, 0.75 * q], [-2 - r() * 0.8, 0.9 - j * 0.42, 1.1 * q]], mane); }
    });
    k.push(); k.translate(6.3, 0.6, 0.6); k.actor([{ bob: [0.7, 0.9, 0], speed: 0.9 }], () => { k.sphere(0, 0, 0, 0.62, k.mat('crystal', 0xe8f4ff, mixColor(k.pal.accent2, 0xffffff, 0.5), 0.9), { n: 10, rows: 7 }); k.glow(0, 0, 0, mixColor(k.pal.accent2, 0xffffff, 0.4), 3.2 * S, 'breathe', 0.8); k.light(0, 0, 0, k.pal.accent2, 2, 13 * S); }); k.pop();
  });
}
function wyvern(k, o, r, S) {
  const back = tint(k, r.pick([0x7a2430, 0x2a5a4a, 0x40386e, 0x3a3f50]), 0.08), belly = tint(k, 0xd2a878, 0.15), m = twoTone(k, back, belly, 'skin', k.pal.accent, 0.25), mem = k.mat('cloth', shade(mixColor(back, k.pal.accent, 0.4), 1.1), shade(back, 0.85), 0.28, 0, 0.5), horn = k.mat('matte', 0xd8ccb4), P = k.mat('skin', back, k.pal.accent, 0.25), sp = 1.7, ph = r() * 6;
  k.at(0, 0, 0, 0, S, () => k.actor([{ bob: [0, 0.75, 0], speed: sp, phase: ph }, { swing: [0, 0, 1], amp: 0.05, speed: sp, phase: ph + 1 }], () => {
    loft(k, [[-3.4, 0, 0, 0.6, 0.55], [-2, 0, 0, 1.05, 1], [0, 0, 0, 1.45, 1.35], [1.8, 0.2, 0, 1.2, 1.1], [3, 0.6, 0, 0.72, 0.66]], m, 10); for (let i = 0; i < 6; i++) k.poly([[2.4 - i * 0.95, 1.25, 0], [1.7 - i * 0.95, 1.25, 0], [1.5 - i * 0.95, 1.95, 0]], horn);
    const chain = (j, n, dir, R0, len, end) => { k.actor([{ swing: [0, 0, 1], amp: 0.06 + j * 0.025, speed: sp, phase: ph - j * 0.8 }, { swing: [0, 1, 0], amp: dir < 0 ? 0.08 : 0.03, speed: 0.7, phase: -j * 0.7 }], () => { const a = R0 * (1 - j / (n + 0.6)), b = R0 * (1 - (j + 1) / (n + 0.6)); loft(k, [[-dir * 0.15, 0, 0, a], [dir * len, dir > 0 ? len * 0.12 : 0, 0, b]], m, 8); k.poly([[dir * len * 0.2, a * 0.9, 0], [dir * len * 0.7, b * 0.9, 0], [dir * len * 0.2 - 0.3, a + 0.45, 0]], horn); k.push(); k.translate(dir * len, dir > 0 ? len * 0.12 : 0, 0); if (j < n - 1) chain(j + 1, n, dir, R0, len, end); else end(); k.pop(); }); };
    k.push(); k.translate(-3.2, 0, 0); chain(0, 6, -1, 0.62, 1.4, () => k.poly([[0.1, 0, 0], [-0.7, 0.6, 0], [-1.5, 0, 0], [-0.7, -0.6, 0]], horn)); k.pop();
    k.push(); k.translate(2.8, 0.55, 0); k.rotateZ(0.12); chain(0, 3, 1, 0.92, 1.15, () => { loft(k, [[-0.3, 0, 0, 0.42], [0.3, 0.1, 0, 0.6, 0.52], [0.9, 0, 0, 0.42, 0.38], [1.7, -0.05, 0, 0.26, 0.28], [1.9, -0.05, 0, 0.04]], m, 8); loft(k, [[0.3, -0.42, 0, 0.16, 0.34], [1.5, -0.6, 0, 0.1, 0.2], [1.6, -0.6, 0, 0.01]], m, 6); for (const q of [1, -1]) { k.tube([[0.1, 0.55, 0.25 * q], [-0.7, 0.95, 0.4 * q], [-1.4, 0.9, 0.45 * q]], 0.12, horn, 5, 0.02); k.glow(0.75, 0.3, 0.36 * q, 0xffd24a, 0.6 * S); }
      const f = r() * 0.09; k.ray(1.6, -0.35, 0, [1, -0.22, 0], 8, 0.25, 2.1, 0xff7a22, { mode: 'blink', strength: 0.9 }); k.rays[k.rays.length - 1].h = f; for (let j = 0; j < 7; j++) { k.glow(2 + j * 0.95, -0.45 - j * 0.24, 0, j < 3 ? 0xffd27a : 0xff7a2a, (0.9 + j * 0.42) * S, 'blink', 0.75 - j * 0.07); k.glows[k.glows.length - 1].h = f; } k.light(4, -1, 1, 0xff8a3a, 3, 17 * S, 'blink'); k.lights[k.lights.length - 1].h = f; }); k.pop();
    for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.translate(1.2, 0.9, 0.8); k.rotateX(-0.25); k.actor([{ swing: [1, 0, 0], amp: 0.55, speed: sp, phase: ph }], () => { k.tube([[0, 0, 0], [0.5, 0, 3.4]], 0.24, P, 6, 0.16); k.poly([[0, 0, 0], [0.5, 0, 3.4], [-2.6, -0.1, 3], [-2.9, -0.1, 0.1]], mem); k.push(); k.translate(0.5, 0, 3.4); k.actor([{ swing: [1, 0, 0], amp: 0.6, speed: sp, phase: ph - 0.95 }], () => { const T = [[-0.6, 0, 5.4], [-2.6, 0, 4.4], [-3.4, 0, 2.4], [-3.1, -0.1, -0.4]]; T.forEach((p, i) => { if (i < 3) { k.tube([[0, 0, 0], [p[0] * 0.4 + 0.3, 0.12, p[2] * 0.5], p], 0.11, P, 4, 0.02); const n2 = T[i + 1], md = [(p[0] + n2[0]) / 2 + 0.55, 0, (p[2] + n2[2]) / 2 - 0.35]; k.poly([[0, 0, 0], p, md], mem); k.poly([[0, 0, 0], md, n2], mem); } }); k.cone(0.1, 0, 0, 0.1, 0.7, 4, horn); }); k.pop(); }); k.pop(); k.tube([[-1.6, -0.8, 0.6 * q], [-2.6, -1.3, 0.8 * q], [-3.4, -1.1, 0.8 * q]], 0.32, P, 6, 0.1); }
    k.light(0, -2.5, 4, k.pal.accent, 1.4, 14 * S);
  }));
}
function dragon(k, o) {
  const { r } = o, S = farScale(o) * (o.role === 'sky' ? 0.7 : o.layout === 'forest' || o.layout === 'street' ? 0.55 : 1), east = r.chance(0.6);
  world(k, o, () => { const dir = r.sign(), n = o.role === 'sky' ? 1 : 2; for (let g = 0; g < n; g++) { const [y, z] = spot(o, east ? 44 : 50, r.range(7, 10)); glide(k, { y, z, v: dir * (east ? 4.2 * S : 6), len: 60, offset: 0.45 + g / 2 + r.range(0, 0.1), extra: [{ bob: [0, 1.6, 0], speed: 0.3, phase: g }] }, () => (east ? serpent : wyvern)(k, o, r, S)); } });
}

function koi(k, o) {
  const { r } = o, S = farScale(o);
  world(k, o, () => {
    const n = o.role === 'sky' ? 5 : 12, dir = r.sign(), kinds = [[0xf4f0ea, 0xe2452a], [0xf4f0ea, 0xe8872a], [0xf0b23c, 0xd8741e], [0xf4f0ea, 0x24242e], [0xe2452a, 0xf0a050]];
    for (let i = 0; i < n; i++) {
      const [y0, z0] = spot(o, r.range(14, 30), r.range(0.5, 7)), y = y0 + (S > 1.1 ? r.range(-9, 4) : 0), z = z0 + (S > 1.1 ? r.range(-10, 10) : 0), s = S * r.range(0.9, 1.6), [a, b] = r.pick(kinds), sp = r.range(1.7, 2.4), ph = r() * 6, q0 = r() * 50, e = 0.12;
      glide(k, { y, z, v: dir * r.range(1.1, 1.7) * Math.sqrt(S), len: 8, offset: o.role === 'sky' ? 0.5 + i * 0.085 : 0.5 + Math.floor(i / 3) / Math.ceil(n / 3) + (i % 3) * 0.028 + r.range(-0.01, 0.01), extra: [{ bob: [0, 0.5 * S, 0.3], speed: 0.5, phase: ph }, { swing: [1, 0, 0], amp: 0.25, speed: 0.4, phase: ph }] }, () => { k.rotateX(0.55); k.at(0, 0, 0, 0, s, () => {
        const A = k.mat('skin', a, b, e, 0, 1.3), B = k.mat('skin', b, a, e, 0, 1.3), m = (u, j) => (Math.cos(u * TAU) > -0.2 && Math.sin(u * 9 + j * 2.1 + q0) > 0.1 ? B : A), fin = k.mat('cloth', mixColor(r.pick([a, b]), 0xffffff, 0.25), b, 0.35, 0.18, 5);
        const seg = (j) => { const X = [0.75, 0.55, 0.5, 0.4], Rr = [0.42, 0.38, 0.27, 0.15, 0.08]; k.actor([{ swing: [0, 1, 0], amp: 0.06 + j * 0.09, speed: sp, phase: ph - j * 0.95 }], () => {
          if (!j) loft(k, [[1.05, -0.03, 0, 0.03], [0.95, 0, 0, 0.17, 0.15], [0.7, 0.03, 0, 0.3, 0.25], [0.3, 0.02, 0, 0.42, 0.33], [-0.4, 0, 0, 0.39, 0.29]], m, 9); else loft(k, [[0.08, 0, 0, Rr[j], Rr[j] * 0.72], [-X[j], 0, 0, Rr[j + 1], Rr[j + 1] * 0.7]], (u) => m(u, j + 3), 9);
          if (!j) { k.sphere(0.8, 0.1, 0.2, 0.045, k.mat('matte', 0x06060a), { n: 5, rows: 4 }); for (const q of [1, -1]) { k.tube([[0.95, -0.08, 0.1 * q], [1.12, -0.2, 0.18 * q]], 0.02, A, 3); k.push(); k.translate(0.35, -0.16, 0.28 * q); k.actor([{ swing: [1, 0, 0], amp: 0.3 * q, speed: sp, phase: ph }], () => { k.poly([[0.1, 0, 0], [-0.1, 0, 0], [-0.75, -0.2, 0.55 * q], [-0.2, -0.12, 0.72 * q]], fin); }); k.pop(); } }
          if (j < 2) k.poly([[0.3, Rr[j] * 0.85, 0], [-0.45, Rr[j] * 0.75, 0], [-0.75, Rr[j] + 0.3, 0], [j ? -0.2 : 0.05, Rr[j] + 0.38, 0]], fin);
          k.push(); k.translate(j ? -X[j] : -0.4, 0, 0); if (j < 3) seg(j + 1); else k.actor([{ swing: [0, 1, 0], amp: 0.45, speed: sp, phase: ph - 3.7 }], () => { for (const q of [1, -1]) { k.poly([[0.05, 0.03 * q, 0], [-0.55, 0.42 * q, 0], [-1.35, 0.72 * q, 0.05], [-0.95, 0.12 * q, 0]], fin); } }); k.pop();
        }); }; seg(0); k.glow(0, 0.1, 0.5, mixColor(b, 0xffd0a0, 0.4), 1.2 * s, 'breathe', 0.22); if (i % 3 === 0) k.light(0, 1.2, 1.5, 0xffe2c0, 1, 6 * S);
      }); });
    }
  });
}

function ghost(k, o) {
  const { r } = o, S = farScale(o);
  world(k, o, () => {
    const n = 11, c = r.pick([0xbfe8e8, 0xc8c8f4, 0xc8f0d0, mixColor(k.pal.accent2, 0xffffff, 0.6)]), dir = r.sign();
    for (let i = 0; i < n; i++) { const [y, z] = spot(o, r.range(12, 22), r.range(-0.6, 3)), s = S * r.range(0.85, 1.35), ph = r() * 6;
      glide(k, { y, z, v: dir * r.range(0.6, 1.1), len: 6, offset: 0.5 + i / n + r.range(-0.03, 0.03), extra: [{ bob: [0, 0.6, 0], speed: r.range(0.5, 0.8), phase: ph }, { swing: [0, 1, 0], amp: 0.5, speed: 0.35, phase: ph }] }, () => k.at(0, 0, 0, -HALF * 0.55, s, () => {
        const cloth = k.mat('cloth', c, shade(c, 0.9), 0.5, 0, 0.5), veil = k.mat('holo', shade(c, 0.45), shade(c, 0.3), 0), dark = k.mat('matte', 0x0a0c16), M = 16;
        k.push(); k.actor([{ swing: [1, 0, 0], amp: 0.06, speed: 0.9, phase: ph }], () => {
          k.sphere(0, 0.62, 0, 0.36, cloth, { from: 0.42, ry: 0.4, n: 12, rows: 5 }); const rows = [[0.36, 0.68], [0.4, 0.35], [0.5, -0.1], [0.62, -0.6]], ids = rows.map(([R, y0], j) => Array.from({ length: M + 1 }, (_, q) => { const a = (q / M) * TAU, f = 1 + 0.09 * j * Math.sin(a * 5 + i); return [Math.cos(a) * R * f - j * j * 0.06, y0 + (j === 3 ? 0.13 * Math.sin(a * 5 + 1) : 0), Math.sin(a) * R * f]; })); for (let j = 0; j < 3; j++) for (let q = 0; q < M; q++) k.poly([ids[j][q], ids[j][q + 1], ids[j + 1][q + 1], ids[j + 1][q]], cloth);
          for (const q of [1, -1]) { k.push(); k.translate(0.16, 0.25, 0.36 * q); k.actor([{ swing: [0, 0, 1], amp: 0.25, speed: 1.1, phase: ph + q }], () => loft(k, [[0, 0, 0, 0.15], [0.3, 0.08, 0.1 * q, 0.13], [0.55, 0, 0.1 * q, 0.05]], cloth, 6)); k.pop(); k.push(); k.translate(0.31, 0.72, 0.13 * q); k.rotateY(-0.35 * q); k.sphere(0, 0, 0, 0.07, dark, { ry: 0.11, n: 6, rows: 5 }); k.pop(); } k.sphere(0.35, 0.47, 0, 0.055, dark, { ry: 0.1, n: 6, rows: 5 });
          k.push(); k.translate(-0.4, -0.5, 0); k.actor([{ swing: [0, 0, 1], amp: 0.2, speed: 1.2, phase: ph - 1 }], () => k.cyl(0, -1, 0, 0.12, 0.52, 1.1, 10, veil, null)); k.pop();
          if (i % 3 === 0) { k.strut([0.6, 0.25, 0.46], [0.6, 0, 0.46], 0.015, dark, 3); k.box(0.6, -0.28, 0.46, 0.18, 0.26, 0.18, lit(k, 0xffb050, 0.6)); k.glow(0.6, -0.15, 0.5, 0xffa040, 1.1 * S, 'candle', 0.9); }
        }); k.pop(); k.glow(0, 0.2, 0.2, c, 2.1 * s, 'breathe', 0.22); if (i % 2) k.light(0.6, 0, 1, c, 1, 6 * S);
      }));
    }
  });
}

function angels(k, o) {
  const { r } = o, S = farScale(o) * 1.25;
  world(k, o, () => {
    const n = o.role === 'sky' ? 2 : 4, dir = r.sign();
    for (let g = 0; g < n; g++) { const [y, z] = spot(o, r.range(22, 32), r.range(3, 7)), ph = r() * 6, sp = r.range(1.5, 1.9), robe = r.pick([0xf2efe6, 0xe6e8f6, 0xf6e4d8]), halo = r.pick([0xffe08a, 0xfff0c0, k.pal.window]), trumpet = r.chance(0.4), hair = r.pick([0xd8a850, 0x5a3a28, 0xe8d8b8, 0x2a2028]);
      glide(k, { y, z, v: dir * r.range(1.6, 2.2) * Math.sqrt(S), len: 20, offset: 0.5 + g / n + r.range(-0.05, 0.05), extra: [{ bob: [0, 0.7 * S, 0], speed: 0.45, phase: ph }] }, () => { k.scale(S); k.rotateY(-0.35); k.actor([{ bob: [0, 0.16, 0], speed: sp, phase: ph }], () => {
        k.push(); k.rotateZ(-0.62); const R = k.mat('cloth', robe, shade(robe, 0.88), 0.3, 0, 2.4), skin = k.mat('matte', 0xe0b494), H = k.mat('matte', hair);
        loft(k, [[0, 0.75, 0, 0.07], [0, 0.62, 0, 0.17, 0.25], [0, 0.3, 0, 0.19, 0.22], [0, 0.08, 0, 0.15, 0.18], [-0.02, -0.4, 0, 0.27, 0.26]], R, 9); k.push(); k.translate(-0.02, -0.35, 0); k.actor([{ swing: [0, 0, 1], amp: 0.1, speed: 1.2, phase: ph }], () => { loft(k, [[0, 0.05, 0, 0.27, 0.26], [-0.1, -0.5, 0, 0.32, 0.32], [-0.28, -1.15, 0, 0.4, 0.42]], R, 9); for (const q of [1, -1]) k.tube([[-0.22, -1.05, 0.12 * q], [-0.3, -1.4, 0.12 * q], [-0.24, -1.5, 0.13 * q]], 0.05, skin, 4); for (let j = 0; j < 4; j++) k.poly([[-0.1, -0.7, -0.25 + j * 0.16], [-0.1, -1, -0.2 + j * 0.16], [-1.3 - j * 0.1, -1.7, -0.3 + j * 0.22]], k.mat('cloth', robe, robe, 0.3, 0.3)); }); k.pop();
        k.tube([[0.12, 0.1, -0.2], [0.1, 0.12, 0.22]], 0.05, k.mat('gold', 0xe0b050), 4); k.sphere(0.05, 0.94, 0, 0.16, skin, { ry: 0.19, n: 8, rows: 6 }); k.sphere(-0.03, 0.98, 0, 0.18, H, { ry: 0.19, n: 8, rows: 6 }); k.poly([[-0.12, 1.05, 0.12], [-0.12, 1.05, -0.12], [-0.5, 0.35, 0]], H);
        const arm = trumpet ? [0.55, 0.85] : [0.62, 0.35]; for (const q of [1, -1]) k.tube([[0, 0.6, 0.22 * q], [0.28, 0.35, 0.28 * q], [arm[0], arm[1], 0.1 * q]], 0.065, R, 5, 0.045); if (trumpet) { k.tube([[0.2, 0.9, 0], [1.2, 1.15, 0]], 0.025, k.mat('gold', 0xf0c860), 5); k.push(); k.translate(1.2, 1.15, 0); k.rotateZ(-1.32); k.cyl(0, 0, 0, 0.03, 0.17, 0.32, 9, k.mat('gold', 0xf0c860), null); k.pop(); } else { k.sphere(0.7, 0.38, 0, 0.1, lit(k, 0xfff4d0, 0.8), { n: 6, rows: 5 }); k.glow(0.7, 0.38, 0.05, 0xffeeb8, 1.4 * S, 'breathe', 0.8); }
        k.push(); k.translate(-0.05, 1.3, 0); k.rotateX(HALF); k.rotateY(0.25); k.ring(0, 0, 0, 0.23, 0.022, lit(k, halo, 0.9), 16); k.pop(); k.glow(-0.05, 1.28, 0, halo, 0.9 * S, 'steady', 0.6); k.pop();
        const F = k.mat('cloth', 0xf8f6ff, 0xe4e8fa, 0.32, 0, 0.5), F2 = k.mat('cloth', 0xdfe4f6, 0xd0d8f0, 0.22, 0, 0.5); // three rows of feathers per wing half
        for (const q of [1, -1]) { k.push(); k.scale(1, 1, q); k.translate(-0.05, 0.62, 0.1); k.rotateX(q > 0 ? -0.75 : -0.95); k.actor([{ swing: [1, 0, 0], amp: 0.42, speed: sp, phase: ph }], () => { const half = (len, x0, last) => { k.tube([[x0, 0.03, 0], [x0 + 0.12, 0.05, len]], 0.07, F, 5, 0.05); for (let j = 0; j < 6; j++) { const t = (j + 0.3) / 6, zz = t * len, l = last ? 1.35 - t * 0.35 : 0.85 + t * 0.4, sk = last ? 0.25 + t * 0.9 : t * 0.15; k.poly([[x0 + 0.05, 0, zz - 0.1], [x0 + 0.05, 0, zz + 0.24], [x0 - l, -0.05, zz + 0.32 + sk * 1.1], [x0 - l - 0.1, -0.05, zz + sk]], j % 2 ? F : F2); k.poly([[x0 + 0.1, 0.05, zz - 0.05], [x0 + 0.1, 0.05, zz + 0.2], [x0 - l * 0.45, 0.02, zz + 0.22 + sk * 0.4], [x0 - l * 0.45, 0.02, zz + sk * 0.4]], j % 2 ? F2 : F); } };
          half(1.15, 0, false); k.push(); k.translate(0.12, 0.05, 1.15); k.actor([{ swing: [1, 0, 0], amp: 0.5, speed: sp, phase: ph - 0.95 }], () => half(1.3, 0, true)); k.pop(); }); k.pop(); }
        for (let j = 0; j < 9; j++) k.glow(-1.6 - j * 0.65, -0.9 - j * 0.12 + r.range(-0.5, 0.5), r.range(-0.5, 0.5), j % 2 ? halo : 0xffffff, (0.42 - j * 0.025) * S, 'blink', 0.8); k.ray(0, 9, -1, [0, -1, 0], 17, 0.6, 3.2, halo, { strength: 0.13 }); k.light(0.8, 1.6, 2.2, 0xfff0cc, 1.5, 9 * S); k.glow(0, 0.4, 0, halo, 4.5 * S, 'breathe', 0.16);
      }); });
    }
  });
}

function witch(k, o) {
  const { r } = o, S = farScale(o) * 1.25;
  world(k, o, () => { const n = o.role === 'sky' ? 2 : 4, dir = r.sign(); for (let g = 0; g < n; g++) { const [y, z] = spot(o, r.range(20, 30), r.range(4, 9)), ph = r() * 6, cl = tint(k, r.pick([0x2a1f3a, 0x1f2a3a, 0x3a1f2c]), 0.05), glow = r.pick([k.pal.accent, k.pal.accent2, 0xa8ff6a]);
    glide(k, { y, z, v: dir * r.range(5, 6.5), len: 14, offset: 0.5 + g / n + r.range(-0.06, 0.06), extra: [{ bob: [0, 1.1, 0], speed: 0.6, phase: ph }, { swing: [0, 0, 1], amp: 0.13, speed: 0.6, phase: ph + HALF }] }, () => { k.scale(S);
      const C = k.mat('cloth', cl, shade(cl, 1.4), 0.15), wood = k.mat('wood', 0x7a5636), straw = k.mat('wood', 0xc89a50); k.tube([[-1.1, 0, 0], [0, 0.03, 0], [1.4, 0.12, 0]], 0.045, wood, 5); loft(k, [[-0.95, 0, 0, 0.08], [-1.3, 0, 0, 0.2], [-1.85, 0, 0, 0.24], [-2.1, 0, 0, 0.1]], straw, 8); k.at(-0.15, 0.1, 0, 0, 1.05, () => person(k, C, { lean: 0.5, arms: [0.55, -0.35], skin: 0xc8b088, legs: [[0.35, -0.1], [0.2, -0.6]] }));
      const hx = 0.24, hy = 0.8; k.push(); k.translate(hx, hy + 0.12, 0); k.rotateZ(0.15); k.cyl(0, 0, 0, 0.36, 0.36, 0.03, 12, C); k.cyl(0, 0.03, 0, 0.19, 0.1, 0.32, 8, C); k.cyl(0, 0.04, 0, 0.2, 0.18, 0.07, 8, k.mat('cloth', glow, glow, 0.4)); k.tube([[0, 0.34, 0], [-0.1, 0.55, 0], [-0.3, 0.62, 0]], 0.1, C, 5, 0.01); k.pop();
      k.push(); k.translate(0, 0.6, 0); k.actor([{ swing: [0, 0, 1], amp: 0.12, speed: 3.1 }], () => { for (const q of [1, -1]) k.poly([[0.02, 0, 0.18 * q], [-0.1, -0.5, 0.2 * q], [-1.35, -0.55, 0.38 * q], [-1.15, -0.05, 0.1 * q]], C); k.poly([[0.02, 0, 0.18], [0.02, 0, -0.18], [-1.15, -0.05, -0.1], [-1.15, -0.05, 0.1]], C); }); k.pop();
      const cat = k.mat('matte', 0x0b0a10); k.sphere(-0.85, 0.2, 0, 0.15, cat, { ry: 0.17, n: 6, rows: 5 }); k.sphere(-0.72, 0.42, 0, 0.1, cat, { n: 6, rows: 5 }); for (const q of [1, -1]) { k.cone(-0.72, 0.48, 0.06 * q, 0.035, 0.1, 4, cat); k.glow(-0.63, 0.43, 0.05 * q, 0xc8ff5a, 0.13 * S); } k.tube([[-1, 0.15, 0], [-1.2, 0.35, 0], [-1.15, 0.6, 0]], 0.03, cat, 4);
      k.strut([1.25, 0.1, 0], [1.25, -0.2, 0], 0.012, wood, 3); k.sphere(1.25, -0.33, 0, 0.14, k.mat('glow', 0xff8a2a, 0xff8a2a, 0.35), { ry: 0.12, n: 7, rows: 5 }); k.glow(1.25, -0.33, 0.1, 0xff9a3a, 1.5 * S, 'candle'); k.light(1, 0.3, 1, 0xffa850, 1.5, 7 * S, 'candle'); for (let j = 0; j < 12; j++) k.glow(-2.1 - j * 0.45, r.range(-0.2, 0.2) - j * 0.03, r.range(-0.2, 0.2), j % 3 ? glow : 0xffffff, (0.55 - j * 0.03) * S, 'blink', 0.8);
    }); } });
}

const AIR = { not: ['undersea', 'crater'] };
export default [
  { id: 'birds', name: 'Night Swallows', size: [20, 8, 10], roles: ['mover', 'sky'], tags: { animal: 0.7, sky: 0.7, nature: 0.6, hope: 0.7, ocean: 0.3, harbor: 0.3, melancholy: 0.3, light: 0.2 }, ...AIR, build: birds },
  { id: 'geese', name: 'Wild Geese', size: [20, 6, 20], roles: ['mover', 'sky'], tags: { animal: 0.7, sky: 0.6, nature: 0.6, travel: 0.6, rural: 0.6, melancholy: 0.5, mountain: 0.3, hope: 0.3 }, ...AIR, build: geese },
  { id: 'owls', name: 'Silent Owls', size: [4, 2, 4], roles: ['mover', 'sky'], tags: { animal: 0.7, forest: 0.9, magic: 0.5, spooky: 0.5, snow: 0.3, winterholiday: 0.2, lonely: 0.2 }, not: ['undersea', 'crater', 'mirror', 'skyisles', 'street'], build: owls },
  { id: 'bats', name: 'Bat Swarm', size: [20, 8, 8], roles: ['mover', 'sky'], tags: { spooky: 1.2, dark: 0.7, gothic: 0.7, animal: 0.3, danger: 0.4 }, ...AIR, build: bats },
  { id: 'butterflies', name: 'Glowing Butterflies', size: [3, 3, 3], roles: ['mover'], tags: { flower: 0.9, magic: 0.8, nature: 0.7, dreamy: 0.6, animal: 0.4, romance: 0.4, childhood: 0.4, hope: 0.4, light: 0.3 }, not: ['undersea', 'crater', 'lavafield', 'floes'], build: butterflies },
  { id: 'dragon', name: 'Dragon', size: [40, 12, 14], roles: ['mover', 'sky'], tags: { fantasy: 1.1, epic: 0.8, eastern: 0.7, fire: 0.6, magic: 0.6, danger: 0.4, war: 0.3 }, not: ['undersea', 'crater', 'swamp'], build: dragon },
  { id: 'koi', name: 'Sky Koi', size: [5, 4, 4], roles: ['mover', 'sky'], tags: { eastern: 0.9, dreamy: 0.8, animal: 0.4, water: 0.5, underwater: 0.5, magic: 0.5, abstract: 0.3 }, ...only('undersea', 'skyisles', 'mirror', 'terraces', 'street', 'lake', 'forest'), build: koi },
  { id: 'ghost', name: 'Wandering Ghosts', size: [2, 3, 2], roles: ['mover'], tags: { spooky: 1.2, dark: 0.5, gothic: 0.6, melancholy: 0.3, lonely: 0.3, magic: 0.3 }, not: ['undersea', 'rooftops'], build: ghost },
  { id: 'angels', name: 'Night Angels', size: [8, 8, 8], roles: ['mover', 'sky'], tags: { sacred: 1, light: 0.8, hope: 0.7, dreamy: 0.5, romance: 0.4, sky: 0.4, melancholy: 0.3 }, ...AIR, build: angels },
  { id: 'witch', name: 'Broom Riders', size: [5, 3, 2], roles: ['mover', 'sky'], tags: { spooky: 0.9, magic: 0.9, fantasy: 0.6, childhood: 0.3, gothic: 0.3 }, ...AIR, build: witch },
];
