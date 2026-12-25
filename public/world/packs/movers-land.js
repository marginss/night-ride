// Trains, trams, cars, bikes and cable cars.
import { TAU, HALF, tint, lit, world, route, glide, hull, pane, wheel, windows, person, beam, loft, keys, spanAt, spot, only, groundAt, mixColor, shade } from './movers-kit.js';

const COACH = [[1.3, 0.55], [1.5, 1], [1.5, 2.75], [1.15, 3.35], [0.4, 3.6], [-0.4, 3.6], [-1.15, 3.35], [-1.5, 2.75], [-1.5, 1], [-1.3, 0.55]];

function bogies(k, L, n = 2) {
  const d = k.mat('metal', 0x171a24), w = k.mat('metal', 0x3a4052);
  for (const s of [-1, 1]) { const x = s * (L / 2 - 2.9); k.box(x, 0.35, 0, 3, 0.5, 2.1, d); for (let i = 0; i < n; i++) wheel(k, x + (i - (n - 1) / 2) * 1.9, 0.44, 1, 0.44, 0.2, w, d, 8); }
}
function coach(k, r, { L, c, roof, band, win, n0 = 0, n1 = 0, style, doors = 2 }) {
  const body = k.mat(style === 'steel' ? 'metal' : 'matte', c), top = k.mat('metal', roof), dark = k.mat('matte', shade(c, 0.45));
  hull(k, COACH, [[-L / 2 + n0, 1, 1], [L / 2 - n1, 1, 1]], (i) => (i > 1 && i < 7 ? top : i === 9 ? dark : body), body);
  bogies(k, L); k.box(0, 0.5, 0, L - 9, 0.5, 2, k.mat('metal', 0x1b1f2b));
  const a = -L / 2 + n0 + 0.6, b = L / 2 - n1 - 0.6;
  pane(k, (a + b) / 2, 1.15, 1.512, b - a + 1, 0.16, band);
  if (style === 'double') { windows(k, r, a, b, 0.98, 1.515, 1.5, 0.62, 0.45, win, { people: 0.3 }); windows(k, r, a, b, 2, 1.515, 1.5, 0.68, 0.45, win); }
  else if (style === 'old') { windows(k, r, a + 0.3, b - 0.3, 1.62, 1.515, 1.05, 0.92, 0.55, win, { people: 0.45, e: 0.24 }); pane(k, (a + b) / 2, 1.45, 1.513, b - a + 0.8, 0.07, k.mat('gold', 0xc79a55)); pane(k, (a + b) / 2, 2.66, 1.513, b - a + 0.8, 0.07, k.mat('gold', 0xc79a55)); }
  else windows(k, r, a, b, 1.55, 1.515, 1.7, 0.95, 0.4, win, { people: 0.5 });
  for (let i = 0; i < doors; i++) { const x = doors === 1 ? 0 : a + 1 + (b - a - 2) * (i / (doors - 1)); pane(k, x, 0.75, 1.522, 1.2, 1.95, dark); pane(k, x, 1.6, 1.53, 0.8, 0.8, lit(k, win, 0.2)); k.glow(x, 2.85, 1.6, 0xff8a4a, 0.25, 'steady', 0.7); }
  for (let i = 0; i < 3; i++) k.box(-L / 3 + (i * L) / 3, 3.5, 0, 2, 0.28, 1.4, dark);
}
const spill = (k, x, c, p = 0.9) => { k.light(x, 1.6, 3.2, c, p, 11); k.glow(x, 1.9, 1.7, c, 3.4, 'steady', 0.16); };

function train(k, o) {
  const { r } = o;
  world(k, o, () => {
    const style = r.pick(['steel', 'double', 'old', 'bullet']), w = route(k, o, 'rail', { wire: style !== 'old' }), dir = r.sign(), N = style === 'bullet' ? 5 : r.int(4, 6), L = style === 'bullet' ? 21 : 19, len = N * (L + 0.7);
    const c = tint(k, style === 'old' ? r.pick([0x23406b, 0x5b2430, 0x244c40]) : style === 'double' ? r.pick([0xa33636, 0x2f6a78, 0xc08a35]) : 0xb9c2d2, 0.18), win = mixColor(k.pal.window, 0xfff0cc, 0.35), band = lit(k, k.pal.accent, 0.12);
    const v = dir * (style === 'bullet' ? 24 : style === 'old' ? 11 : 15);
    for (let g = 0; g < 2; g++) glide(k, { y: w.y, z: w.z, v, len, offset: 0.36 + g * 0.5 + r.range(0, 0.08) }, () => {
      const nose = style === 'bullet' ? 6.5 : 1.3;
      for (let i = 0; i < N; i++) k.at((i - (N - 1) / 2) * (L + 0.7), 0, 0, 0, 1, () => {
        const f = i === N - 1, b = i === 0; coach(k, r, { L, c, roof: shade(c, 0.6), band, win, style, n0: b ? nose : 0, n1: f ? nose : 0 });
        if (!f) k.box(L / 2 + 0.35, 0.9, 0, 0.8, 2.2, 2.2, k.mat('matte', 0x11131c));
        for (const s of [f && 1, b && -1]) if (s) {
          k.push(); k.translate(s * (L / 2 - nose), 0, 0); k.scale(s, 1, 1);
          const m = k.mat('metal', c), g2 = k.mat('metal', 0x10131d);
          if (style === 'bullet') { hull(k, COACH, [[0, 1, 1], [2, 0.98, 0.94], [3.8, 0.88, 0.76, 0.05], [5.4, 0.66, 0.5, 0.2], [6.4, 0.32, 0.28, 0.4]], (i, j) => (j === 1 && i > 2 && i < 6 ? g2 : m), m); }
          else { hull(k, COACH, [[0, 1, 1], [1, 0.96, 0.95], [1.3, 0.88, 0.86, 0.1]], m, m); k.box(1.18, 1.9, 0, 0.3, 0.95, 2.2, g2); k.box(1.25, 2.95, 0, 0.2, 0.3, 1.2, lit(k, 0xffc46a, 0.4)); }
          const hx = style === 'bullet' ? 5.6 : 1.45;
          for (const q of [-0.8, 0.8]) { const zz = style === 'bullet' ? q * 0.6 : q; k.box(hx, 1.2, zz, 0.16, 0.24, 0.34, lit(k, s === 1 ? 0xfff2d0 : 0xff3a30, 0.7)); k.glow(hx + 0.2, 1.3, zz, s === 1 ? 0xffedc4 : 0xff3a30, s === 1 ? 1.6 : 1, 'steady', 0.8); }
          if (s === 1) { beam(k, hx, 1.35, 0.5, 26, 0xffedc4, 0.34); k.light(hx + 5, 1.2, 0.5, 0xffe2ae, 1.6, 15); }
          k.pop();
        }
        if (i % 2) spill(k, 0, win);
        if (style !== 'old' && (i === 1 || i === N - 2)) { const p = k.mat('metal', 0x5b6274); k.strut([0, 3.6, 0], [1.1, 4.5, 0], 0.06, p); k.strut([1.1, 4.5, 0], [0, 5.35, 0], 0.05, p); k.box(0, 5.36, 0, 0.3, 0.06, 1.7, p); k.glow(0, 5.5, 0, 0x9fd8ff, 1.5, 'strobe', 0.5); }
      });
    });
  });
}

function steamtrain(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'rail'), dir = r.sign(), v = r.range(8, 10.5), N = r.int(4, 6), CL = 13.5, len = N * (CL + 0.8) + 22, front = len / 2, win = mixColor(k.pal.window, 0xffb860, 0.4);
    const paint = tint(k, r.pick([0x2c3a35, 0x2b2f45, 0x4b1f24, 0x23262e]), 0.1), red = tint(k, 0xa3342f, 0.15), cc = tint(k, r.pick([0x5e2a2a, 0x2c4a3c, 0x6a4a2a, 0x2f3f66]), 0.15);
    for (let g = 0; g < 2; g++) glide(k, { y: w.y, z: w.z, v: dir * v, len: len + 20, offset: r.range(0.38, 0.46) + g * 0.5 }, () => {
      const iron = k.mat('metal', paint), dark = k.mat('metal', 0x14161d), brass = k.mat('gold', 0xc89a4c), rm = k.mat('metal', red);
      k.at(front - 6, 0, 0, 0, 1, () => {
        k.box(-0.6, 1.15, 0, 11, 0.45, 2.2, rm);
        k.push(); k.translate(-2.6, 2.75, 0); k.rotateZ(-HALF); k.cyl(0, 0, 0, 1.08, 1.02, 6.4, 14, iron); k.cyl(0, 6.4, 0, 1.08, 1.08, 0.9, 14, dark); k.cyl(0, 7.3, 0, 0.95, 0.5, 0.18, 12, iron); for (const y of [1.2, 3, 4.8]) k.cyl(0, y, 0, 1.12, 1.12, 0.14, 14, brass); k.pop();
        k.cyl(4.1, 3.7, 0, 0.36, 0.34, 0.9, 10, dark); k.cyl(4.1, 4.6, 0, 0.36, 0.62, 0.45, 10, dark); k.cyl(4.1, 5.05, 0, 0.5, 0.5, 0.04, 10, lit(k, 0xff7a2a, 0.3));
        k.dome(1.6, 3.65, 0, 0.55, brass, { n: 10 }); k.dome(-0.6, 3.65, 0, 0.48, iron, { n: 10 }); k.cyl(-1.9, 3.7, 0, 0.12, 0.12, 0.6, 6, brass);
        k.box(-3.9, 1.6, 0, 2.8, 1.5, 2.9, iron); for (const s of [-1.35, 1.35]) { k.box(-5.1, 3.1, s, 0.3, 1.2, 0.14, iron); k.box(-2.65, 3.1, s, 0.3, 1.2, 0.14, iron); } k.box(-3.9, 3.1, -1.3, 2.7, 1.2, 0.1, lit(k, 0xff9440, 0.12)); k.box(-3.9, 4.25, 0, 3.6, 0.2, 3.3, dark);
        k.at(-3.9, 2.7, 0.7, 0, 1, () => person(k, k.mat('cloth', 0x232a3f), { hat: dark, arms: [0.6, 0] }));
        k.lamp(-3.4, 2.7, 0.4, 0xff8436, 1.7, 9, 'candle');
        k.poly([[5.2, 1.3, 1.1], [6.5, 0.35, 0], [5.2, 0.35, 1.2]], rm); k.poly([[5.2, 1.3, -1.1], [6.5, 0.35, 0], [5.2, 0.35, -1.2]], rm); k.poly([[5.2, 1.3, 1.1], [5.2, 1.3, -1.1], [6.5, 0.35, 0]], rm);
        k.cyl(4.75, 3.9, 0, 0.26, 0.26, 0.5, 8, brass); k.box(5, 4, 0, 0.1, 0.34, 0.34, lit(k, 0xfff0c4, 0.9)); k.glow(5.2, 4.15, 0, 0xffe6ae, 2.6); beam(k, 5.1, 4.15, 0, 32, 0xffe3a8, 0.42); k.light(11, 1.5, 0, 0xffdca0, 1.8, 16);
        const R = 0.92, sp = -v / R, steel = k.mat('metal', 0xb5bccb);
        for (const s of [1.12, -1.12]) {
          for (const x of [-2.2, -0.1, 2]) k.push().translate(x, R, s) && k.actor([{ spin: [0, 0, 1], speed: sp }], () => { k.ring(0, 0, 0, R - 0.07, 0.08, rm, 14); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.strut([0, 0, 0], [Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0], 0.05, rm, 3); } k.box(0.3, -0.25, 0, 0.55, 0.5, 0.1, rm); }) && k.pop();
          k.push(); k.translate(-0.1, R, s * 1.12); k.actor([{ bob: [0.42, 0, 0], speed: sp, phase: HALF }, { bob: [0, 0.42, 0], speed: sp }], () => { k.box(0, -0.09, 0, 4.7, 0.18, 0.1, steel); }); k.pop();
          k.push(); k.translate(3, R + 0.05, s * 1.18); k.actor([{ bob: [0.42, 0, 0], speed: sp, phase: HALF }], () => k.box(-0.4, -0.06, 0, 2.2, 0.12, 0.09, steel)); k.pop(); k.box(4.3, R - 0.35, s, 1.4, 0.8, 0.5, iron); wheel(k, 4.6, 0.45, s, 0.45, 0.14, dark, rm);
        }
        // rolling smoke, lit from the fire below
        const T = 4.6, P = 22;
        for (let i = 0; i < P; i++) {
          const f = i / P, big = r.range(0.75, 1.2), drift = r.range(0.75, 1), rise = r.range(4, 6.4), c = mixColor(0xd9d4d8, k.pal.mid, 0.45);
          k.push(); k.translate(4.1, 5.1, 0);
          k.actor([keys([[T * 0.12, 0, 0, 0], [T * 0.28, -v * T * 0.05, 1.7, 0], [T * 0.6, -v * T * 0.28 * drift, rise * 0.62, r.range(-0.6, 0.4)], [0, -v * T * drift, rise * 1.15, r.range(-1.6, 0.6)]], f), { pulse: 0.92, speed: TAU / T, phase: f * TAU - HALF }], () => { for (let j = 0; j < 4; j++) { const q = j ? big * r.range(0.45, 0.7) : big * 0.6, x = j ? r.range(-0.9, 0.9) * big : 0, y = j ? r.range(-0.35, 0.5) * big : 0; if (j < 2) k.sphere(x, y, 0, q, k.mat('glow', shade(c, 0.62), c, 0), { n: 9, rows: 6 }); k.sphere(x, y, 0.1, q * 1.4, k.mat('holo', shade(c, 1.05), shade(c, 0.85), 0), { n: 9, rows: 6 }); } if (i % 3 === 0) k.glow(0, -0.4, 0.5, 0xff7a2c, 1.5, 'candle', 0.24); });
          k.pop();
        }
        for (const s of [1.3, -1.3]) k.push().translate(4.6, 0.7, s) && k.actor([{ drift: [-3.5, 0.5, s * 1.4], span: 4, offset: r() }, { pulse: 0.8, speed: 5.5 }], () => k.blob(0, 0, 0, 0.55, k.mat('snow', 0xc9ccd8), { n: 6, rows: 4 })) && k.pop();
      });
      k.at(front - 16.3, 0, 0, 0, 1, () => { k.box(0, 1.05, 0, 6.6, 2.1, 2.7, iron); for (let i = 0; i < 5; i++) k.blob(-2 + i, 3.1, 0, 0.9, k.mat('rock', 0x16151b), { n: 6, rows: 4, ry: 0.5 }); pane(k, 0, 1.7, 1.37, 5.4, 0.1, brass); bogies(k, 9); });
      for (let i = 0; i < N; i++) k.at(front - 21 - CL / 2 - i * (CL + 0.8), 0, 0, 0, 1, () => { coach(k, r, { L: CL, c: cc, roof: shade(cc, 0.5), band: k.mat('gold', 0xb98a48), win, style: 'old', doors: 0 }); k.box(0, 3.55, 0, CL - 1.5, 0.35, 1.1, k.mat('metal', shade(cc, 0.6))); if (i % 2 === 0) spill(k, 0, win, 1.1); if (i === N - 1) for (const s of [-0.9, 0.9]) k.glow(-CL / 2 - 0.2, 1.4, s, 0xff3a2a, 1.3); });
    });
  });
}

function subway(k, o) {
  const { r } = o;
  world(k, o, () => {
    let w = route(k, o, 'rail', o.layout === 'street' ? { z: -40 } : {});
    if (o.layout === 'street') { // steel elevated line over the far pavement
      const z = -20.6, y = 6.6, st = k.mat('metal', tint(k, r.pick([0x355a52, 0x59606f, 0x6b3b36]), 0.2)), wood = k.mat('wood', tint(k, 0x4a3f3a));
      for (const s of [-1.7, 1.7]) k.box(130, y - 1, z + s, 392, 0.9, 0.24, st); k.box(130, y - 0.12, z, 392, 0.12, 4.4, wood);
      for (const s of [-0.72, 0.72]) k.box(130, y, z + s, 392, 0.13, 0.1, k.mat('metal', 0x9aa2b6));
      for (let x = -62; x < 326; x += 12) { for (const s of [-2, 2]) k.box(x, 0, z + s, 0.42, y - 1, 0.42, st); k.box(x, y - 1.35, z, 0.4, 0.4, 4.4, st); for (const q of [-1, 1]) k.strut([x, y - 2.6, z + 2], [x + q * 1.9, y - 1, z + 2], 0.12, st); k.box(x + 6, y, z + 2.1, 0.08, 1, 0.08, st); if ((x + 62) % 36 === 0) k.lamp(x + 6, y - 1.5, z + 1.6, k.pal.window, 0.7, 9); }
      k.box(130, y + 0.95, z + 2.1, 392, 0.07, 0.07, st); w = { y: y + 0.13, z };
    }
    const N = r.int(4, 6), L = 15, len = N * (L + 0.5), c = tint(k, 0xa9b1c0, 0.14), stripe = r.pick([k.pal.accent, k.pal.accent2, 0xf2b632]), win = r.pick([0xe9f4ff, 0xfff0d0]), sign = r.pick([0xff8b2a, 0x7dff8c, 0xffd23a]);
    for (let g = 0; g < 2; g++) glide(k, { y: w.y, z: w.z, v: (o.lane ? -1 : 1) * 13, len, offset: 0.4 + g * 0.5 + r.range(0, 0.07) }, () => { for (let i = 0; i < N; i++) k.at((i - (N - 1) / 2) * (L + 0.5), 0, 0, 0, 1, () => {
      coach(k, r, { L, c, roof: shade(c, 0.7), band: lit(k, stripe, 0.16), win, style: 'steel', doors: 4 });
      for (let j = 0; j < 5; j++) pane(k, 0, 0.72 + j * 0.09, 1.51, L - 1.6, 0.03, k.mat('metal', shade(c, 0.6)));
      pane(k, 0, 2.62, 1.53, 2.6, 0.34, k.mat('matte', 0x0a0b10)); for (let j = 0; j < 9; j++) if (r.chance(0.8)) pane(k, -1.05 + j * 0.26, 2.68, 1.54, 0.16, 0.22, lit(k, sign, 0.4));
      if (r.chance(0.4)) for (let j = 0; j < 7; j++) k.poly([[-5 + j * 0.7, 0.8, 1.52], [-4.5 + j * 0.7, 0.75 + r() * 0.2, 1.52], [-4.3 + j * 0.7, 1.4 + r() * 0.3, 1.52], [-4.9 + j * 0.7, 1.35, 1.52]], k.mat('matte', tint(k, r.pick([k.pal.accent, k.pal.accent2, 0x46c4b0, 0xe95a8a]), 0.35)));
      if (i === N - 1) { k.box(L / 2 + 0.02, 1.7, 0, 0.1, 1, 2.2, lit(k, win, 0.1)); for (const q of [-0.9, 0.9]) k.glow(L / 2 + 0.2, 1.1, q, 0xfff0cc, 1.4); beam(k, L / 2, 1.2, 0, 20); }
      if (!i) for (const q of [-0.9, 0.9]) k.glow(-L / 2 - 0.2, 1.1, q, 0xff3328, 1.1);
      if (i % 2) spill(k, 0, win); if (i % 3 === 1) k.glow(2, 0.3, 1.2, 0xa8dcff, 2.4, 'strobe', 0.7);
    }); });
  });
}

function nighttram(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'rail', { wire: true }), modern = r.chance(0.5), c = tint(k, r.pick([0xd8b04a, 0xa83a35, 0x3f7f68, 0x3d5f96]), 0.12), cream = tint(k, 0xd9ccb0, 0.15), win = mixColor(k.pal.window, 0xffd79a, 0.4), v = 6.5, n = 3;
    for (let g = 0; g < n; g++) glide(k, { y: w.y, z: w.z, v: (o.lane ? -1 : 1) * v, len: 34, offset: 0.46 + g / n + r.range(-0.05, 0.05) }, () => {
      const secs = modern ? 3 : r.int(1, 2), L = modern ? 8.6 : 10.5;
      for (let i = 0; i < secs; i++) k.at((i - (secs - 1) / 2) * (L + 0.6), -0.1, 0, 0, 1, () => {
        const low = k.mat('metal', c), up = k.mat('matte', modern ? c : cream), rf = k.mat('metal', shade(c, 0.6)), end = 0.7;
        hull(k, COACH, [[-L / 2, 0.8, 0.94, 0.05], [-L / 2 + end, 0.92, 1], [L / 2 - end, 0.92, 1], [L / 2, 0.8, 0.94, 0.05]], (q) => (q > 1 && q < 7 ? rf : low), low);
        pane(k, 0, 1.45, 1.386, L - 1.6, 1.25, up); windows(k, r, -L / 2 + 0.9, L / 2 - 0.9, 1.55, 1.395, modern ? 1.6 : 0.95, 1.05, modern ? 0.25 : 0.32, win, { people: 0.55, e: 0.26 }); pane(k, 0, 1.2, 1.392, L - 1.4, 0.1, k.mat('gold', 0xd2a659));
        k.box(0, 3.55, 0, L * 0.5, 0.3, 1.2, rf); k.box(0, 0.16, 0, L * 0.86, 0.6, 2.5, k.mat('matte', 0x14161f)); for (const x of [-1, 1]) wheel(k, x * L * 0.3, 0.42, 1, 0.42, 0.2, k.mat('metal', 0x2a2f3d));
        pane(k, 0, 2.86, 1.33, 2.2, 0.32, lit(k, 0xffb03a, 0.35)); spill(k, 0, win, 1.1);
        if (i === secs - 1) { k.box(L / 2 - 0.02, 1.6, 0, 0.1, 1.15, 1.9, lit(k, win, 0.1)); k.glow(L / 2 + 0.15, 1.1, 0, 0xfff0c8, 1.9); beam(k, L / 2, 1.15, 0, 14); }
        if (!i) { k.glow(-L / 2 - 0.1, 1.1, 0.7, 0xff382a, 1); const p = k.mat('metal', 0x5b6274); k.strut([0, 3.7, 0], [1.2, 4.7, 0], 0.05, p); k.strut([1.2, 4.7, 0], [0.1, 5.6, 0], 0.05, p); k.box(0.1, 5.62, 0, 0.25, 0.05, 1.6, p); k.glow(0.1, 5.75, 0, 0xa6dcff, 1.8, 'strobe', 0.8); }
        if (!modern) for (let j = 0; j < 9; j++) k.glow(-L / 2 + 0.8 + j * (L - 1.6) / 8, 3.38, 1.1, r.pick([0xffc46a, k.pal.accent, k.pal.accent2]), 0.34, 'steady', 0.9);
      });
    });
  });
}

const CARS = {
  sedan: { L: 4.6, w: 1.85, b: [[-2.15, 0.32], [2.15, 0.32], [2.3, 0.6], [2.1, 0.82], [0.95, 0.98], [-1.8, 1.02], [-2.28, 0.9]], c: [[-1.75, 0.98], [1.1, 0.94], [0.35, 1.46], [-1.05, 1.48]] },
  sports: { L: 4.5, w: 1.95, b: [[-2.1, 0.22], [2.15, 0.2], [2.35, 0.42], [1.5, 0.72], [0.5, 0.84], [-1.6, 0.98], [-2.25, 0.86]], c: [[-1.5, 0.86], [0.9, 0.78], [-0.1, 1.2], [-0.7, 1.22]] },
  suv: { L: 4.8, w: 2, b: [[-2.3, 0.4], [2.25, 0.4], [2.35, 0.8], [2.2, 1.12], [1.2, 1.2], [-2.25, 1.2]], c: [[-2.2, 1.18], [1.35, 1.18], [0.75, 1.82], [-2.05, 1.86]] },
  pickup: { L: 5.2, w: 2, b: [[-2.6, 0.45], [2.5, 0.45], [2.6, 0.85], [2.4, 1.12], [1.3, 1.18], [-2.6, 1.18]], c: [[-0.7, 1.16], [1.4, 1.16], [0.8, 1.8], [-0.6, 1.82]] },
  retro: { L: 5.4, w: 2, b: [[-2.6, 0.35], [2.55, 0.35], [2.7, 0.7], [2.5, 0.95], [0.8, 1], [-1.6, 1.02], [-2.75, 1.16]], c: [[-1.5, 0.98], [0.9, 0.96], [0.4, 1.46], [-0.95, 1.48]] },
  van: { L: 5.6, w: 2.1, b: [[-2.7, 0.4], [2.6, 0.4], [2.75, 0.9], [2.2, 1.4], [1.4, 2.3], [-2.6, 2.35]], c: null },
};
function car(k, r, type, c, { neon, taxi, ray = true, spin = 0 } = {}) {
  const s = CARS[type], paint = k.mat('metal', c), glass = k.mat('glass', 0x10141f, k.pal.window, r.range(0.05, 0.3)), dark = k.mat('matte', 0x0e1017), chrome = k.mat('metal', 0xaab2c4), W = s.w / 2;
  k.extrude(s.b, -W, W, paint); if (s.c) { k.extrude(s.c, -W * 0.82, W * 0.82, glass, glass); const t = s.c; k.box((t[2][0] + t[3][0]) / 2, t[2][1], 0, t[2][0] - t[3][0] + 0.12, 0.06, W * 1.66, paint); const mx = (t[0][0] + t[1][0]) / 2 - 0.1; k.strut([mx, t[0][1], W * 0.84], [mx - 0.05, t[2][1], W * 0.83], 0.05, paint, 3); }
  else { pane(k, 1.45, 1.35, W + 0.01, 0.9, 0.6, glass); pane(k, -1, 1, W + 0.01, 2.6, 0.7, lit(k, k.pal.accent, 0.05)); }
  pane(k, 0, 0.34, W + 0.012, s.L * 0.8, 0.09, chrome); pane(k, -0.15, 0.4, W + 0.012, 0.03, 0.55, dark);
  const R = type === 'suv' || type === 'pickup' ? 0.42 : 0.35;
  for (const x of [-s.L * 0.3, s.L * 0.3]) for (const z of [-1, 1]) wheel(k, x, R, z * (W - 0.06), R, 0.24, dark, chrome, 9);
  const nx = s.L / 2 - 0.02, hy = s.b[2][1] + 0.02;
  for (const z of [-0.62, 0.62]) { k.box(nx - 0.12, hy - 0.1, z, 0.22, 0.14, 0.4, lit(k, 0xfff2d6, 0.7)); k.box(-s.L / 2 + 0.03, hy + 0.02, z, 0.18, 0.12, 0.5, lit(k, 0xff2a22, 0.6)); }
  k.glow(nx + 0.1, hy, 0.66, 0xffecc6, 1.3, 'steady', 0.75); k.glow(-s.L / 2 - 0.05, hy + 0.05, 0.7, 0xff2a22, 1.1, 'steady', 0.85); if (ray) beam(k, nx, hy, 0.5, type === 'sports' ? 17 : 12, 0xffecc6, 0.3);
  if (taxi) { k.box(-0.3, s.c[2][1] + 0.05, 0, 0.3, 0.22, 0.7, lit(k, 0xffd25a, 0.6)); k.glow(-0.3, s.c[2][1] + 0.2, 0, 0xffc83a, 0.7); }
  if (neon) { k.box(0, 0.13, W - 0.04, s.L * 0.66, 0.05, 0.06, lit(k, neon, 0.9)); k.poly([[-2.4, 0.03, 1.7], [2.4, 0.03, 1.7], [2.2, 0.03, -1], [-2.2, 0.03, -1]], lit(k, shade(neon, 0.28), 0)); k.light(0, 0.3, 1.5, neon, 0.9, 6); for (const x of [-1.2, 0, 1.2]) k.glow(x, 0.15, 1.1, neon, 1.1, 'steady', 0.32); }
}
const BODY = [0x8d1f2b, 0x20345c, 0xc9ccd6, 0x1c1e27, 0x3c5a4c, 0x6d3a6a, 0xb8772c, 0x57606f, 0x2f7f8c];

function sportscar(k, o) {
  const { r } = o, big = o.lead === undefined ? 1.12 : o.lead ? 1.75 : 1.5;
  world(k, o, () => {
    const w = route(k, o, 'road'), n = o.lead ? 9 : r.int(4, 6), dir = r.sign(), v = o.lead === undefined ? r.range(17, 22) : r.range(11, 14);
    for (let i = 0; i < n; i++) glide(k, { y: w.y, z: w.z + (i % 2 ? 1.9 : -1.7) * big / 1.12, v: dir * (i % 2 ? v : v * 0.94), len: 30, offset: 0.48 + i / n + r.range(-0.04, 0.04), extra: [{ bob: [0, 0, 0.25], speed: 0.5, phase: r() * 6 }, { swing: [0, 0, 1], amp: 0.006, speed: 9 }] }, () => {
      const neon = r.pick([k.pal.accent, k.pal.accent2, 0x36e0ff, 0xff3f9a]), c = tint(k, r.pick([0xb51d2c, 0xe0a020, 0x23252e, 0x3158b8, 0xd8dce6, 0x7a2fb0]), 0.1);
      k.at(0, 0, 0, 0, big, () => { car(k, r, 'sports', c, { neon }); const d = k.mat('metal', 0x14161f); for (const z of [-0.7, 0.7]) k.box(-2, 1, z, 0.1, 0.24, 0.06, d); k.box(-2.1, 1.22, 0, 0.42, 0.05, 1.8, d); pane(k, -0.4, 0.56, 0.99, 1.3, 0.05, lit(k, neon, 0.35)); for (const z of [-0.3, 0.3]) k.glow(-2.4, 0.34, z, 0x7fb8ff, 0.8, 'faulty', 0.7);
        for (const s of [0, 1]) k.poly([[-2.3, 0.78 - s * 0.12, 0.7 - s * 1.3], [-2.3, 0.84 - s * 0.12, 0.7 - s * 1.3], [-6.5 - r() * 3, 0.8, 0.7 - s * 1.3]], lit(k, 0xa01818, 0)); });
    });
  });
}

function carconvoy(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'road'), n = r.int(9, 13);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) if (r.chance(0.88)) glide(k, { y: w.y, z: w.z + s * 1.95, v: s * (s > 0 ? 9.5 : 12), offset: (i + r.range(-0.25, 0.25)) / n, len: 10 }, () => {
      const t = r.pick(['sedan', 'sedan', 'suv', 'pickup', 'retro', 'van', 'sports', 'sedan']), taxi = t === 'sedan' && r.chance(0.35) && (!k.region || k.region === 'america'); car(k, r, t, tint(k, taxi ? 0xd29a22 : r.pick(BODY), 0.15), { taxi, ray: i % 2 === 0 });
      if (t === 'pickup' && r.chance(0.7)) for (let j = 0; j < 4; j++) k.blob(-1.9 + j * 0.35, 1.35, r.range(-0.4, 0.4), 0.4, k.mat('wood', tint(k, 0x8a6a45)), { n: 5, rows: 4 });
      if (i % 3 === 0) k.light(5, 0.7, 0, 0xffe6bc, 1, 8);
    });
  });
}

function bus(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'road'), half = r.chance(0.5), two = k.region ? k.region === 'britain' : half, n = 3, dir = r.sign(), win = mixColor(k.pal.window, 0xfff0c8, 0.5);
    for (let g = 0; g < n; g++) glide(k, { y: w.y, z: w.z + 1.7, v: dir * 8, len: 14, offset: 0.48 + g / n + r.range(-0.05, 0.05), extra: [{ swing: [1, 0, 0], amp: 0.008, speed: 2.1 }] }, () => {
      const L = r.range(10.5, 12), H = two ? 4.3 : 3, c = tint(k, two && k.region ? 0xb8242c : r.pick([0xa82a2a, 0x2f5f8f, 0xc58a2c, 0x3d7a5c]), 0.12), m = k.mat('metal', c), d = k.mat('matte', 0x10121a), rf = k.mat('matte', mixColor(c, 0xffffff, 0.35));
      const P = [[1.2, 0.35], [1.27, 0.7], [1.25, H - 0.35], [1, H], [-1, H], [-1.25, H - 0.35], [-1.27, 0.7], [-1.2, 0.35]];
      hull(k, P, [[-L / 2, 0.97, 1], [L / 2 - 0.25, 1, 1], [L / 2, 0.95, 0.98]], (i) => (i > 1 && i < 5 ? rf : m), m);
      for (const y of two ? [1.35, 2.95] : [1.4]) { pane(k, -0.2, y - 0.1, 1.272, L - 0.8, 1.1, d); windows(k, r, -L / 2 + 0.4, L / 2 - 0.8, y, 1.28, 1.35, 0.9, 0.14, win, { people: 0.6, e: 0.24, on: 1 }); }
      for (const x of [L / 2 - 1, 0.4]) { pane(k, x, 0.45, 1.285, 1.1, 1.9, d); pane(k, x, 0.75, 1.29, 0.9, 1.5, lit(k, win, 0.05)); }
      pane(k, -L * 0.2, two ? 2.42 : 0.72, 1.29, L * 0.42, two ? 0.42 : 0.5, k.mat('screen', k.pal.accent, k.pal.accent2, 0.35)); k.box(L / 2 + 0.01, 1.3, 0, 0.06, 1.2, 2.1, lit(k, win, 0.02)); k.box(L / 2 + 0.02, H - 0.55, 0, 0.1, 0.35, 1.7, lit(k, 0xffa93a, 0.5)); pane(k, L * 0.28, H - 0.42, 1.285, 1.7, 0.3, lit(k, 0xffa93a, 0.5));
      for (const x of [-L * 0.3, L * 0.27]) for (const z of [-1.16, 1.16]) wheel(k, x, 0.48, z, 0.48, 0.34, d, k.mat('metal', 0x8d95a8), 10);
      for (const z of [-0.9, 0.9]) { k.glow(L / 2 + 0.1, 0.85, z, 0xfff0ce, 1.6); k.glow(-L / 2 - 0.05, 0.95, z, 0xff2f24, 1.2); } beam(k, L / 2, 0.9, 0.6, 14); k.light(L / 2 + 4, 0.7, 0.5, 0xffe9c0, 1.1, 10); spill(k, 0, win, 1.1);
    });
  });
}

function motorbikes(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'road', { z: o.layout === 'street' || o.layout === 'rooftops' ? undefined : -21 }), big = o.lead === undefined ? 1.18 : o.lead ? 2 : 1.7, packs = o.lead ? 6 : 3, n = r.int(3, 5), dir = r.sign(), v = r.range(12, 15) * (o.lead === undefined ? 1 : 0.7), chop = r.chance(0.45);
    for (let g = 0; g < packs; g++) for (let i = 0; i < n; i++) glide(k, { y: w.y, z: w.z + ((i * 1.7) % 4.4) - 2, v: dir * v, len: 60, offset: 0.5 + g / packs + (i * r.range(4.4, 6) * big / 1.18 - n * 2.5) / 420, extra: [{ bob: [0.7, 0, 0.12], speed: r.range(0.3, 0.6), phase: r() * 6 }, { swing: [1, 0, 0], amp: 0.05, speed: r.range(0.5, 0.9), phase: r() * 6 }] }, () => k.at(0, 0, 0, 0, big, () => {
      const c = tint(k, r.pick(BODY), 0.1), m = k.mat('metal', c), ch = k.mat('metal', 0xb4bccb), d = k.mat('matte', 0x12141c), neon = r.pick([k.pal.accent, k.pal.accent2]);
      for (const x of [-0.72, 0.8]) { k.push(); k.translate(x, 0.33, 0); k.ring(0, 0, 0, 0.27, 0.075, d, 12); k.actor([{ spin: [0, 0, 1], speed: -v / 0.33 }], () => { for (let q = 0; q < 3; q++) { const a = (q / 3) * Math.PI; k.strut([-Math.cos(a) * 0.24, -Math.sin(a) * 0.24, 0], [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0], 0.022, ch, 3); } }); k.pop(); }
      k.strut([0.8, 0.33, 0.08], [chop ? 0.36 : 0.5, 0.98, 0.08], 0.03, ch); loft(k, [[-0.95, 0.72, 0, 0.03, 0.06], [-0.5, 0.68, 0, 0.09, 0.14], [0, 0.72, 0, 0.13, 0.15], [0.34, 0.84, 0, 0.13, 0.14], [0.55, 0.84, 0, 0.04, 0.05]], m, 6); k.box(0, 0.26, 0, 0.62, 0.36, 0.28, ch); k.tube([[0.15, 0.3, 0.17], [-0.4, 0.24, 0.2], [-1, 0.34, 0.2]], 0.045, ch, 4);
      k.at(-0.28, 0.82, 0, 0, 1, () => person(k, k.mat('matte', tint(k, r.pick([0x23202a, 0x3a2a22, 0x1d2740]), 0.1)), { lean: chop ? -0.05 : 0.55, arms: chop ? [0.72, 0.1] : [0.55, 0], legs: [[0.35, -0.08], [chop ? 0.62 : 0.12, -0.48]] }));
      const hx = chop ? -0.3 : 0.1; k.sphere(hx, chop ? 1.55 : 1.45, 0, 0.18, k.mat('metal', tint(k, r.pick([0xe0e3ea, c, 0x20232e]), 0.05)), { n: 7, rows: 5 }); pane(k, hx + 0.08, chop ? 1.5 : 1.4, 0.17, 0.14, 0.07, lit(k, neon, 0.1));
      k.glow(0.72, 0.92, 0, 0xffeecb, 1.5); beam(k, 0.72, 0.9, 0, 12, 0xffeecb, 0.3); k.glow(-0.98, 0.74, 0, 0xff2a22, 0.95); if (i % 2 === 0) k.glow(0, 0.2, 0.2, neon, 0.9, 'steady', 0.45); if (!i) k.light(3.2, 0.6, 0, 0xffe6bc, 1, 8);
    }));
  });
}

function bicycles(k, o) {
  const { r } = o;
  world(k, o, () => {
    const w = route(k, o, 'path', { z: o.layout === 'street' ? -12.5 : o.layout === 'rooftops' ? undefined : -17 }), n = 12, dir = r.sign(), v = r.range(3.6, 4.4), R = 0.36;
    for (let i = 0; i < n; i++) glide(k, { y: w.y, z: w.z + r.range(-0.8, 0.8), v: dir * v, len: 4, offset: 0.5 + Math.floor(i / 3) / 4 + (i % 3) * r.range(0.012, 0.02), extra: [{ swing: [1, 0, 0], amp: 0.035, speed: v / 1.2, phase: r() * 6 }] }, () => k.at(0, 0, 0, 0, 1.15, () => {
      const c = tint(k, r.pick([0xc44a3a, 0x3f8f8a, 0xd8b45a, 0x5873c4, 0xd9dde4]), 0.1), m = k.mat('metal', c), d = k.mat('matte', 0x12141b), coat = tint(k, r.pick([0x7a3340, 0x31476f, 0x4d6a48, 0x9a7a4c, 0x574070]), 0.15), cm = k.mat('cloth', coat, coat, 0.06), sp = -v / R;
      for (const x of [-0.52, 0.56]) { k.push(); k.translate(x, R, 0); k.ring(0, 0, 0, R - 0.02, 0.025, d, 14); k.actor([{ spin: [0, 0, 1], speed: sp }], () => { for (let q = 0; q < 4; q++) { const a = (q / 4) * Math.PI, X = Math.cos(a) * (R - 0.03), Y = Math.sin(a) * (R - 0.03); k.strut([-X, -Y, 0], [X, Y, 0], 0.009, k.mat('metal', 0xaab2c2), 3); } k.glow(R * 0.7, 0, 0.05, 0xffa030, 0.12, 'steady', 0.8); }); k.pop(); }
      const T = [[-0.18, 0.82, 0], [0.38, 0.86, 0], [0.02, 0.34, 0], [-0.52, R, 0], [0.56, R, 0]]; for (const [a, b] of [[0, 1], [0, 2], [1, 2], [0, 3], [2, 3], [1, 4]]) k.strut(T[a], T[b], 0.022, m); k.tube([[0.38, 0.86, 0], [0.36, 1.04, 0], [0.3, 1.06, 0.22]], 0.018, d, 4); k.box(-0.2, 0.88, 0, 0.26, 0.05, 0.14, d);
      k.push(); k.translate(0.02, 0.34, 0); k.actor([{ spin: [0, 0, 1], speed: sp * 0.42 }], () => { k.strut([0, 0, 0.09], [0.17, 0, 0.09], 0.016, d); k.strut([0, 0, -0.09], [-0.17, 0, -0.09], 0.016, d); }); k.pop();
      for (const [z, ph] of [[0.1, 0], [-0.1, Math.PI]]) { k.push(); k.translate(-0.16, 0.92, z); k.rotateZ(0.95); k.actor([{ swing: [0, 0, 1], amp: 0.34, speed: sp * 0.42, phase: ph }], () => { const leg = k.mat('matte', 0x1f2436); loft(k, [[0, 0.05, 0, 0.09], [0, -0.44, 0, 0.065]], leg, 5); k.push(); k.translate(0, -0.43, 0); k.rotateZ(-1.05); k.actor([{ swing: [0, 0, 1], amp: 0.3, speed: sp * 0.42, phase: ph - 1.2 }], () => { loft(k, [[0, 0.02, 0, 0.065], [0, -0.42, 0, 0.045]], leg, 5); k.box(0.05, -0.47, 0, 0.22, 0.07, 0.08, d); }); k.pop(); }); k.pop(); }
      k.at(-0.18, 0.92, 0, 0, 1, () => { person(k, cm, { lean: r.range(0.15, 0.4), arms: [0.44, -0.2], hat: r.chance(0.4) ? k.mat('matte', 0x2a2430) : null }); if (r.chance(0.5)) k.poly([[0, 0.6, 0.05], [0, 0.5, 0.05], [-0.8, 0.5, 0.1], [-0.75, 0.64, 0.1]], k.mat('cloth', k.pal.accent, k.pal.accent, 0.35, 0.35)); });
      if (r.chance(0.5)) { k.frustum(0.62, 0.78, 0, 0.24, 0.26, 0.34, 0.34, 0.22, k.mat('wood', 0x7a5b3c)); for (let q = 0; q < 5; q++) k.blob(0.56 + q * 0.04, 1.04, r.range(-0.1, 0.1), 0.08, lit(k, r.pick([k.pal.accent, k.pal.accent2, 0xffd9ea]), 0), { n: 5, rows: 3 }); }
      k.glow(0.66, 0.74, 0, 0xffe7b0, 0.85, 'steady', 0.9); beam(k, 0.62, 0.74, 0, 6, 0xffe7b0, 0.3); k.glow(-0.84, 0.55, 0, 0xff2a22, 0.5); if (i % 2 === 0) k.light(1.6, 0.7, 0.3, 0xffd79a, 0.7, 5);
    }));
  });
}

// Gondola lift: two ropes over tall pylons, cabins gliding both ways.
function cablecars(k, o) {
  const { r } = o;
  world(k, o, () => {
    const [y, z] = spot(o, 40, 6), st = k.mat('metal', tint(k, 0x59617a, 0.25)), n = 9, rope = k.mat('metal', 0x39404f), c = tint(k, r.pick([0xb8372f, 0x2f6f9a, 0xd39a30]), 0.1), gap = 52;
    for (let x = -104; x < 400; x += gap) { const g = o.layout === 'skyisles' ? -20 : o.height(x, z) - 0.5; k.frustum(x, g, z, 2.4, 2.4, 0.9, 0.9, y + 3.8 - g, st); k.box(x, y + 3.6, z, 0.8, 0.5, 8.6, st); k.glow(x, y + 4.7, z, 0xff3a2e, 1.3, 'blink'); for (const s of [-3.8, 3.8]) { k.box(x, y + 3.3, z + s, 2.4, 0.3, 0.3, st); k.cable([x, y + 3.6, z + s], [x + gap, y + 3.6, z + s], 1.4, 0.05, rope, 8); } }
    for (const s of [1, -1]) { const rows = []; for (let x = -52; x < 364; x += 6.5) { const t = ((x + 52) % gap) / gap; rows.push([0, x, y + 3.6 - 1.4 * 4 * t * (1 - t), z + s * 3.8]); } const dt = 6.5 / 3.2; if (s < 0) rows.reverse(); rows.forEach((q) => (q[0] = dt));
      for (let i = 0; i < n; i++) k.actor([keys(rows, (i + 0.5) / n), { swing: [0, 0, 1], amp: 0.05, speed: 1.1, phase: r() * 6 }], () => {
        const m = k.mat('metal', c), win = mixColor(k.pal.window, 0xffd9a0, 0.3); k.box(0, -0.1, 0, 1.2, 0.2, 0.2, st); k.strut([0, 0, 0], [0, -1.4, 0], 0.07, st); k.frustum(0, -2.3, 0, 2.5, 2, 1.7, 1.5, 0.9, m); k.frustum(0, -3.9, 0, 2.1, 1.8, 2.5, 2, 0.75, m); k.box(0, -3.16, 0, 2.3, 0.9, 1.85, lit(k, win, 0.12)); for (const q of [-1.2, 0, 1.2]) k.box(q, -3.2, 0.95, 0.1, 1, 0.1, m);
        for (const q of [-0.6, 0.5]) if (r.chance(0.7)) { pane(k, q, -3.15, 0.95, 0.4, 0.4, k.mat('matte', 0x0c0d14)); pane(k, q, -2.77, 0.95, 0.22, 0.25, k.mat('matte', 0x0c0d14)); } k.glow(0, -2.8, 1, win, 2.2, 'steady', 0.4); if (i % 3 === 0) k.light(0, -3, 2.4, win, 0.8, 9);
      }); }
  });
}

const LAND = { not: ['undersea'] };
export default [
  { id: 'train', name: 'Night Train', size: [100, 5, 4], roles: ['mover'], tags: { train: 1.2, travel: 0.9, tech: 0.3, city: 0.4, urban: 0.3, lonely: 0.3, romance: 0.2, melancholy: 0.3 }, ...LAND, build: train },
  { id: 'steamtrain', name: 'Steam Train', size: [90, 7, 4], roles: ['mover'], tags: { train: 1.1, travel: 0.8, retro: 0.6, rural: 0.5, romance: 0.4, winterholiday: 0.4, childhood: 0.3, industrial: 0.4, mountain: 0.3 }, ...LAND, build: steamtrain },
  { id: 'subway', name: 'Elevated Line', size: [80, 10, 5], roles: ['mover'], tags: { train: 0.8, urban: 1, city: 0.9, retro: 0.3, neon: 0.3, cyber: 0.3 }, layouts: ['street', 'rooftops', 'canyon', 'mirror', 'swamp', 'lake', 'valley'], ...LAND, build: subway },
  { id: 'nighttram', name: 'Night Tram', size: [30, 6, 4], roles: ['mover'], tags: { train: 0.6, city: 0.8, urban: 0.7, retro: 0.6, romance: 0.4, cozy: 0.5, suburban: 0.4, melancholy: 0.3 }, ...LAND, build: nighttram },
  { id: 'sportscar', name: 'Street Race', size: [5, 2, 2], roles: ['mover'], tags: { vehicle: 1, neon: 0.7, luxury: 0.7, danger: 0.5, party: 0.4, roadtrip: 0.5, retro: 0.3, urban: 0.5 }, ...LAND, build: sportscar },
  { id: 'carconvoy', name: 'Night Highway', size: [100, 3, 8], roles: ['mover'], tags: { vehicle: 0.9, roadtrip: 1.2, travel: 0.7, city: 0.6, urban: 0.6, suburban: 0.6 }, ...LAND, build: carconvoy },
  { id: 'bus', name: 'Last Bus', size: [12, 5, 3], roles: ['mover'], tags: { vehicle: 0.7, city: 0.7, urban: 0.6, suburban: 0.7, roadtrip: 0.6, travel: 0.6, lonely: 0.3, childhood: 0.2 }, ...LAND, build: bus },
  { id: 'motorbikes', name: 'Motorbike Gang', size: [20, 2, 6], roles: ['mover'], tags: { vehicle: 0.9, roadtrip: 0.9, danger: 0.6, retro: 0.4, desert: 0.3, dark: 0.3, urban: 0.3 }, ...LAND, build: motorbikes },
  { id: 'bicycles', name: 'Moonlight Cyclists', size: [20, 2, 3], roles: ['mover'], tags: { sport: 0.7, childhood: 0.6, cozy: 0.6, rural: 0.5, suburban: 0.5, romance: 0.4, hope: 0.4, travel: 0.4 }, ...only('valley', 'street', 'rooftops', 'coast', 'lake', 'mirror', 'terraces'), build: bicycles },
  { id: 'cablecars', name: 'Cable Cars', size: [60, 14, 9], roles: ['mover'], tags: { mountain: 0.9, snow: 0.6, travel: 0.6, winterholiday: 0.5, city: 0.2, romance: 0.3 }, ...only('alpine', 'lake', 'valley', 'canyon', 'terraces', 'rooftops', 'coast', 'floes'), build: cablecars },
];
export { car, coach };
