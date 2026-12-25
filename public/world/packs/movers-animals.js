// Herds on foot: horses, deer, wolves, elephants, camels and penguins.
import { TAU, HALF, tint, lit, world, walk, loft, twoTone, person, only, groundAt, inView, mixColor, shade } from './movers-kit.js';

// Four-legged body facing +x with its feet at y = 0. g: { w, A stride, knee, bob, pitch, ph:[fl,fr,bl,br], still }
function quad(k, s, g) {
  const { H, L, gy, gz, m, legM } = s, top = H + gy * 0.45, w = g.w || 0;
  const leg = (x, z, ph, hind) => {
    const R = s.leg, U = H * 0.5, D = H - U; k.push(); k.translate(x, H, z); if (g.still) k.rotateZ(hind ? -0.05 : 0.04);
    const lower = () => { loft(k, [[0, 0.04, 0, R[1]], [0, -D * 0.5, 0, R[2]], [0, -D * 0.88, 0, R[2]], [0.02, -D, 0, R[3] ?? R[2] * 1.25]], legM || m, 6); if (s.hoof) k.cyl(0.02, -D, 0, R[2] * 1.5, R[2] * 1.2, D * 0.1, 6, s.hoof); if (g.spark) k.glow(0, -D, 0, g.spark, 0.7, 'steady', 0.7); };
    const upper = () => { loft(k, [[0, gy * 0.4, 0, R[0] * 1.15, R[0] * 0.9], [0, 0, 0, R[0], R[0] * 0.8], [0, -U, 0, R[1]]], m, 6); k.push(); k.translate(0, -U, 0); if (g.still) lower(); else { const b = (g.knee ?? 0.9) * (hind ? 0.8 : 1); k.rotateZ(-b / 2); k.actor([{ swing: [0, 0, 1], amp: -b / 2, speed: w, phase: ph + HALF }], lower); } k.pop(); };
    if (g.still) upper(); else k.actor([{ swing: [0, 0, 1], amp: g.A * (hind ? 1 : 0.95), speed: w, phase: ph }], upper); k.pop();
  };
  const P = g.ph || [0, 0, 0, 0]; leg(L * 0.42, gz * 0.55, P[0], false); leg(L * 0.42, -gz * 0.55, P[1], false); leg(-L * 0.44, gz * 0.55, P[2], true); leg(-L * 0.44, -gz * 0.55, P[3], true);
  k.push(); k.translate(0, top, 0);
  k.actor(g.still ? [{ bob: [0, 0.012 * H, 0], speed: 1.3, phase: P[0] }] : [{ bob: [0, g.bob, 0], speed: g.once ? w : w * 2, phase: P[0] }, { swing: [0, 0, 1], amp: g.pitch, speed: w, phase: P[0] + 1 }], () => {
    loft(k, (s.body || [[-0.62, 0.05, 0.1, 0.1], [-0.55, 0.05, 0.75, 0.7], [-0.36, 0.06, 1, 1], [-0.1, -0.02, 0.95, 1], [0.15, 0, 0.98, 1.02], [0.38, 0.1, 1.02, 0.9], [0.52, 0.2, 0.7, 0.6], [0.6, 0.25, 0.1, 0.1]]).map(([x, y, a, b]) => [x * L, y * gy, 0, a * gy, b * gz]), m, 9);
    s.extra?.();
    k.push(); k.translate(L * 0.46, gy * 0.35, 0); k.rotateZ(g.neck || 0); k.actor([{ swing: [0, 0, 1], amp: g.still ? 0.07 : 0.09, speed: g.still ? 0.45 : w, phase: P[0] + 2.2 }], s.head); k.pop();
    k.push(); k.translate(-L * 0.58, gy * 0.35, 0); k.actor([{ swing: [0, 1, 0], amp: 0.3, speed: 1.6, phase: P[0] }, { swing: [0, 0, 1], amp: 0.12, speed: 2.1, phase: P[1] }], s.tail); k.pop();
  }); k.pop();
}
const GAIT = { walk: [HALF, HALF + Math.PI, 0, Math.PI], trot: [0, Math.PI, Math.PI, 0], gallop: [2.7, 3.4, 0, 0.6] };
const gaitOf = (r, name) => { const p = r() * TAU; return GAIT[name].map((v) => v + p); };
// Where the camera hangs high the herd runs further away, so it is drawn larger to stay a herd and not a row of dots.
const near = (z) => Math.min(2.2, Math.max(1.15, Math.abs(z) / 21));
// Group layout: walking herds in world space, or a resting group on the pad when used as scenery.
function herd(k, o, { groups, n, gap, v, zs, rest = 5, area = [7, 4], up = 1 }, fn) {
  const { r } = o;
  if (o.role === 'mid') { for (let i = 0; i < rest; i++) k.at((i - (rest - 1) / 2) * (area[0] * 2 / rest) + r.range(-1, 1), -0.05, r.range(-area[1], area[1]), r.range(-0.6, 0.6) + (r.chance(0.4) ? Math.PI : 0), up, () => fn(i, true)); return; }
  world(k, o, () => { const dir = r.sign(); for (let g = 0; g < groups; g++) { const m = r.int(n[0], n[1]); for (let i = 0; i < m; i++) { let z = zs[0] + (zs[1] - zs[0]) * (((i * 0.618) % 1) * 0.85 + r() * 0.15); z = inView(o, z, groundAt(o, 130, z)); const grow = near(z); walk(k, o, z, v * dir, (((g + 0.5) / groups + (i * gap * grow * -dir) / 380) % 1 + 1) % 1, () => k.at(0, 0, 0, 0, grow, () => fn(i, false, g))); } } });
}
const dreamy = (o) => o.layout === 'skyisles' || o.layout === 'mirror';
const HERD = only('valley', 'dunes', 'alpine', 'forest', 'mirror', 'skyisles', 'canyon');

function horses(k, o) {
  const { r } = o, v = r.range(8, 9.5), white = r.chance(0.35) || dreamy(o);
  herd(k, o, { groups: 3, n: [4, 6], gap: 3.3, v, zs: [-17, -27], area: [8, 3.4] }, (i, still) => {
    const c = tint(k, white ? r.pick([0xdfe3ec, 0xc4cad8, 0xeae4da]) : r.pick([0x6b3f28, 0x3a2620, 0x8a5a34, 0xb08a5c, 0x2a2428, 0xcfc8bf]), 0.1), hair = tint(k, white ? 0xf3f0ff : r.pick([0x1b1518, 0xd8c49a, 0x2b1a14]), 0.1), glow = dreamy(o) ? 0.4 : 0.05, m = twoTone(k, c, shade(c, 0.72)), mane = k.mat('cloth', hair, shade(hair, 0.8), glow, 0.35, 3), s = r.range(1.08, 1.28);
    k.at(0, 0, 0, 0, s, () => quad(k, { H: 1, L: 1.75, gy: 0.36, gz: 0.31, m, legM: k.mat('skin', shade(c, 0.6), c, 0), leg: [0.17, 0.08, 0.048, 0.07], hoof: k.mat('matte', 0x17141a),
      head: () => { loft(k, [[-0.2, -0.12, 0, 0.32, 0.22], [0.12, 0.2, 0, 0.23, 0.15], [0.42, 0.56, 0, 0.15, 0.11], [0.55, 0.72, 0, 0.1, 0.08]], m, 7); loft(k, [[0.42, 0.74, 0, 0.06, 0.07], [0.58, 0.72, 0, 0.14, 0.11], [0.8, 0.53, 0, 0.095, 0.08], [0.98, 0.36, 0, 0.08, 0.07], [1.04, 0.31, 0, 0.01]], m, 7); for (const q of [1, -1]) k.poly([[0.46, 0.8, 0.07 * q], [0.55, 0.82, 0.05 * q], [0.49, 1, 0.08 * q]], k.mat('matte', c)); k.sphere(0.64, 0.72, 0.1, 0.026, k.mat('matte', 0x050508), { n: 4, rows: 3 });
        for (let j = 0; j < 6; j++) { const t = j / 5, x = 0.46 - t * 0.62, y = 0.84 - t * 0.6; k.poly([[x, y, 0], [x - 0.12, y - 0.13, 0], [x - (still ? 0.16 : 0.46), y - (still ? 0.34 : 0.1), 0.1]], mane); } },
      tail: () => { for (const z of [-0.05, 0.05]) k.poly([[0.1, 0.06, z], [0.06, -0.06, z], [still ? -0.18 : -0.8, still ? -0.85 : -0.3, z * 2], [still ? -0.32 : -0.95, still ? -0.6 : -0.05, z * 2]], mane); } },
      still ? { still: true, neck: r.chance(0.6) ? -1.35 : 0, ph: gaitOf(r, 'walk') } : { w: v / (0.7 * s * 1.45), A: 0.72, knee: 1.35, bob: 0.1, once: true, pitch: 0.07, neck: -0.3, ph: gaitOf(r, 'gallop'), spark: dreamy(o) ? k.pal.accent2 : 0 }));
    if (i % 3 === 0) k.light(0, 3.4, 2.2, white ? k.pal.moon : k.pal.window, 0.9, 7);
  });
}

function deer(k, o) {
  const { r } = o, spirit = dreamy(o) || r.chance(0.35), gl = r.pick([k.pal.accent2, 0x9ff0ff, 0xc8ffd0]), v = 1.5;
  herd(k, o, { groups: 5, n: [2, 4], gap: 3, v, zs: o.layout === 'forest' ? [-11, -20] : [-15, -25], rest: 4, area: [6, 3], up: 1.35 }, (i, still) => {
    const stag = i === 0, c = tint(k, spirit ? 0xb8d4e0 : r.pick([0x8a5a36, 0x74492c, 0x9a6d44]), 0.12), m = twoTone(k, c, tint(k, 0xd9c8ae, 0.2), 'skin', spirit ? gl : 0xe8d8bc, spirit ? 0.35 : 0.08), s = stag ? 1.5 : r.range(1.05, 1.25), bone = spirit ? lit(k, gl, 0.1) : k.mat('wood', tint(k, 0xcbb48e, 0.1));
    k.at(0, 0, 0, 0, s, () => quad(k, { H: 0.78, L: 1.12, gy: 0.23, gz: 0.19, m, leg: [0.11, 0.05, 0.03, 0.035], hoof: k.mat('matte', 0x15131a),
      head: () => { loft(k, [[-0.08, -0.06, 0, 0.16, 0.12], [0.12, 0.2, 0, 0.11, 0.08], [0.24, 0.46, 0, 0.08, 0.065], [0.28, 0.56, 0, 0.06, 0.05]], m, 6); loft(k, [[0.2, 0.6, 0, 0.03], [0.3, 0.6, 0, 0.085, 0.075], [0.45, 0.52, 0, 0.055, 0.045], [0.55, 0.47, 0, 0.03]], m, 6); k.sphere(0.56, 0.475, 0, 0.025, k.mat('matte', 0x08070a), { n: 4, rows: 3 }); k.glow(0.36, 0.6, 0.08, spirit ? gl : 0xffe6b0, 0.2, 'steady', 0.7);
        for (const q of [1, -1]) { k.poly([[0.22, 0.62, 0.05 * q], [0.28, 0.66, 0.05 * q], [0.18, 0.76, 0.19 * q]], k.mat('matte', c)); if (stag) { const A = [[0.27, 0.66, 0.04 * q], [0.18, 0.86, 0.16 * q], [0.16, 1.08, 0.3 * q], [0.28, 1.28, 0.34 * q]]; k.tube(A, 0.022, bone, 4, 0.01); for (const [a, b] of [[A[1], [0.42, 0.94, 0.2 * q]], [A[2], [0.42, 1.16, 0.36 * q]], [A[2], [0.02, 1.22, 0.36 * q]], [A[1], [0.02, 0.98, 0.26 * q]]]) k.strut(a, b, 0.016, bone, 3); if (spirit) { k.glow(...A[3], gl, 0.5, 'breathe', 0.8); k.glow(...A[2], gl, 0.6, 'breathe', 0.5); } } } },
      tail: () => k.poly([[0.03, 0.05, 0.04], [0.03, 0.05, -0.04], [-0.13, -0.12, 0]], k.mat('matte', 0xe6e0d4)) },
      still ? { still: true, neck: !stag && r.chance(0.65) ? -1.5 : 0.1, ph: gaitOf(r, 'walk') } : { w: v / (0.42 * 0.78 * s), A: 0.4, knee: 0.8, bob: 0.015, pitch: 0.012, ph: gaitOf(r, 'walk') }));
    if (stag) k.light(0.6, 2.6, 1.6, spirit ? gl : k.pal.moon, 1, 7);
  });
}

function wolves(k, o) {
  const { r } = o, v = 4.4, eye = r.pick([0xffd24a, 0x9fffb0, 0x8fd8ff]), base = r.pick([0x5a5e6b, 0xc9ced8, 0x2b2c36, 0x6b5a4c]);
  herd(k, o, { groups: 4, n: [3, 5], gap: 2.4, v, zs: o.layout === 'forest' ? [-11, -18] : [-15, -23], rest: 4, area: [6, 2.6], up: 1.5 }, (i, still) => {
    const c = tint(k, mixColor(base, 0x9a9aa8, r() * 0.25), 0.12), m = twoTone(k, c, mixColor(c, 0xd8d4cc, 0.5)), fur = k.mat('matte', shade(c, 0.8)), howl = still && i === 0, s = r.range(1.3, 1.55);
    k.at(0, 0, 0, 0, s, () => quad(k, { H: 0.56, L: 0.98, gy: 0.18, gz: 0.14, m, leg: [0.1, 0.048, 0.032, 0.05],
      extra: () => { for (let j = 0; j < 4; j++) k.poly([[0.5 - j * 0.12, 0.14, 0.05], [0.36 - j * 0.12, 0.15, -0.05], [0.3 - j * 0.12, 0.25, 0]], fur); },
      head: () => { loft(k, [[-0.14, -0.05, 0, 0.18, 0.14], [0.08, 0.08, 0, 0.16, 0.13], [0.2, 0.17, 0, 0.12, 0.11]], m, 7); loft(k, [[0.1, 0.2, 0, 0.05], [0.22, 0.22, 0, 0.115, 0.105], [0.33, 0.17, 0, 0.065, 0.055], [0.48, 0.13, 0, 0.042, 0.035], [0.51, 0.13, 0, 0.01]], m, 7); k.sphere(0.5, 0.15, 0, 0.02, k.mat('matte', 0x07070a), { n: 4, rows: 3 }); for (const q of [1, -1]) { k.poly([[0.16, 0.29, 0.1 * q], [0.22, 0.32, 0.03 * q], [0.16, 0.45, 0.08 * q]], fur); k.glow(0.33, 0.25, 0.06 * q, eye, 0.17, 'steady', 1); } },
      tail: () => loft(k, [[0.05, 0.02, 0, 0.04], [-0.16, -0.08, 0, 0.075], [-0.38, still ? -0.3 : -0.12, 0, 0.065], [-0.52, still ? -0.44 : -0.13, 0, 0.01]], m, 6) },
      still ? { still: true, neck: howl ? 0.85 : 0, ph: gaitOf(r, 'walk') } : { w: v / (0.62 * 0.56 * s * 1.15), A: 0.6, knee: 0.95, bob: 0.025, pitch: 0.03, ph: gaitOf(r, 'trot') }));
    if (i === 0) k.light(0, 2.4, 1.7, k.pal.moon, 1.1, 7);
  });
}

function elephants(k, o) {
  const { r } = o, v = 1.35, pomp = r.chance(0.5), cl = r.pick([0xa8284a, 0x3a3a98, 0xc27a1e]);
  herd(k, o, { groups: 3, n: [3, 4], gap: 6.6, v, zs: [-22, -27], rest: 3, area: [8, 2] }, (i, still) => {
    const s = i === 1 ? 0.5 : r.range(0.88, 1.08), c = tint(k, r.pick([0x6c6a74, 0x5d6070, 0x776c6c]), 0.15), m = k.mat('skin', c, shade(c, 0.75), 0, 0, 1.6), ear = k.mat('skin', shade(c, 0.86), 0x9a7078, 0), ph = r() * 6;
    k.at(0, 0, 0, 0, s, () => quad(k, { H: 1.5, L: 2.5, gy: 0.95, gz: 0.82, m, leg: [0.4, 0.29, 0.25, 0.29], hoof: k.mat('matte', shade(c, 0.6)),
      body: [[-0.6, -0.1, 0.1, 0.1], [-0.55, 0, 0.7, 0.68], [-0.38, 0.08, 0.95, 0.95], [-0.05, 0.12, 1.02, 1], [0.25, 0.06, 0.95, 0.95], [0.45, 0.05, 0.78, 0.75], [0.56, 0.08, 0.1, 0.1]],
      extra: () => { if (!pomp || s < 0.7) return; const q = k.mat('cloth', cl, shade(cl, 0.75), 0.12, 0, 0.8), au = k.mat('gold', 0xd2a24c); loft(k, [[-0.75, 0.1, 0, 0.99, 0.87], [0.65, 0.1, 0, 0.98, 0.87]], q, 9); for (const x of [-0.75, 0.65]) loft(k, [[x - 0.05, 0.1, 0, 1, 0.89], [x + 0.05, 0.1, 0, 1, 0.89]], au, 9);
        k.box(-0.05, 1.02, 0, 1.4, 0.45, 1.1, au); for (const x of [-0.65, 0.55]) for (const z of [-0.5, 0.5]) k.strut([x, 1.4, z], [x, 2.3, z], 0.04, au, 3); k.cyl(-0.05, 2.3, 0, 1.15, 0.15, 0.6, 6, q); k.sphere(-0.05, 2.95, 0, 0.1, au, { n: 5, rows: 4 }); k.at(-0.05, 1.5, 0, 0, 1, () => person(k, k.mat('cloth', 0xe8d8b8, 0xd0b888, 0), { arms: [0.3, -0.1] })); for (const x of [-0.75, 0.68]) { k.sphere(x, 2.1, 0.55, 0.12, lit(k, 0xffb04a, 0.6), { n: 6, rows: 4 }); k.glow(x, 2.1, 0.6, 0xffa440, 1.3, 'candle', 0.9); } k.light(0, 1.6, 2, 0xffb35c, 1.6, 8, 'candle'); },
      head: () => { loft(k, [[-0.35, 0.05, 0, 0.62, 0.55], [0.15, 0.35, 0, 0.66, 0.55], [0.5, 0.42, 0, 0.6, 0.47], [0.75, 0.3, 0, 0.4, 0.34], [0.86, 0.15, 0, 0.1, 0.1]], m, 9); k.sphere(0.62, 0.42, 0.4, 0.05, k.mat('matte', 0x050507), { n: 5, rows: 4 }); k.glow(0.65, 0.45, 0.45, 0xffe7b8, 0.16);
        for (const q of [1, -1]) { k.tube([[0.72, -0.02, 0.24 * q], [1.05, -0.3, 0.3 * q], [1.4, -0.3, 0.27 * q], [1.6, -0.12, 0.22 * q]], 0.07, k.mat('matte', 0xe6dcc4), 5, 0.015); k.push(); k.translate(0.22, 0.55, 0.5 * q); k.actor([{ swing: [0, 1, 0], amp: 0.3 * q, speed: 1.5, phase: ph }], () => k.poly([[0, 0.2, 0], [-0.4, 0.3, 0.3 * q], [-0.8, -0.05, 0.38 * q], [-0.65, -0.65, 0.3 * q], [-0.25, -0.85, 0.12 * q], [0, -0.4, 0]], ear)); k.pop(); }
        const seg = (j) => { const R = [0.25, 0.19, 0.145, 0.11, 0.08], l = 0.5; k.actor([{ swing: [0, 0, 1], amp: 0.05 + j * 0.05, speed: 0.9, phase: ph - j * 0.7 }], () => { loft(k, [[0, 0.06, 0, R[j]], [j ? 0.02 : 0.12, -l, 0, R[j + 1]]], m, 7); if (j < 3) { k.push(); k.translate(j ? 0.02 : 0.12, -l, 0); k.rotateZ(j * 0.17); seg(j + 1); k.pop(); } }); };
        k.push(); k.translate(0.78, 0.2, 0); k.rotateZ(0.12); seg(0); k.pop(); },
      tail: () => { k.tube([[0.1, 0, 0], [-0.08, -0.5, 0], [-0.06, -1, 0]], 0.05, m, 4, 0.02); k.cone(-0.06, -1.25, 0, 0.07, 0.3, 4, k.mat('matte', 0x1a171c)); } },
      still ? { still: true, neck: 0, ph: gaitOf(r, 'walk') } : { w: v / (0.3 * 1.5 * s), A: 0.27, knee: 0.42, bob: 0.03, pitch: 0.012, ph: gaitOf(r, 'walk') }));
  });
}

function camels(k, o) {
  const { r } = o, v = 1.35;
  herd(k, o, { groups: 3, n: [5, 6], gap: 5.2, v, zs: [-24, -25.5], rest: 4, area: [8, 3] }, (i, still) => {
    const c = tint(k, r.pick([0xb08a5a, 0x9a7244, 0xc8a878]), 0.14), m = twoTone(k, c, shade(c, 0.75)), wool = k.mat('matte', shade(c, 0.7)), s = r.range(1.05, 1.2), rider = !still && i % 2 === 0, rug = r.pick([0x9c2c3a, 0x2c5a86, 0xb8772a, 0x5a3a7a]), cloth = k.mat('cloth', rug, mixColor(rug, 0xe8c878, 0.5), 0.1, 0, 3);
    k.at(0, 0, 0, 0, s, () => quad(k, { H: 1.25, L: 1.7, gy: 0.4, gz: 0.36, m, leg: [0.17, 0.085, 0.055, 0.1],
      body: [[-0.6, 0, 0.1, 0.1], [-0.52, 0, 0.7, 0.65], [-0.3, 0.1, 1, 0.95], [0, 0.1, 1.05, 1.05], [0.3, 0.05, 1, 1], [0.5, 0, 0.7, 0.6], [0.6, 0, 0.1, 0.1]],
      extra: () => { loft(k, [[-0.05, 0.2, 0, 0.35, 0.27], [-0.02, 0.6, 0, 0.24, 0.17], [0, 0.86, 0, 0.06, 0.05]], wool, 7); for (const q of [1, -1]) { k.poly([[-0.5, 0.42, 0.3 * q], [0.45, 0.42, 0.3 * q], [0.42, -0.25, 0.46 * q], [-0.48, -0.25, 0.46 * q]], cloth); k.blob(-0.05, -0.05, 0.55 * q, 0.28, k.mat('cloth', 0x8a6a48, 0x6a4c34, 0), { n: 6, rows: 4 }); }
        if (rider) k.at(0.02, 0.92, 0, 0, 1.05, () => { const rb = r.pick([0xd8d4cc, 0x2c3f6b, 0x7a2f3a]), M = k.mat('cloth', rb, shade(rb, 0.85), 0.04); person(k, M, { arms: [0.5, -0.2], lean: 0.05 }); loft(k, [[-0.02, 0.3, 0, 0.25, 0.27], [-0.02, -0.4, 0, 0.36, 0.42]], M, 7); k.sphere(0, 0.78, 0, 0.17, k.mat('cloth', shade(rb, 1.1)), { ry: 0.15, n: 6, rows: 4 }); });
        else { k.box(0, 0.75, 0, 0.7, 0.4, 0.7, k.mat('wood', tint(k, 0x7a5638))); }
        k.strut([0.35, 0.4, 0.3], [0.55, 1.35, 0.42], 0.025, k.mat('wood', 0x5a4030), 3); k.box(0.55, 1.1, 0.42, 0.17, 0.24, 0.17, lit(k, 0xffb350, 0.6)); k.glow(0.55, 1.22, 0.46, 0xffa440, 1.25, 'candle', 0.95); if (i % 2 === 0) k.light(0.6, 1.2, 1.2, 0xffab50, 1.5, 7, 'candle'); },
      head: () => { loft(k, [[-0.15, -0.05, 0, 0.22, 0.17], [0.2, -0.12, 0, 0.17, 0.13], [0.48, 0.1, 0, 0.13, 0.1], [0.62, 0.45, 0, 0.11, 0.09], [0.66, 0.72, 0, 0.09, 0.08]], m, 7); loft(k, [[0.56, 0.78, 0, 0.05], [0.7, 0.8, 0, 0.12, 0.1], [0.9, 0.73, 0, 0.09, 0.08], [1.06, 0.68, 0, 0.075, 0.07], [1.1, 0.66, 0, 0.01]], m, 7); k.sphere(0.76, 0.84, 0.09, 0.025, k.mat('matte', 0x050507), { n: 4, rows: 3 }); k.tube([[0.86, 0.8, 0.09], [0.6, 0.6, 0.12], [0.1, 0.35, 0.2]], 0.012, k.mat('cloth', rug), 3); for (let j = 0; j < 3; j++) k.poly([[0.62 - j * 0.08, 0.35 - j * 0.16, 0.1], [0.54 - j * 0.08, 0.3 - j * 0.16, 0.1], [0.56 - j * 0.08, 0.14 - j * 0.16, 0.12]], cloth); },
      tail: () => k.tube([[0.05, 0, 0], [-0.08, -0.3, 0], [-0.05, -0.6, 0]], 0.035, wool, 4, 0.02) },
      still ? { still: true, neck: 0, ph: gaitOf(r, 'walk') } : { w: v / (0.4 * 1.25 * s), A: 0.36, knee: 0.7, bob: 0.03, pitch: 0.025, ph: gaitOf(r, 'walk') }));
  });
}

function penguins(k, o) {
  const { r } = o, v = 0.55;
  if (o.role !== 'mid' && o.layout === 'floes') world(k, o, () => { // drift ice wide enough to walk on
    const z = inView(o, -17, o.level), ice = k.mat('snow', 0xc4d8ea), side = k.mat('snow', 0x7fa8c8); let last = 4.6;
    for (let x = -30; x < 292; x += 5) { const n = r.range(3.8, 5.6), F = z + last, G = z + n, y = o.level + 0.06; k.poly([[x, y, F], [x + 5, y, G], [x + 5, y, z - 6], [x, y, z - 6]], ice); k.poly([[x, y - 0.7, F - 0.15], [x + 5, y - 0.7, G - 0.15], [x + 5, y, G], [x, y, F]], side); last = n; }
  });
  herd(k, o, { groups: 7, n: [4, 6], gap: 1.1, v, zs: [-15, -19], rest: 9, area: [5, 3], up: 1.4 }, (i, still) => {
    const chick = r.chance(0.2), s = chick ? 0.75 : r.range(1.25, 1.55), back = k.mat('matte', chick ? tint(k, 0x7d8290, 0.1) : 0x161a28), front = k.mat('matte', chick ? 0xaab0bc : 0xdfe5ee), ph = r() * 6, w = 5;
    k.at(0, 0, 0, 0, s, () => { for (const q of [1, -1]) { k.push(); k.translate(0, 0.14, 0.09 * q); const foot = () => k.box(0.05, -0.14, 0, 0.2, 0.05, 0.1, k.mat('matte', 0xd88a30)); if (still) foot(); else k.actor([{ swing: [0, 0, 1], amp: 0.5, speed: w, phase: ph + (q > 0 ? 0 : Math.PI) }], foot); k.pop(); }
      k.actor(still ? [{ swing: [1, 0, 0], amp: 0.04, speed: 0.8, phase: ph }] : [{ swing: [1, 0, 0], amp: 0.14, speed: w, phase: ph }], () => { const a = (x) => [x, 0]; k.sphere(0, 0.46, 0, 0.21, back, { ry: 0.37, n: 9, rows: 7 }); k.sphere(0.055, 0.42, 0.02, 0.185, front, { ry: 0.32, rz: 0.17, n: 8, rows: 6 }); k.sphere(0.02, 0.87, 0, 0.125, back, { n: 7, rows: 5 }); k.box(0.17, 0.85, 0, 0.13, 0.035, 0.05, k.mat('matte', 0xe09a3a)); if (!chick) k.sphere(0.02, 0.8, 0.075, 0.075, k.mat('glow', 0xe8a838, 0xe8a838, 0), { n: 5, rows: 4 });
        for (const q of [1, -1]) { k.push(); k.translate(0, 0.66, 0.19 * q); k.actor([{ swing: [1, 0, 0], amp: 0.22 * q, speed: still ? 1.2 : w, phase: ph }], () => k.poly([[0.05, 0, 0], [-0.05, 0, 0], [-0.1, -0.38, 0.1 * q], [0, -0.36, 0.1 * q]], back)); k.pop(); } }); });
    if (i === 0) k.light(0, 2.4, 1.8, k.pal.moon, 0.9, 7);
  });
}

export default [
  { id: 'horses', name: 'Wild Horses', size: [18, 3, 9], roles: ['mover', 'mid'], tags: { animal: 1, rural: 0.7, hope: 0.5, roadtrip: 0.4, desert: 0.4, nature: 0.5, epic: 0.4, dreamy: 0.3 }, ...HERD, build: horses },
  { id: 'deer', name: 'Moonlit Deer', size: [13, 3, 9], roles: ['mover', 'mid'], tags: { animal: 0.9, forest: 1, nature: 0.6, magic: 0.5, winterholiday: 0.4, cozy: 0.3, snow: 0.3, dreamy: 0.3 }, ...only('forest', 'valley', 'alpine', 'mirror'), build: deer },
  { id: 'wolves', name: 'Wolf Pack', size: [12, 3, 7], roles: ['mover', 'mid'], tags: { animal: 0.8, forest: 0.7, danger: 0.7, spooky: 0.5, snow: 0.6, mountain: 0.5, lonely: 0.4, dark: 0.4 }, ...only('forest', 'valley', 'alpine', 'canyon'), build: wolves },
  { id: 'elephants', name: 'Elephant March', size: [20, 5, 7], roles: ['mover', 'mid'], tags: { animal: 0.9, eastern: 0.5, jungle: 0.8, epic: 0.4, desert: 0.3, carnival: 0.3, tropical: 0.4 }, ...only('valley', 'dunes', 'forest', 'mirror', 'canyon', 'skyisles'), build: elephants },
  { id: 'camels', name: 'Lantern Caravan', size: [20, 4, 8], roles: ['mover', 'mid'], tags: { desert: 1.2, animal: 0.6, travel: 0.8, eastern: 0.4, ancient: 0.4, lonely: 0.3 }, ...only('dunes', 'canyon', 'mirror'), build: camels },
  { id: 'penguins', name: 'Penguin Parade', size: [12, 2, 7], roles: ['mover', 'mid'], tags: { ice: 1, snow: 0.7, animal: 0.8, childhood: 0.5, winterholiday: 0.4, cozy: 0.2 }, ...only('floes', 'alpine'), build: penguins },
];
