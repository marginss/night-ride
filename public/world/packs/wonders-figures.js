// Colossal figures: statues, faces, hands and the bones of things that should not have been this big.
import { Clay, V, hit, trace, crackPath, head, robe, body, bright, person, candle, steps, cottage, branches, mixColor, shade } from './wonders-sculpt.js';

const seam = (k, f, pts, r, m, glow, lift = 0) => { const p = trace(f, pts, 3, lift); if (p.length > 1) k.tube(p, r, m, 4, r * 0.4); if (glow) p.forEach((q, i) => { if (i % 3 === 1) k.glow(q[0], q[1], q[2] + 0.05, glow, 0.14, 'breathe', 0.4); }); };
const mossy = (k, c, q = 0) => (x, y, z, b, n) => (n[1] > 0.35 + 0.25 * Math.sin(x * 9 + q) * Math.sin(z * 7 + q) ? mixColor(b, c, Math.min(0.85, n[1])) : b);

// A sleeping stone face, sunk to the lip and mended with gold.
function giantface(k, o) {
  const { r } = o, s = r.range(15, 17.5), stone = body(k, r.pick([0x8f95a8, 0xa39a8c, 0x7d8a94]), 0.18), sleep = r.chance(0.7), gold = r.pick([0xffc258, k.pal.accent, k.pal.accent2]);
  k.push(); k.translate(0, s * r.range(0.5, 0.64), -s * 0.3); k.rotateY(r.sign() * r.range(0.25, 0.5)); k.rotateZ(r.sign() * r.range(0.14, 0.3)); k.rotateX(-r.range(0.2, 0.42)); k.scale(s);
  const c = head(new Clay(), { jaw: r.range(0.95, 1.12), lips: r.range(0.9, 1.25), eyes: true });
  const f = c.mesh(k, [-0.95, -1.15, -1.05], [0.95, 1.12, 1.05], 0.036, k.mat('marble', stone), { crease: 0.85, paint: mossy(k, [58, 92, 62], r() * 9) });
  const m = bright(k, gold, 0.62), start = [[-0.5, 0.8, 0.09, -0.07], [0.62, 0.55, -0.02, -0.13], [0.42, -0.2, -0.02, -0.12], [-0.5, 0.05, 0.02, -0.13], [0.15, 0.95, 0.02, -0.08]];
  for (const [x, y, dx, dy] of start) if (r.chance(0.65)) { const p = crackPath(r, x, y, dx, dy, 7, 0.4); seam(k, f, p, 0.012, m, gold); if (r.chance(0.7)) seam(k, f, crackPath(r, ...p[3], dy * r.sign() * 0.7, dy * 0.6, 4, 0.4), 0.009, m); }
  if (sleep) for (const e of [-1, 1]) { const p = trace(f, [[0.265 * e, -0.06], [0.275 * e, -0.16], [0.285 * e, -0.28], [0.28 * e, -0.42]], 3, 0.004); if (e === 1 || r.chance(0.4)) { k.tube(p, 0.014, bright(k, k.pal.accent2, 0.7), 4, 0.02); const q = p[p.length - 1]; if (q) k.glow(q[0], q[1], q[2], k.pal.accent2, 0.16, 'breathe', 0.9); } }
  k.pop();
  // broken pieces, a camp at the cheek
  const rock = k.mat('rock', stone, shade(stone, 0.6)); for (let i = 0; i < 9; i++) k.blob(r.range(-19, 19), r.range(-0.6, 0.3), r.range(3, 13), r.range(0.8, 2.6), rock, { jag: 0.35, n: 6, rows: 4 });
  const cx = r.sign() * r.range(8, 11); k.lamp(cx, 1, 12.5, 0xff9a4a, 3, 26, 'candle'); k.cone(cx, 0, 12.5, 0.6, 1.4, 5, bright(k, 0xffa24a, 0.9)); person(k, cx + 1.7, 0, 12.6, 1.8, { lantern: 0 }); person(k, cx - 1.6, 0, 13, 1.7, { lantern: 0, coat: 0x5a3040 });
  k.light(-cx * 0.7, 7, 19, gold, 2.2, 34, 'breathe'); k.light(cx * 0.3, 20, 16, k.pal.moon, 1.2, 34);
}

// A hand reaching out of the earth, letting a small moon hover over its fingers.
function hand(k, o) {
  const { r } = o, s = r.range(9.5, 11), flip = r.sign(), stone = body(k, r.pick([0x9aa0b4, 0xa8978a, 0x74888c]), 0.18), curl = r.range(0.75, 1.15), kind = r.pick(['moon', 'moon', 'house', 'flame']);
  const c = new Clay();
  c.limb([0.02, -1.3, 0], [0.02, -0.25, 0], 0.4, 0.33, { flat: 0.8 }).ball([0, 0.4, 0], [0.52, 0.66, 0.2], { b: 0.2 }).ball([0.32, 0.06, 0.12], [0.2, 0.36, 0.18], { b: 0.16, rz: 0.25 }).ball([-0.34, 0.1, 0.1], [0.16, 0.34, 0.15], { b: 0.14 });
  c.chain([[-0.42, 0.62, 0.2], [-0.05, 0.56, 0.24], [0.3, 0.7, 0.2]], 0.012, 0.012, { b: 0.05, cut: true });
  const F = [[-0.41, 0.82, -0.2, 0.66, 0.092], [-0.15, 0.98, -0.07, 0.86, 0.105], [0.13, 1.0, 0.05, 0.92, 0.108], [0.39, 0.9, 0.17, 0.8, 0.104]];
  for (const [x, y, lean, len, w] of F) {
    let p = [x, y, 0.0], a = 0.05 + r.range(-0.05, 0.1); c.limb([x * 0.85, 0.45, -0.02], p, w, w * 1.08, { b: 0.1 });
    [0.44, 0.31, 0.25].forEach((q, i) => { a += [0.12, 0.42, 0.38][i] * curl * (1 + 0.12 * (1 - Math.abs(x))); const e = V.add(p, [lean * q * len * (1 - i * 0.55), Math.cos(a) * q * len, Math.sin(a) * q * len]); c.limb(p, e, w * (1.06 - i * 0.1), w * (0.95 - i * 0.1), { b: 0.045 }); p = e; });
  }
  let t = [0.44, 0.02, 0.1]; for (const [e, w] of [[[0.74, 0.34, 0.24], 0.15], [[0.93, 0.66, 0.36], 0.125], [[0.95, 0.92, 0.46], 0.105]]) { c.limb(t, e, w * 1.1, w, { b: 0.09 }); t = e; }
  k.push(); k.translate(0, s * 0.95, 0); k.rotateY(flip * r.range(0.3, 0.75)); k.rotateX(-0.12); k.scale(flip * s, s, s);
  c.mesh(k, [-0.75, -1.05, -0.45], [1.12, 2.02, 1.0], 0.041, k.mat('marble', stone), { crease: 0.85, paint: mossy(k, [52, 84, 60], r() * 9) });
  k.pop();
  const y = s * 3.3;
  k.actor([{ bob: [0, 0.7, 0], speed: 0.5 }], () => {
    if (kind === 'moon') { const R = 3.4; k.actor([{ spin: [0, 1, 0], speed: 0.15 }], () => { k.sphere(0, y, 0, R, bright(k, k.pal.moon, 0.3), { n: 16, rows: 10 }); for (let i = 0; i < 9; i++) { const a = r() * 6.28, e = r.range(-0.8, 0.8), q = Math.cos(e) * R * 0.94; k.sphere(Math.cos(a) * q, y + Math.sin(e) * R * 0.94, Math.sin(a) * q, r.range(0.5, 1), bright(k, shade(k.pal.moon, 0.7), 0.12), { n: 7, rows: 4 }); } }); k.glow(0, y, 0, k.pal.moon, 9, 'breathe', 0.55); k.light(0, y - 2, 4, k.pal.moon, 4.5, 38); }
    if (kind === 'house') { k.blob(0, y - 1.6, 0, 3.6, k.mat('rock', 0x5b5560), { ry: 2.6, jag: 0.3 }); k.cyl(0, y - 0.3, 0, 3.7, 3.4, 0.7, 12, k.mat('grass', [62, 98, 66], k.pal.accent)); cottage(k, -0.5, y + 0.4, 0, 0.62, { light: false }); k.strut([2.3, y + 0.3, 0], [2.4, y + 2.6, 0], 0.22, k.mat('wood', 0x4a382e)); k.blob(2.4, y + 3.5, 0, 1.5, k.mat('leaf', [70, 116, 74], k.pal.accent, 0.5, 0.3), { n: 7, rows: 5 }); k.lamp(-0.5, y + 1.8, 3, k.pal.window, 3, 30, 'candle'); }
    if (kind === 'flame') { for (let i = 0; i < 6; i++) k.actor([{ spin: [0, 1, 0], speed: 0.5 + i * 0.2, phase: i }], () => k.lathe(0.3 * i, y - 2.6, 0, [[0.3, 0], [2.3 - i * 0.25, 1.5], [1.7 - i * 0.16, 3.4 + i * 0.3], [0.7, 5.4], [0, 7.4 + i * 0.6]], 9, bright(k, mixColor(k.pal.accent, 0xfff0c0, i / 6), 0.2 + i * 0.1))); k.glow(0, y, 0, k.pal.accent, 9, 'candle', 0.7); k.light(0, y - 1, 4, k.pal.accent, 5, 38, 'candle'); }
  });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; k.actor([{ spin: [0, 1, 0], speed: 0.16 }, { bob: [0, 0.8, 0], speed: 0.6, phase: i }], () => k.glow(Math.cos(a) * 6.5, y - 1 + r.range(-3, 3), Math.sin(a) * 6.5, k.pal.accent2, 0.8, 'breathe', 0.9)); }
  const rock = k.mat('rock', shade(stone, 0.7)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; k.blob(Math.cos(a) * s * 0.62, -0.2, Math.sin(a) * s * 0.5, r.range(0.9, 2.3), rock, { jag: 0.35, n: 6, rows: 4 }); }
  person(k, -s * 0.85, 0, 7, 1.9, { light: true });
  k.light(0, 5, 15, k.pal.accent2, 1.1, 24, 'breathe');
}


// A seated buddha on a lotus, a slow wheel of light behind him.
function buddha(k, o) {
  const { r } = o, s = r.range(8.2, 9.4), gilt = r.chance(0.5), col = gilt ? body(k, 0xc8924a, 0.12) : body(k, r.pick([0x8d95a4, 0x7f9a8c, 0xa8937e]), 0.15), m = k.mat(gilt ? 'gold' : 'marble', col), hair = shade(col, 0.45), y0 = 5.2;
  const c = new Clay(), P = { pair: true };
  c.ball([0, 0.22, 0.3], [0.95, 0.24, 0.6]).limb([0.35, 0.28, 0.1], [1.12, 0.22, 0.42], 0.3, 0.24, { ...P, b: 0.12 }).limb([1.08, 0.2, 0.55], [0.0, 0.24, 0.86], 0.2, 0.15, { ...P, b: 0.08 });
  c.ball([0, 0.72, 0], [0.52, 0.62, 0.38], { b: 0.2 }).ball([0, 1.24, 0.02], [0.6, 0.4, 0.36], { b: 0.25 }).ball([0.6, 1.42, 0], [0.23, 0.21, 0.23], { ...P, b: 0.2 }).limb([0, 1.5, 0], [0, 1.98, 0.03], 0.25, 0.2, { b: 0.16 });
  c.limb([0.7, 1.4, 0], [0.92, 0.84, 0.14], 0.2, 0.17, { ...P, b: 0.1 }).limb([0.92, 0.84, 0.14], [0.28, 0.54, 0.74], 0.17, 0.11, { ...P, b: 0.06 }).ball([0, 0.49, 0.8], [0.34, 0.09, 0.17], { b: 0.06 }).limb([0.17, 0.56, 0.84], [0.02, 0.66, 0.84], 0.05, 0.04, { ...P, b: 0.04 });
  c.chain([[-0.5, 1.6, 0.14], [-0.12, 1.36, 0.42], [0.26, 1.0, 0.44], [0.58, 0.72, 0.3]], 0.07, 0.06, { b: 0.05 });
  const robeC = gilt ? shade(col, 0.72) : mixColor(col, k.pal.accent, 0.22);
  k.push(); k.translate(0, y0, -1); k.scale(s);
  c.mesh(k, [-1.45, -0.05, -0.5], [1.45, 2.05, 1.15], 0.058, m, { crease: 0.8, paint: (x, y, z, b) => { const cloth = y < 0.45 || x < 0.55 - (y - 0.72) * 1.15 && y < 1.62; const fold = 0.86 + 0.22 * Math.sin((x * 0.8 + y * 1.4) * 17 + 2 * Math.sin(x * 5)); return cloth ? shade(robeC, fold) : b; } });
  k.translate(0, 2.27, 0.08); k.scale(0.47); k.rotateX(0.1);
  const h = head(new Clay(), { neck: false, jaw: 1.12, lips: 1.15 }); h.ball([0, 0.98, -0.2], [0.34, 0.3, 0.34], { b: 0.1 }).limb([0.73, -0.1, -0.04], [0.7, -0.52, 0.02], 0.07, 0.085, { ...P, b: 0.04 });
  h.mesh(k, [-0.92, -1.12, -1.05], [0.92, 1.35, 1.0], 0.055, m, { crease: 0.85, paint: (x, y, z, b) => (y > 0.52 - 0.12 * Math.abs(x) + (z < 0.1 ? -0.7 + z : 0) && Math.abs(x) < 0.8 ? shade(hair, 0.8 + 0.5 * Math.sin(x * 26) * Math.sin(y * 26)) : b) });
  k.sphere(0, 0.42, 0.68, 0.05, bright(k, k.pal.accent2, 1), { n: 6, rows: 4 }); k.glow(0, 0.42, 0.78, k.pal.accent2, 0.32, 'breathe', 0.8);
  k.pop();
  // lotus seat
  const petal = k.mat('marble', mixColor(col, k.pal.accent, 0.35), k.pal.accent), w = s * 1.32;
  k.lathe(0, 0, 0, [[w * 1.02, 0], [w * 1.02, 1.1], [w * 0.8, 1.4], [w * 0.76, 2.6], [w * 1.02, 4.2], [w * 0.98, 5.3], [0, 5.4]], 24, k.mat('stone', shade(col, 0.55), shade(col, 0.4)));
  for (const [row, n, y, q, tilt] of [[0, 14, 2.6, w * 0.84, 0.55], [1, 14, 3.4, w * 0.93, 0.35]]) for (let i = 0; i < n; i++) { const a = ((i + row * 0.5) / n) * 6.283; k.push(); k.rotateY(a); k.translate(0, y, q); k.rotateX(tilt); k.sphere(0, 1.1, 0, 1.5, petal, { ry: 1.75, rz: 0.4, n: 6, rows: 4 }); k.pop(); }
  // wheel of light
  k.push(); k.translate(0, y0 + s * 2.3, -s * 0.75);
  k.ring(0, 0, 0, s * 0.92, 0.16, bright(k, k.pal.window, 0.55), 36); k.ring(0, 0, 0, s * 1.24, 0.1, bright(k, k.pal.accent, 0.4), 40);
  k.actor([{ spin: [0, 0, 1], speed: 0.07 }], () => { const n = r.pick([12, 16, 20]); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = i % 2 ? 1.2 : 1.45, u = Math.cos(a), v = Math.sin(a); k.poly([[u * s * 0.98 - v * 0.5, v * s * 0.98 + u * 0.5, 0], [u * s * 0.98 + v * 0.5, v * s * 0.98 - u * 0.5, 0], [u * s * q, v * s * q, 0]], bright(k, i % 2 ? k.pal.accent : k.pal.window, 0.3)); k.glow(u * s * 1.24, v * s * 1.24, 0.2, k.pal.window, 0.9, 'breathe', 0.7); } });
  k.glow(0, 0, 0, k.pal.window, s * 1.5, 'breathe', 0.3); k.light(0, 0, -1, k.pal.window, 1.4, 22); k.pop();
  for (let i = 0; i < 26; i++) { const a = r.range(-0.1, 3.24), q = w * r.range(1.12, 1.45); candle(k, Math.cos(a) * q, 0, Math.sin(a) * q * 0.9, r.range(1, 2)); }
  k.light(-6, 4, 16, 0xffb060, 3.4, 30, 'candle'); k.light(9, 5, 15, 0xffa050, 2.6, 26, 'candle'); k.light(0, 19, 18, k.pal.window, 1.6, 30, 'breathe');
  for (const x of [-1, 1]) { k.cyl(x * w * 1.25, 0, 3, 1.1, 0.7, 1.4, 8, k.mat('gold', body(k, 0xa07838))); for (let i = 0; i < 3; i++) { k.strut([x * w * 1.25 + (i - 1) * 0.3, 1.4, 3], [x * w * 1.25 + (i - 1) * 0.6, 4.4, 3], 0.06, k.mat('matte', 0x6a3a30), 3); k.glow(x * w * 1.25 + (i - 1) * 0.6, 4.4, 3, 0xff7a3c, 0.7, 'candle', 1); } }
  person(k, r.range(-3, 3), 0, w * 1.7, 1.8, { coat: 0xa0522d, lantern: 0 });
}

const feather = (k, p, d, side, len, w, m, bend = 0.12) => { // flat quill from p along d
  const a = V.mul(side, w), q = V.add(p, V.mul(d, len * 0.62)), e = V.add(V.add(p, V.mul(d, len)), V.mul(side, -w * bend * 8));
  k.poly([V.sub(p, V.mul(a, 0.5)), V.add(p, V.mul(a, 0.5)), V.add(q, a), V.sub(q, a)], m); k.poly([V.sub(q, a), V.add(q, a), e], m);
};
// One raised wing in the xy plane, root at the origin, reaching to +x.
function wing(k, r, s, m, m2, { torn = 0, rows = 3, open = 1 } = {}) {
  const arm = [[0, 0, 0], [0.55, 0.55, -0.1], [1.15, 1.15, -0.16], [1.75, 1.32, -0.12], [2.25, 1.1, 0]].map((p) => [p[0] * s * open, p[1] * s, p[2] * s]);
  k.tube(arm, 0.12 * s, m, 6, 0.05 * s);
  const at = (t) => { const f = Math.min(0.9999, t) * 4, i = Math.floor(f); return V.lerp(arm[i], arm[i + 1], f - i); };
  for (let row = 0; row < rows; row++) { const n = [19, 16, 13][row], L = [1.75, 1.05, 0.55][row] * s; for (let i = 0; i < n; i++) {
    const t = i / (n - 1); if (torn && r.chance(torn * (1.2 - row * 0.4))) continue;
    const a = -1.75 + 1.5 * Math.pow(t, 1.7), d = V.norm([Math.cos(a), Math.sin(a), 0.05]), p = at(0.04 + t * 0.96); p[2] += (row * 0.05 + (i % 2) * 0.012) * s;
    feather(k, p, d, [-d[1], d[0], 0.06], L * (0.72 + 0.42 * Math.sin(t * 2.6)) * r.range(0.95, 1.05), [0.085, 0.075, 0.065][row] * s, row === 1 ? m2 : m);
  } }
}
// A grieving angel who keeps one warm light safe between her hands.
function angelstatue(k, o) {
  const { r } = o, s = r.range(6, 6.8), stone = body(k, r.pick([0xb4b8c6, 0xa9a49c, 0x93a0a4]), 0.14), m = k.mat('marble', stone), m2 = k.mat('marble', shade(stone, 0.84)), y0 = 3.4, torn = r.chance(0.4) ? 0.25 : 0;
  k.box(0, 0, 0, 10.5, 1, 8.5, k.mat('stone', shade(stone, 0.6), shade(stone, 0.4))); k.frustum(0, 1, 0, 7.6, 6, 6.6, 5.2, 2.4, k.mat('stone', shade(stone, 0.75), shade(stone, 0.5)));
  k.push(); k.translate(0, y0, 0); k.rotateY(r.sign() * r.range(0.1, 0.35)); k.scale(s);
  const c = new Clay(), P = { pair: true };
  robe(c, 1.75, 0.62, 0.24, { folds: 8, deep: 0.13, q: r() * 6, flare: 1.5 }); c.ball([0, 1.95, 0.02], [0.3, 0.34, 0.22], { b: 0.12 }).ball([0.27, 2.16, 0], [0.13, 0.12, 0.13], { ...P, b: 0.12 }).limb([0, 2.2, 0], [0, 2.5, 0.08], 0.1, 0.09, { b: 0.08 });
  c.limb([0.32, 2.14, 0], [0.42, 1.72, 0.14], 0.11, 0.1, { ...P, b: 0.05 }).limb([0.42, 1.72, 0.14], [0.11, 1.86, 0.44], 0.1, 0.055, { ...P, b: 0.05 }).ball([0.09, 1.9, 0.48], [0.05, 0.1, 0.05], { ...P, b: 0.03, rz: 0.3 });
  c.limb([0.4, 1.74, 0.14], [0.42, 1.22, 0.2], 0.12, 0.05, { ...P, b: 0.05, flat: 0.5 }).chain([[0.3, 1.62, 0.1], [0, 1.52, 0.24]], 0.035, 0.035, { ...P, b: 0.03 });
  c.mesh(k, [-0.8, -0.02, -0.62], [0.8, 2.45, 0.72], o.role === 'mid' ? 0.078 : 0.05, m, { crease: 0.85 });
  k.push(); k.translate(0, 2.68, 0.12); k.rotateX(0.42); k.rotateZ(r.range(-0.15, 0.15)); k.scale(0.25);
  const h = head(new Clay(), { ears: false }); h.ball([0, 0.4, -0.28], [0.8, 0.78, 0.86], { b: 0.04 }).chain([[0.62, 0.3, 0.1], [0.74, -0.4, -0.1], [0.6, -1.2, -0.35], [0.4, -1.8, -0.3]], 0.24, 0.12, { ...P, b: 0.1 }).ball([0, 0.3, -1.1], 0.34, { b: 0.1 });
  h.mesh(k, [-1.15, -1.9, -1.5], [1.15, 1.3, 1.05], o.role === 'mid' ? 0.13 : 0.085, m, { crease: 0.85, paint: (x, y, z, b) => (z < 0.35 - Math.abs(y) * 0.1 || y > 0.62 ? shade(b, 0.72 + 0.14 * Math.sin(y * 14 + x * 9)) : b) });
  k.pop();
  for (const e of [-1, 1]) { k.push(); k.translate(0.16 * e, 2.0, -0.2); k.scale(e, 1, 1); k.rotateY(0.28); k.rotateZ(r.range(-0.05, 0.12)); wing(k, r, 0.92, m, m2, { torn: e === 1 ? torn : 0 }); k.pop(); }
  k.ring(0, 3.12, 0.02, 0.0, 0.0, m, 3); k.push(); k.translate(0, 3.12, 0.05); k.rotateX(1.25); k.ring(0, 0, 0, 0.27, 0.014, bright(k, k.pal.window, 0.8), 20); k.pop();
  k.sphere(0, 1.98, 0.56, 0.075, bright(k, 0xffe0a0, 1), { n: 7, rows: 5 }); k.glow(0, 1.98, 0.6, k.pal.window, 0.75, 'candle', 1); k.light(0, 2.1, 0.95, k.pal.window, 2.6, 3.6, 'candle');
  k.pop();
  for (let i = 0; i < 9; i++) candle(k, r.range(-6, 6), i % 2 ? 0 : 1, i % 2 ? r.range(4.4, 6) : 3.3, r.range(0.9, 1.6)); k.light(0, 2, 8, 0xffa050, 1.6, 15, 'candle');
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, q = r.range(5, 8); k.sphere(Math.cos(a) * q, 0.2, Math.sin(a) * q * 0.7, 0.3, bright(k, k.pal.accent, 0.25), { n: 5, rows: 3 }); }
}

function cloaked(k, r, s, m, dark, eye, pose) { // hooded giant about 3.6 units tall
  const c = new Clay(), P = { pair: true };
  robe(c, 2.55, 0.86, 0.36, { folds: 9, deep: 0.12, q: r() * 6, flare: 1.35 }); c.ball([0, 2.5, -0.02], [0.52, 0.36, 0.34], { b: 0.2 }).ball([0.36, 2.52, 0], [0.24, 0.22, 0.24], { ...P, b: 0.16 });
  c.ball([0, 3.08, 0.04], [0.36, 0.44, 0.42], { b: 0.2 }).ball([0, 3.36, -0.2], [0.2, 0.26, 0.3], { b: 0.14, rx: 0.6 }).ball([0, 3.0, 0.42], [0.23, 0.33, 0.3], { b: 0.05, cut: true });
  if (pose === 'lantern') { c.limb([0.45, 2.48, 0], [0.95, 2.3, 0.34], 0.2, 0.17, { b: 0.1 }).limb([0.95, 2.3, 0.34], [1.45, 2.62, 0.55], 0.17, 0.13, { b: 0.06 }).limb([1.05, 2.3, 0.4], [1.08, 1.55, 0.4], 0.2, 0.06, { b: 0.12, flat: 0.5 }).ball([1.55, 2.68, 0.58], [0.1, 0.09, 0.09], { b: 0.05 }); c.limb([-0.45, 2.45, 0], [-0.72, 1.85, 0.3], 0.2, 0.17, { b: 0.1 }).limb([-0.72, 1.85, 0.3], [-0.82, 2.05, 0.62], 0.16, 0.12, { b: 0.05 }).ball([-0.84, 2.08, 0.72], 0.09, { b: 0.04 }).limb([-0.74, 1.85, 0.36], [-0.72, 1.25, 0.4], 0.17, 0.06, { b: 0.1, flat: 0.5 }); }
  else { c.limb([0.46, 2.48, 0], [0.62, 1.95, 0.28], 0.2, 0.17, { ...P, b: 0.1 }).limb([0.62, 1.95, 0.28], [0.12, 1.78, 0.68], 0.17, 0.12, { ...P, b: 0.05 }).ball([0.06, 1.76, 0.74], [0.11, 0.09, 0.1], { ...P, b: 0.04 }).limb([0.5, 1.9, 0.4], [0.5, 1.3, 0.46], 0.17, 0.06, { ...P, b: 0.1, flat: 0.5 }); }
  c.mesh(k, [-1.15, -0.02, -0.85], [pose === 'lantern' ? 1.75 : 1.15, 3.72, 1.0], pose === 'lantern' ? 0.07 : 0.082, m, { crease: 0.85, paint: (x, y, z, b, n) => (Math.hypot(x / 0.27, (y - 3.0) / 0.36) < 1 && z > 0.02 && z < 0.4 ? dark : b) });
  if (eye) { k.sphere(0, 3.0, 0.22, 0.045, bright(k, eye, 1), { n: 6, rows: 4 }); k.glow(0, 3.0, 0.3, eye, 0.5, 'breathe', 1); }
}
// Colossus: a hooded wanderer lighting the way, or a titan kneeling under the moon.
function giantstatue(k, o) {
  const { r } = o, stone = body(k, r.pick([0x8890a6, 0x9c9184, 0x6f8288]), 0.18), m = k.mat('rock', stone, shade(stone, 0.6)), gold = k.mat('gold', body(k, 0xb08a48, 0.1));
  const base = k.mat('stone', shade(stone, 0.7), shade(stone, 0.45));
  if (r.chance(0.5)) { // wanderer
    const s = r.range(8.2, 9.2), e = r.sign(); k.cyl(0, 0, 0, s * 1.15, s * 1.05, 1.6, 10, base);
    k.push(); k.translate(0, 1.6, 0); k.rotateY(e * 0.2); k.scale(s * e, s, s); cloaked(k, r, s, m, [10, 10, 16], k.pal.accent2, 'lantern');
    k.strut([-0.86, 0, 0.74], [-0.84, 3.5, 0.72], 0.045, k.mat('wood', 0x5a4636), 5); k.ring(-0.84, 3.62, 0.72, 0.14, 0.03, gold, 12);
    k.push(); k.translate(1.58, 2.62, 0.62); k.actor([{ swing: [0, 0, 1], amp: 0.13, speed: 0.8 }], () => {
      k.strut([0, 0, 0], [0, -0.3, 0], 0.015, gold, 3); k.cone(0, -0.52, 0, 0.24, 0.24, 6, gold); k.cyl(0, -1.0, 0, 0.17, 0.2, 0.48, 6, bright(k, k.pal.window, 0.95)); k.cyl(0, -1.08, 0, 0.23, 0.2, 0.08, 6, gold); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.strut([Math.cos(a) * 0.2, -1, Math.sin(a) * 0.2], [Math.cos(a) * 0.23, -0.5, Math.sin(a) * 0.23], 0.018, gold, 3); }
      k.glow(0, -0.76, 0.1, k.pal.window, 1.35, 'candle', 0.8); k.light(-0.15, -0.8, 0.9, k.pal.window, 5, 4, 'candle'); k.ray(0, -1.05, 0, [0.12, -1, 0.1], 2.2, 0.14, 0.9, k.pal.window, { strength: 0.3 });
    }); k.pop(); k.pop();
    k.light(-e * 7, 6, 14, k.pal.accent2, 1, 24, 'breathe');
    for (let i = 0; i < 5; i++) person(k, e * (s * 1.6) + i * 2.1 * e * -1, 0, s * 1.3 + (i % 2) * 1.2, 1.8, { ry: 1.2 });
  } else { // titan
    const s = r.range(7.4, 8.2), e = r.sign(), c = new Clay(), P = { pair: true }; k.box(0, 0, 0, s * 1.9, 1.5, s * 2, base); k.box(0, 1.5, 0, s * 1.7, 0.9, s * 1.8, base);
    k.push(); k.translate(0, 2.4, 0); k.rotateY(e * r.range(0.35, 0.6)); k.scale(s * e, s, s);
    c.ball([0, 0.88, -0.1], [0.34, 0.27, 0.28]).limb([0, 0.95, -0.08], [0, 1.4, 0.02], 0.27, 0.27, { b: 0.12 }).ball([0, 1.66, 0.06], [0.44, 0.34, 0.29], { b: 0.16 }).ball([0.17, 1.7, 0.27], [0.2, 0.15, 0.1], { ...P, b: 0.07 }).ball([0.46, 1.88, 0.08], [0.2, 0.18, 0.19], { ...P, b: 0.12 }).limb([0, 1.85, 0.05], [0, 2.12, 0.3], 0.17, 0.14, { b: 0.1 });
    for (let i = 0; i < 3; i++) c.ball([0.09, 1.1 + i * 0.13, 0.22], [0.08, 0.055, 0.06], { ...P, b: 0.05 });
    c.limb([0.2, 0.82, 0], [0.4, 1.02, 0.74], 0.22, 0.17, { b: 0.1 }).limb([0.4, 1.0, 0.74], [0.42, 0.14, 0.66], 0.15, 0.09, { b: 0.06 }).ball([0.42, 0.55, 0.62], [0.12, 0.25, 0.14], { b: 0.08 }).ball([0.42, 0.07, 0.84], [0.12, 0.08, 0.26], { b: 0.05 });
    c.limb([-0.2, 0.82, -0.05], [-0.36, 0.16, 0.36], 0.22, 0.17, { b: 0.1 }).limb([-0.36, 0.15, 0.34], [-0.36, 0.12, -0.55], 0.15, 0.09, { b: 0.06 }).ball([-0.36, 0.12, -0.68], [0.1, 0.12, 0.16], { b: 0.05 });
    c.limb([0.54, 1.92, 0.08], [1.0, 2.14, 0.14], 0.16, 0.12, { ...P, b: 0.1 }).ball([0.76, 2.08, 0.1], [0.16, 0.13, 0.13], { ...P, b: 0.08, rz: 0.4 }).limb([1.0, 2.14, 0.14], [0.86, 2.7, 0.1], 0.12, 0.08, { ...P, b: 0.05 }).ball([0.8, 2.8, 0.1], [0.12, 0.09, 0.15], { ...P, b: 0.05 });
    c.form((x, y, z) => { const a = Math.atan2(z, x), w = 0.4 + (1 - y) * 0.22 + 0.025 * Math.sin(a * 13); return Math.max((Math.hypot(x, z + 0.02) - w) * 0.7, 0.55 - y, y - 1.05); }, { b: 0.04 });
    c.mesh(k, [-1.2, -0.02, -0.95], [1.2, 2.95, 1.15], 0.066, m, { crease: 0.85 });
    k.push(); k.translate(0, 2.2, 0.42); k.rotateX(0.55); k.scale(0.25); const h = head(new Clay(), {}); h.ball([0, -0.95, 0.4], [0.42, 0.45, 0.3], { b: 0.12 }).ball([0, 0.4, -0.25], [0.78, 0.78, 0.86], { b: 0.05 }); h.mesh(k, [-0.95, -1.6, -1.2], [0.95, 1.25, 1.05], 0.09, m, { paint: (x, y, z, b) => (y > 0.6 || z < 0.1 || y < -0.75 ? shade(b, 0.62) : b) }); k.pop();
    k.translate(0, 3.3, -0.05); const R = 0.94; k.actor([{ spin: [0.1, 1, 0], speed: 0.12 }], () => { k.sphere(0, 0, 0, R, bright(k, shade(k.pal.moon, 0.85), 0.05), { n: 20, rows: 12 }); for (let i = 0; i < 14; i++) { const a = r() * 6.28, q = r.range(-1.1, 1.1), w = r.range(0.08, 0.24), u = Math.sqrt(R * R - w * w) - w * 0.94; k.sphere(Math.cos(a) * Math.cos(q) * u, Math.sin(q) * u, Math.sin(a) * Math.cos(q) * u, w, bright(k, shade(k.pal.moon, 0.66), 0.03), { n: 10, rows: 6 }); } });
    k.glow(0, 0, 0, k.pal.moon, 1.9, 'breathe', 0.4); k.light(0, -0.6, 1.15, k.pal.moon, 3.4, 3.6); k.light(-1.6, 0, 0.8, k.pal.moon, 1.6, 3.4); k.pop();
    for (let i = 0; i < 10; i++) candle(k, r.range(-s, s), 1.5, s * 0.96, r.range(0.9, 1.6)); person(k, r.range(-4, 4), 0, s * 1.35, 1.8, { lantern: 0 }); k.light(0, 3, s * 1.5, 0xffa050, 1.8, 18, 'candle');
  }
}
// Two hooded sentinels leaning on swords, guarding a road of lights.
function gatekeepers(k, o) {
  const { r } = o, stone = body(k, r.pick([0x7e879c, 0x938a80, 0x66797c]), 0.2), m = k.mat('rock', stone, shade(stone, 0.6)), s = r.range(7.6, 8.6), eye = r.pick([k.pal.accent, k.pal.accent2]), gap = 12.5, steel = k.mat('metal', body(k, 0x9aa4b8, 0.1));
  for (const e of [-1, 1]) {
    k.push(); k.translate(e * gap, 0, 0); k.box(0, 0, 0, s * 1.9, 2, s * 1.7, k.mat('stone', shade(stone, 0.65), shade(stone, 0.4))); k.translate(0, 2, 0); k.rotateY(-e * 0.42); k.scale(s); cloaked(k, r, s, m, [8, 8, 14], eye, 'sword');
    k.frustum(0, 0, 0.8, 0.12, 0.05, 0.2, 0.07, 1.6, steel); k.box(0, 1.6, 0.8, 0.7, 0.08, 0.1, steel); k.cyl(0, 1.66, 0.8, 0.045, 0.045, 0.34, 6, k.mat('wood', 0x3a2a24)); k.sphere(0, 2.04, 0.8, 0.07, steel, { n: 7, rows: 5 }); k.strut([0, 0.2, 0.84], [0, 1.45, 0.845], 0.02, bright(k, eye, 0.7), 3);
    k.pop(); k.light(e * gap - e * 2, 25, 11, eye, 1.6, 22, 'breathe'); k.lamp(e * 5.2, 3.6, 9, 0xffa24a, 2.2, 20, 'candle'); k.cyl(e * 5.2, 0, 9, 0.5, 0.35, 2.9, 6, steel); k.cone(e * 5.2, 2.9, 9, 0.5, 1.5, 5, bright(k, 0xffa24a, 0.9));
  }
  for (let i = 0; i < 9; i++) k.box(r.range(-0.4, 0.4), 0, 12 - i * 3, r.range(4, 5.4), 0.25, 2.4, k.mat('stone', stone, shade(stone, 0.5)));
  for (let i = 0; i < 4; i++) k.glow(0, 1.5 + i, -8 - i * 9, k.pal.accent2, 1.6, 'breathe', 0.6); person(k, 0, 0.2, 7, 1.8, { light: true });
}
export default [
  { id: 'giantface', name: 'Sleeping Face', size: [38, 26, 26], roles: ['hero'], tags: { ruins: 1, ancient: 0.8, dreamy: 0.7, melancholy: 0.7, abstract: 0.5, lonely: 0.5, epic: 0.4 }, build: giantface },
  { id: 'buddha', name: 'Buddha', size: [30, 36, 28], roles: ['hero'], tags: { sacred: 1, eastern: 1, gold: 0.6, light: 0.5, ancient: 0.5, hope: 0.4 }, build: buddha },
  { id: 'angelstatue', name: 'Weeping Angel', size: [22, 26, 13], roles: ['hero', 'mid'], tags: { sacred: 0.9, gothic: 0.9, melancholy: 0.9, light: 0.5, romance: 0.4, spooky: 0.4, hope: 0.4, lonely: 0.3 }, build: angelstatue },
  { id: 'giantstatue', name: 'Colossus', size: [26, 40, 24], roles: ['hero'], tags: { epic: 1, ancient: 1, fantasy: 0.8, ruins: 0.7, mountain: 0.5, lonely: 0.5, melancholy: 0.4, light: 0.3 }, build: giantstatue },
  { id: 'gatekeepers', name: 'Gatekeepers', size: [40, 33, 18], roles: ['hero'], tags: { epic: 1, fantasy: 0.9, dark: 0.7, ancient: 0.7, medieval: 0.6, danger: 0.5, war: 0.4 }, build: gatekeepers },
  { id: 'hand', name: 'Giant Hand', size: [24, 38, 18], roles: ['hero'], tags: { abstract: 0.9, dreamy: 0.9, hope: 0.7, epic: 0.6, magic: 0.6, melancholy: 0.5, lonely: 0.4 }, build: hand },
];
