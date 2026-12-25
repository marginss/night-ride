// Remains and leviathans: bones that became places, whales that became islands.
import { Clay, V, hit, trace, crackPath, body, bright, person, candle, cottage, branches, sweep, mixColor, shade } from './wonders-sculpt.js';

const BONE = 0xc9c0ac;
const bezier = (P, n) => Array.from({ length: n + 1 }, (_, i) => { // smooth path through the points
  const t = (i / n) * (P.length - 1), j = Math.min(P.length - 2, Math.floor(t)), f = t - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)];
  return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f));
});
const flowers = (k, r, n, x, z, w, d, s = 1) => { for (let i = 0; i < n; i++) { const a = x + r.range(-w, w), b = z + r.range(-d, d), h = r.range(0.5, 1.4) * s, c = r.pick([k.pal.accent, k.pal.accent2, k.pal.window]); k.strut([a, 0, b], [a + 0.1, h, b], 0.05 * s, k.mat('grass', [50, 90, 60]), 3); k.sphere(a + 0.1, h, b, 0.24 * s, bright(k, c, 0.25), { n: 5, rows: 3 }); if (i % 4 === 0) k.glow(a, h, b, c, 0.9 * s, 'breathe', 0.7); } };

// A giant's skull with somebody's lamp in one eye and a tree growing out of its thoughts.
function skull(k, o) {
  const { r } = o, s = r.range(13.5, 15), e = r.sign(), col = body(k, r.pick([BONE, 0xb0b4bc, 0xbfa98a]), 0.16), bone = k.mat('marble', col), dark = shade(col, 0.4);
  const c = new Clay(), P = { pair: true };
  c.ball([0, 0.3, -0.14], [0.63, 0.64, 0.78]).ball([0, -0.38, 0.36], [0.38, 0.4, 0.36], { b: 0.26 }).ball([0.38, -0.22, 0.46], [0.13, 0.12, 0.13], { ...P, b: 0.14 }).limb([0.42, -0.2, 0.44], [0.6, -0.1, 0.0], 0.06, 0.05, { ...P, b: 0.1 }).limb([0.06, 0.18, 0.62], [0.46, 0.15, 0.42], 0.075, 0.06, { ...P, b: 0.16 });
  c.ball([0.29, -0.03, 0.72], [0.185, 0.165, 0.5], { ...P, b: 0.05, cut: true, rz: 0.25 }).limb([0.06, -0.32, 0.7], [0, -0.12, 0.7], 0.075, 0.035, { ...P, b: 0.02, cut: true }).ball([0.86, -0.05, 0.3], [0.2, 0.2, 0.22], { ...P, b: 0.14, cut: true });
  const hole = r.chance(0.8); if (hole) c.ball([-0.42, 0.98, 0.05], [0.26, 0.24, 0.24], { b: 0.05, cut: true });
  k.push(); k.translate(0, s * 0.72, 0); k.rotateY(e * r.range(0.05, 0.24)); k.rotateZ(e * r.range(-0.05, 0.14)); k.rotateX(-0.06); k.scale(s);
  const f = c.mesh(k, [-0.95, -0.8, -1.15], [0.95, 1.12, 1.05], 0.036, bone, { crease: 0.95, paint: (x, y, z, b, n) => (Math.hypot((Math.abs(x) - 0.29) / 0.2, (y + 0.03) / 0.18) < 1 && z < 0.5 ? shade(b, 0.3) : n[1] > 0.55 + 0.3 * Math.sin(x * 8) * Math.sin(z * 9) && y > 0.5 ? mixColor(b, [66, 98, 66], 0.7) : b) });
  for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.19, w = Math.abs(i - 5.5) < 3 ? 0.052 : 0.062; if (r.chance(0.1)) continue; k.sphere(Math.sin(a) * 0.36, -0.77, 0.36 + Math.cos(a) * 0.36, w, bone, { ry: 0.155, rz: 0.05, n: 6, rows: 5 }); }
  for (let i = 0; i < 2; i++) { const p = trace(f, crackPath(r, r.range(-0.3, 0.4), 0.9, r.range(-0.08, 0.08), -0.08, 6, 0.6)); if (p.length > 2) k.tube(p, 0.011, k.mat('matte', dark), 3, 0.003); }
  for (const x of [-1, 1]) { const lamp = x === 1; k.sphere(0.3 * x, lamp ? 0 : -0.04, 0.42, lamp ? 0.035 : 0.05, bright(k, lamp ? k.pal.window : k.pal.accent, 0.9), { n: 7, rows: 5 }); k.light(0.3 * x, -0.02, 0.5, lamp ? k.pal.window : k.pal.accent, lamp ? 1.8 : 1, 0.5, lamp ? 'candle' : 'breathe'); k.glow(0.3 * x, -0.05, 0.6, lamp ? k.pal.window : k.pal.accent, 0.32, lamp ? 'candle' : 'breathe', 0.6); }
  // window frame, balcony and rope ladder in the lit eye
  const wood = k.mat('wood', 0x5a4030); k.box(0.3, -0.24, 0.62, 0.4, 0.02, 0.22, wood); for (let i = 0; i < 6; i++) k.strut([0.12 + i * 0.072, -0.22, 0.72], [0.12 + i * 0.072, -0.14, 0.72], 0.006, wood, 3); k.strut([0.11, -0.14, 0.72], [0.49, -0.14, 0.72], 0.008, wood, 3); for (const x of [0.33, 0.4]) k.strut([x, -0.24, 0.73], [x + 0.02, -0.74, 0.86], 0.005, wood, 3); for (let i = 0; i < 9; i++) k.strut([0.33 + i * 0.002, -0.26 - i * 0.054, 0.735 + i * 0.013], [0.4 + i * 0.002, -0.26 - i * 0.054, 0.735 + i * 0.013], 0.005, wood, 3);
  k.at(0.18, -0.22, 0.68, 0.2, 1, () => person(k, 0, 0, 0, 0.13, { lantern: 0 }));
  if (hole) { const leaf = k.mat('leaf', body(k, r.pick([[78, 120, 80], [170, 92, 120], [150, 110, 70]])), k.pal.accent, 0.5, 0.25); let n = 0; branches(k, r, [-0.4, 0.75, 0.05], [-0.18, 1, 0.1], 0.32, 0.055, 2, k.mat('wood', body(k, 0x5a463a)), (p) => { if (n++ < 9) { k.blob(p[0], p[1] + 0.05, p[2], r.range(0.15, 0.25), leaf, { n: 7, rows: 4 }); if (n % 2) k.glow(p[0], p[1] - 0.12, p[2] + 0.12, k.pal.window, 0.07, 'candle', 1); } }, { spread: 0.7, lift: 0.25 }); }
  k.pop();
  const rock = k.mat('rock', shade(col, 0.55)); for (let i = 0; i < 9; i++) k.blob(r.range(-17, 17), 0, r.range(4, 15), r.range(0.7, 2.2), rock, { jag: 0.35, n: 6, rows: 4 }); flowers(k, r, 22, 0, 15, 15, 2.5);
  for (const x of [-1, 1]) { k.cyl(x * 3.4, 0, 17, 0.3, 0.2, 2.4, 6, wood); k.cone(x * 3.4, 2.4, 17, 0.36, 1.1, 5, bright(k, 0xffa24a, 0.9)); } k.lamp(0, 3, 17.5, 0xffa24a, 2.6, 24, 'candle'); person(k, r.range(-6, 6), 0, 18, 1.8);
}

function ribsAlong(k, spine, i0, i1, rad, m, { drop = 1, skip = null, thick = 0.3, forward = 0, step = 1, ground = false } = {}) { // pairs of ribs hanging off a spine
  for (let i = i0; i <= i1; i += step) {
    const p = spine[i], t = (i - i0) / (i1 - i0 || 1), R = rad * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.75 * t))), q = V.norm(V.sub(spine[Math.min(spine.length - 1, i + 1)], spine[Math.max(0, i - 1)]));
    for (const e of [-1, 1]) { const cut = skip ? skip(i, e) : 1; if (cut <= 0.1) continue; const pts = []; for (let j = 0; j <= 9 * cut; j++) { const a = (j / 9) * 2.75, w = Math.sin(a) * R, h = ground ? ((1 - Math.cos(a)) / 1.924) * (p[1] + 0.8) : (1 - Math.cos(a)) * R * 0.62 * drop; pts.push([p[0] + q[0] * forward * j * 0.1, p[1] - h, p[2] + e * w]); } if (pts.length > 1) sweep(k, pts, thick, m, 5, thick * 0.4); }
  }
}
const vertebrae = (k, pts, r0, r1, m, spike = 0.9) => pts.forEach((p, i) => {
  const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], d = V.norm(V.sub(q, o)), t = i / (pts.length - 1), R = r0 + (r1 - r0) * t, up = V.norm([-d[1], d[0], 0]), w = up[1] < 0 ? V.mul(up, -1) : up;
  k.strut(V.sub(p, V.mul(d, R * 0.8)), V.add(p, V.mul(d, R * 0.8)), R, m, 6, R * 0.86); if (spike && R > 0.12) k.strut(V.add(p, V.mul(w, R * 0.6)), V.add(p, V.add(V.mul(w, R * (1 + spike * 1.8)), V.mul(d, -R * 0.7))), R * 0.32, m, 4, R * 0.08);
});

// A cathedral of ribs. Something inside still beats.
function ribcage(k, o) {
  const { r } = o, col = body(k, r.pick([BONE, 0xaeb2ba]), 0.14), m = k.mat('marble', col), H = r.range(18, 22), n = 15, heart = r.pick([k.pal.accent, k.pal.accent2, 0xff5a5a]);
  const spine = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [-22 + 44 * t, H * (0.62 + 0.42 * Math.sin(Math.PI * (0.12 + t * 0.78))), Math.sin(t * 4) * 0.8]; }), broke = r.int(4, 10);
  vertebrae(k, spine, 1.25, 0.95, m); ribsAlong(k, spine, 1, n - 2, 11, m, { ground: true, thick: 0.62, forward: 2.4, skip: (i, e) => (i === broke && e === 1 ? 0.5 : i === broke + 1 && e === 1 ? 0.7 : 1) });
  k.push(); k.translate(0, H * 0.55, 0); for (let i = 0; i < 3; i++) k.cable([-5 + i * 5, H * 0.46, 0], [r.range(-1, 1), 1.4, 0], 0, 0.06, k.mat('matte', dark(col)), 2);
  k.actor([{ bob: [0, 0.4, 0], speed: 0.5 }, { pulse: 0.09, speed: 4.4 }], () => { k.actor([{ spin: [0, 1, 0], speed: 0.25 }], () => { for (let i = 0; i < 9; i++) { const a = r() * 6.28; k.push(); k.rotateY(a); k.rotateZ(r.range(-1, 1)); k.cone(0, 0.4, 0, 1.3, r.range(2.4, 4), 5, k.mat('crystal', heart, k.pal.window, 0.9)); k.pop(); } k.sphere(0, 0, 0, 1.9, k.mat('crystal', heart, k.pal.window, 1), { n: 8, rows: 5 }); }); k.glow(0, 0, 0, heart, 11, 'pulse', 0.65); }); k.light(0, 0, 1, heart, 5.5, 34, 'pulse'); k.pop();
  for (let i = 2; i < n - 2; i += 2) { const p = spine[i], y = r.range(5, 9); k.actor([{ swing: [1, 0, 0], amp: 0.05, speed: 0.8, phase: i }], () => { k.strut([p[0] + 1.4, p[1], 3], [p[0] + 1.4, y + 1, 3], 0.04, m, 3); k.box(p[0] + 1.4, y, 3, 0.7, 1, 0.7, bright(k, k.pal.window, 0.7)); k.glow(p[0] + 1.4, y + 0.5, 3.4, k.pal.window, 1.9, 'candle', 0.7); }); }
  flowers(k, r, 60, 0, 1, 19, 8, 1.3); k.light(-14, 5, 9, k.pal.window, 2, 20, 'candle'); k.light(14, 5, 9, k.pal.window, 2, 20, 'candle'); person(k, r.range(-12, 12), 0, 12, 1.8, { light: true });
}
const dark = (c) => shade(c, 0.4);

function dragonSkull(k, r, m, col, eye) { // faces +x, about 3 units long
  const c = new Clay(), P = { pair: true };
  c.ball([0, 0.1, -0.35], [0.44, 0.4, 0.55]).limb([0, 0.06, 0], [0, -0.06, 1.25], 0.36, 0.2, { b: 0.2 }).limb([0.13, 0.12, 0.2], [0.1, 0.06, 1.2], 0.12, 0.08, { ...P, b: 0.1 }).limb([0.2, 0.3, 0.1], [0.42, 0.34, -0.35], 0.09, 0.08, { ...P, b: 0.1 }).ball([0.46, -0.05, -0.5], [0.14, 0.2, 0.26], { ...P, b: 0.12 });
  c.ball([0.36, 0.13, 0.02], [0.17, 0.12, 0.2], { ...P, b: 0.05, cut: true }).ball([0.12, 0.12, 1.24], [0.06, 0.05, 0.13], { ...P, b: 0.03, cut: true }).ball([0.36, -0.12, 0.45], [0.16, 0.09, 0.28], { ...P, b: 0.05, cut: true });
  const j = new Clay(); j.chain([[0.42, -0.2, -0.6], [0.36, -0.2, 0], [0.2, -0.14, 0.8], [0, -0.1, 1.12]], 0.13, 0.1, { ...P, b: 0.06 });
  k.push(); k.rotateY(Math.PI / 2); c.mesh(k, [-0.75, -0.5, -1], [0.75, 0.62, 1.55], 0.072, m, { crease: 0.9 }); k.push(); k.translate(0, -0.18, -0.3); k.rotateX(0.42); j.mesh(k, [-0.65, -0.45, -0.85], [0.65, 0.12, 1.3], 0.075, m);
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) k.cone(e * (0.34 - i * 0.035), -0.1, 0.15 + i * 0.14, 0.05, 0.24, 4, m); k.pop();
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) k.strut([e * (0.3 - i * 0.02), -0.12, 0.2 + i * 0.14], [e * (0.29 - i * 0.02), -0.42 - (i === 6 ? 0.14 : 0), 0.24 + i * 0.14], 0.05, m, 4, 0.008);
  for (const e of [-1, 1]) { k.tube(bezier([[e * 0.3, 0.3, -0.55], [e * 0.55, 0.62, -1.1], [e * 0.62, 0.72, -1.7], [e * 0.5, 1.15, -2.2]], 8), 0.15, m, 6, 0.02); k.tube([[e * 0.45, 0, -0.7], [e * 0.75, 0.05, -1.1], [e * 0.9, 0.2, -1.45]], 0.09, m, 5, 0.01); k.tube([[e * 0.4, 0.35, -0.2], [e * 0.55, 0.55, -0.45], [e * 0.6, 0.8, -0.6]], 0.07, m, 4, 0.01); k.sphere(e * 0.3, 0.13, 0.02, 0.085, bright(k, eye, 1), { n: 6, rows: 4 }); k.glow(e * 0.4, 0.13, 0.04, eye, 0.55, 'breathe', 1); }
  k.pop();
}
// The last dragon, still curled around its fire.
function dragonskeleton(k, o) {
  const { r } = o, col = body(k, r.pick([BONE, 0x9a9490, 0xb8a27e]), 0.14), m = k.mat('marble', col), fire = r.pick([0xff7a30, k.pal.accent, k.pal.accent2]), f = r.sign();
  k.push(); k.scale(f, 1, 1);
  const path = bezier([[-30, 0.7, 9], [-22, 1, 11], [-15, 3, 5], [-9, 9, -1], [-1, 13, -3], [7, 11.5, -2], [12, 11.5, 0], [15, 16, 2], [14.5, 21.5, 4], [16.5, 25, 6]], 46);
  vertebrae(k, path.slice(0, 18), 0.25, 1.15, m, 1.2); vertebrae(k, path.slice(18, 33), 1.2, 1, m, 1.7); vertebrae(k, path.slice(33), 0.95, 0.7, m, 1.2);
  ribsAlong(k, path, 17, 30, 7, m, { drop: 1.25, thick: 0.42, forward: 2 });
  k.at(17.5, 25.4, 6.2, -0.45, 3.1, () => { k.rotateZ(-0.25); dragonSkull(k, r, m, col, fire); });
  // wings: one lifted, one fallen; scraps of membrane still stir
  const skin = k.mat('cloth', body(k, 0x4a2a34), body(k, 0x3a2230), 0.12, 0.5), bones = (root, elbow, wrist, tips, t) => { k.tube([root, elbow, wrist], 0.62, m, 6, 0.42); k.strut(wrist, V.add(wrist, [1, 2.2, 0.4]), 0.25, m, 4, 0.03); const F = tips.map((e) => bezier([wrist, V.add(V.lerp(wrist, e, 0.5), [0, 1.6, 0]), e], 6)); F.forEach((p) => k.tube(p, 0.34, m, 5, 0.07)); for (let a = 0; a + 1 < F.length; a++) for (let i = 0; i < 6; i++) if (r.chance(t)) { const A = F[a], B = F[a + 1], sag = (p, q) => V.add(V.lerp(p, q, 0.5), [0, 0.9, 0]); k.poly([A[i], A[i + 1], sag(A[i + 1], B[i + 1]), sag(A[i], B[i])], skin); if (r.chance(0.75)) k.poly([sag(A[i], B[i]), sag(A[i + 1], B[i + 1]), B[i + 1], B[i]], skin); } };
  bones([3, 12, -2], [-1, 21, -7], [2, 33, -8], [[-9, 33, -9], [-17, 27, -9], [-19, 18, -8], [-13, 11, -6]], 0.72);
  bones([4, 11.5, -1], [10, 9, 6], [5, 13, 12], [[-6, 9, 15], [-10, 3, 15], [-7, 0.3, 17]], 0.35);
  for (const [a, b, c] of [[[8, 10, 1], [11, 6, 5], [9, 0.8, 6]], [[-8, 8.5, 1], [-5, 5, 6], [-8, 0.8, 7]]]) { k.tube([a, b, c], 0.75, m, 6, 0.4); for (let i = 0; i < 4; i++) k.tube([c, V.add(c, [1 + i * 0.35, 0.5, (i - 1.5) * 0.9]), V.add(c, [2.4, -0.7, (i - 1.5) * 1.4])], 0.24, m, 4, 0.03); }
  // the ember between its ribs, and the hoard
  k.actor([{ pulse: 0.12, speed: 1.6 }], () => { k.sphere(1, 6.5, 0, 1.6, bright(k, fire, 0.6), { n: 8, rows: 6 }); k.glow(1, 6.5, 0, fire, 7.5, 'candle', 0.8); }); k.light(1, 6.5, 4, fire, 3.4, 26, 'candle'); k.light(17, 21, 11, fire, 2, 18, 'breathe');
  const gold = k.mat('gold', 0x8a5c22); k.lathe(1, -0.4, 1, [[9, 0], [6, 1.3], [3, 2.4], [0, 2.9]], 14, gold); for (let i = 0; i < 24; i++) { const a = r() * 6.28, q = r.range(1, 10), h = Math.max(0, 2.5 - q * 0.3); r.chance(0.6) ? k.cyl(1 + Math.cos(a) * q, h, 1 + Math.sin(a) * q, 0.45, 0.45, 0.14, 7, gold) : k.sphere(1 + Math.cos(a) * q, h + 0.2, 1 + Math.sin(a) * q, 0.35, k.mat('crystal', r.pick([k.pal.accent, k.pal.accent2]), 0xffffff, 0.8), { n: 5, rows: 3 }); if (i % 3 === 0) k.glow(1 + Math.cos(a) * q, h + 0.5, 1 + Math.sin(a) * q, 0xffd070, 0.8, 'blink', 0.7); }
  k.pop(); person(k, f * -13, 0, 16, 1.8, { light: true });
}

// The deep-sea feast: a fallen whale lit by everything that lives on it.
function whalefall(k, o) {
  const { r } = o, f = r.sign(), col = body(k, r.pick([0xb8bcb8, BONE]), 0.2), m = k.mat('marble', col), L = [k.pal.accent, k.pal.accent2, 0x7dffd0];
  k.push(); k.scale(f * 1.25, 1.25, 1.25); k.rotateZ(0.02);
  const sp = bezier([[-22, 0.8, 4], [-14, 2.5, 2], [-5, 7, 0], [4, 8.4, 0], [10, 7.2, 0]], 26); vertebrae(k, sp, 0.4, 1.15, m, 1.4); ribsAlong(k, sp, 13, 25, 6.2, m, { drop: 1.3, thick: 0.4, forward: -1.5, skip: () => (r.chance(0.12) ? 0.55 : 1) });
  const c = new Clay(), P = { pair: true }; c.ball([0, 0.35, -0.5], [0.72, 0.5, 0.55]).chain([[0.1, 0.35, 0], [0.12, 0.38, 1.1], [0.04, 0.0, 2.4]], 0.24, 0.07, { ...P, b: 0.16 }).limb([0.5, 0.2, -0.3], [0.6, 0.05, 0.2], 0.14, 0.08, { ...P, b: 0.1 }).ball([0.66, 0.28, 0.02], [0.2, 0.18, 0.2], { ...P, b: 0.06, cut: true });
  k.at(13, 5.4, 0, Math.PI / 2, 3.6, () => { k.rotateX(0.22); c.mesh(k, [-1, -0.3, -1.15], [1, 1, 2.6], 0.092, m, { crease: 0.9 }); for (const e of [-1, 1]) k.tube(bezier([[e * 0.55, -0.1, -0.4], [e * 0.95, -0.5, 0.6], [e * 0.6, -0.55, 1.7], [e * 0.06, -0.5, 2.5]], 12), 0.13, m, 6, 0.06); k.glow(0.4, 0.3, 0.1, k.pal.accent, 0.6, 'breathe', 0.8); });
  for (let i = 0; i < 46; i++) { const p = sp[r.int(5, sp.length - 1)], a = r.pick(L), y = p[1] + r.range(-0.4, 1), n = r.int(2, 4); for (let j = 0; j < n; j++) { const x = p[0] + r.range(-0.8, 0.8), z = p[2] + r.range(0, 1.2), h = r.range(0.5, 1.8); k.tube([[x, y, z], [x + r.range(-0.3, 0.3), y + h * 0.6, z], [x + r.range(-0.6, 0.6), y + h, z]], 0.05, k.mat('skin', a, 0xffffff, 0.7, 0.3), 3, 0.09); } if (i % 3 === 0) k.glow(p[0], y + 1, p[2] + 0.8, a, r.range(0.8, 1.8), 'breathe', 0.7); }
  for (let i = 0; i < 22; i++) { const x = r.range(-20, 20), z = r.range(3, 9), h = r.range(1, 3.4), a = r.pick(L); k.cyl(x, 0, z, 0.12, 0.18, h, 4, k.mat('skin', 0xd8d0c8, a, 0.5, 0.35)); k.sphere(x, h, z, 0.36, bright(k, a, 0.3), { ry: 0.55, n: 5, rows: 3 }); if (i % 3 === 0) k.glow(x, h, z, a, 1.2, 'breathe', 0.8); }
  k.actor([{ pulse: 0.05, speed: 0.8 }], () => k.glow(3, 4, 1, k.pal.accent, 11, 'breathe', 0.42)); k.light(3, 4, 1, k.pal.accent, 4, 22, 'breathe'); k.light(-10, 5, 7, k.pal.accent2, 2.4, 20, 'breathe'); k.light(16, 7, 9, k.pal.accent2, 2.6, 18, 'breathe');
  k.pop();
  for (let i = 0; i < 9; i++) k.actor([{ orbit: [r.range(12, 24), 1, r.range(6, 11)], speed: r.sign() * r.range(0.08, 0.2), phase: r() * 6, face: true }], () => { k.sphere(0, r.range(5, 13), 0, 1, k.mat('skin', body(k, 0x6a8a9a), k.pal.accent2, 0.6), { ry: 0.4, rz: 0.25, n: 6, rows: 4 }); });
}

// A stone whale asleep in the air with a garden on its back.
function cloudwhale(k, o) {
  const { r } = o, sky = o.role === 'sky', s = r.range(5.6, 6.6), f = r.sign(), col = body(k, r.pick([0x6d7d9c, 0x7c7a90, 0x58808c]), 0.2), belly = mixColor(col, 0xffffff, 0.35), m = k.mat('rock', col), y0 = sky ? 0 : 17.5;
  k.actor([{ bob: [0, 1.3, 0], speed: 0.35 }, { swing: [0, 0, 1], amp: 0.03, speed: 0.3 }], () => {
    k.push(); k.translate(0, y0, 0); k.rotateY(r.range(-0.1, 0.25) * f); k.scale(s * f, s, s);
    const c = new Clay();
    c.ball([0.9, 0, 0], [1.75, 0.82, 0.92]).ball([1.5, -0.18, 0], [1.45, 0.66, 0.84], { b: 0.2 }).limb([0.2, 0.08, 0], [-1.7, 0.2, 0], 0.76, 0.34, { b: 0.45 }).limb([-1.6, 0.2, 0], [-2.75, 0.55, 0], 0.34, 0.12, { b: 0.2 });
    c.ball([-1.05, 0.62, 0], [0.3, 0.2, 0.07], { b: 0.12, rz: -0.5 }); // dorsal
    c.form((x, y, z) => { const a = Math.abs(z), t = a / 1.25, w = 0.36 * (1 - 0.72 * t * t), cx = -2.86 - 0.42 * t + 0.08 * Math.sin(a * 9); const qx = (x - cx) / w, qy = (y - 0.6 - 0.24 * t * t) / 0.075; return a > 1.35 ? a - 1.25 : (Math.hypot(qx, qy, a > 1.1 ? (a - 1.1) * 6 : 0) - 1) * 0.07; }, { b: 0.08 });
    c.chain([[2.62, -0.2, 0.0], [2.3, -0.24, 0.62], [1.7, -0.22, 0.84], [1.15, -0.05, 0.94]], 0.06, 0.05, { b: 0.05, cut: true });
    const deco = c.mesh(k, [-3.7, -1, -1.4], [2.85, 1, 1.4], 0.092, m, { crease: 0.7, paint: (x, y, z, b, n) => { let q = b; if (y < -0.28 && x > -0.3) q = shade(belly, Math.sin((z + y * 0.6) * 26) > 0.3 ? 0.6 : 1); if (n[1] > 0.62 && x > -1.6 && x < 2.1) q = [58, 96, 66]; return q; } });
    const eye = hit(deco, [1.55, -0.02, 2], [0, 0, -1]); if (eye) { k.sphere(eye[0], eye[1], eye[2], 0.075, k.mat('matte', [12, 14, 24]), { rz: 0.04, n: 8, rows: 5 }); k.sphere(eye[0] + 0.02, eye[1] + 0.02, eye[2] + 0.035, 0.028, bright(k, k.pal.window, 1), { n: 5, rows: 3 }); k.glow(eye[0], eye[1], eye[2] + 0.05, k.pal.window, 0.16, 'breathe', 0.9); k.tube([[eye[0] - 0.12, eye[1] + 0.06, eye[2]], [eye[0], eye[1] + 0.1, eye[2] + 0.01], [eye[0] + 0.12, eye[1] + 0.05, eye[2] - 0.01]], 0.022, m, 4); }
    for (const e of [-1, 1]) k.actor([{ swing: [1, 0, 0.25], amp: 0.16, speed: 0.35, phase: 1 }], () => { const p = new Clay(); p.chain([[0.9, -0.4, e * 0.75], [0.55, -0.72, e * 1.25], [-0.05, -0.98, e * 1.7], [-0.6, -1.05, e * 1.95]], 0.2, 0.07, { b: 0.1 }); p.mesh(k, [-0.85, -1.3, e > 0 ? 0.4 : -2.15], [1.2, -0.05, e > 0 ? 2.15 : -0.4], 0.1, m); }); // fins
    // constellation along the flank and barnacle lamps
    for (let i = 0; i < 20; i++) { const p = hit(deco, [r.range(-1.9, 2), r.range(-0.45, 0.45), 2], [0, 0, -1]); if (p) { const c2 = r.pick([k.pal.accent, k.pal.accent2]); k.sphere(p[0], p[1], p[2], 0.022, bright(k, c2, 0.8), { n: 4, rows: 3 }); k.glow(p[0], p[1], p[2] + 0.04, c2, 0.13, 'breathe', 0.8); } }
    // garden
    const top = (x, z) => (hit(deco, [x, 2, z], [0, -1, 0]) || [x, 0.8, z])[1];
    const leaf = [body(k, [74, 118, 78]), body(k, [90, 130, 70]), body(k, [186, 110, 136])], wood = k.mat('wood', 0x5a4432);
    for (let i = 0; i < 13; i++) { const x = r.range(-1.1, 1.9), z = r.range(-0.35, 0.4), y = top(x, z), h = r.range(0.16, 0.36); if (Math.abs(x - 0.35) < 0.35) continue; k.strut([x, y - 0.05, z], [x, y + h, z], 0.025, wood, 4); k.blob(x, y + h + 0.1, z, r.range(0.13, 0.23), k.mat('leaf', r.pick(leaf), k.pal.accent, 0.5, 0.05), { n: 6, rows: 4 }); }
    k.at(0.35, top(0.35, 0.1) - 0.03, 0.1, 0.1, 0.085, () => cottage(k, 0, 0, 0, 1, { ry: 0, light: false })); k.glow(0.35, top(0.35, 0.1) + 0.15, 0.35, k.pal.window, 0.45, 'candle', 0.7); k.light(0.35, 1.25, 0.8, k.pal.window, 3.4, 2, 'candle');
    k.cable([0.7, top(0.7, 0.2) + 0.35, 0.25], [1.7, top(1.7, 0.2) + 0.32, 0.25], 0.12, 0.006, wood, 7, (p) => k.glow(p[0], p[1] - 0.03, p[2], k.pal.window, 0.09, 'steady', 1));
    k.light(1.4, -1.3, 1.6, k.pal.accent, 1.8, 3.2, 'breathe'); k.light(-1.8, 0.5, 1.6, k.pal.accent2, 1.6, 2.6, 'breathe');
    for (let i = 0; i < 7; i++) { const x = r.range(-1, 2), p = [x, -0.72, r.range(-0.4, 0.5)]; k.tube([p, V.add(p, [r.range(-0.1, 0.1), -0.3, 0]), V.add(p, [r.range(-0.2, 0.2), -r.range(0.5, 1), 0])], 0.02, k.mat('leaf', [60, 92, 66], k.pal.accent, 0.4, 0.4), 3, 0.005); }
    k.pop();
  });
  if (!sky) for (let i = 0; i < 5; i++) { k.sphere(r.range(-15, 15), r.range(1, 6), r.range(-4, 6), r.range(0.4, 1), k.mat('rock', col), { n: 5, rows: 3 }); }
}

// Arms of something below, politely holding up a boat or a lantern.
function tentacles(k, o) {
  const { r } = o, big = o.role !== 'mid', S = big ? 1 : 0.55, col = body(k, r.pick([0x6a3a5c, 0x2f5f6a, 0x7a3a3a, 0x4a4a80]), 0.12), pale = mixColor(col, 0xffc8b8, 0.5), glow = r.pick([k.pal.accent, k.pal.accent2]), n = big ? 7 : 4;
  const arm = (x, z, h, w, lean, curl, ph, cargo) => {
    k.push(); k.translate(x, 0, z); k.rotateY(r.range(-0.5, 0.5));
    const pts = [[0, -2, 0]], rad = []; let a = Math.PI / 2 - lean * 0.2, p = [0, -2, 0]; const N = big ? 30 : 22, st = (h * 1.75) / N;
    for (let i = 0; i < N; i++) { const t = i / N; a += (i < 10 ? -lean * 0.05 : lean * (0.02 + curl * Math.pow(t, 2.6) * 0.62)); p = [p[0] + Math.cos(a) * st * (1 - t * 0.45), p[1] + Math.sin(a) * st * (1 - t * 0.45), p[2] + Math.sin(t * 5 + ph) * 0.1]; pts.push(p); }
    k.actor([{ swing: [0, 0, 1], amp: 0.045, speed: r.range(0.4, 0.7), phase: ph }, { swing: [1, 0, 0], amp: 0.03, speed: 0.37, phase: ph }], () => {
      for (let i = 0; i < N; i++) rad.push(w * (1 - (i / N) * 0.9)); // tapered in pieces so the tube keeps its curve
      sweep(k, pts, w, k.mat('skin', col, glow, 0.35), 9, w * 0.08);
      for (let i = 3; i < N - 1; i++) { const q = V.norm(V.sub(pts[i + 1], pts[i - 1])), nrm = lean > 0 ? [-q[1], q[0], 0] : [q[1], -q[0], 0], R = rad[i] || 0.1; for (const e of [-1, 1]) { const c = V.add(pts[i], V.add(V.mul(nrm, R * 0.72), [0, 0, e * R * 0.42 + R * 0.35])); k.sphere(...c, R * 0.36, k.mat('skin', pale, glow, 0.5), { n: 5, rows: 3 }); if (e > 0 && i % 3 === 0) { k.sphere(c[0] + nrm[0] * R * 0.2, c[1] + nrm[1] * R * 0.2, c[2] + R * 0.12, R * 0.17, bright(k, glow, 0.7), { n: 4, rows: 2 }); k.glow(c[0], c[1], c[2] + R * 0.3, glow, R * 0.9 + 0.2, 'breathe', 0.55); } } }
      const tip = pts[N - 3]; if (cargo === 'lantern') { k.strut(tip, V.add(tip, [0, -1.4, 0]), 0.06, k.mat('metal', 0x2a2a34), 3); k.box(tip[0], tip[1] - 3, tip[2], 1.1, 1.5, 1.1, bright(k, 0xffc060, 0.8)); k.cone(tip[0], tip[1] - 1.5, tip[2], 1, 0.7, 4, k.mat('metal', 0x2a2a34)); k.lamp(tip[0], tip[1] - 2.2, tip[2] + 1, 0xffc060, 4, 30, 'candle'); }
    });
    k.pop();
  };
  const ship = big && r.chance(0.6);
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, x = (t - 0.5) * 34 * S + r.range(-1, 1), mid = 1 - Math.abs(t - 0.5) * 1.1; arm(x, r.range(-5, 5) * S, (ship ? 15 + 12 * Math.abs(t - 0.5) * 2 : 14 + 15 * mid) * S * r.range(0.85, 1.12), (1.5 + mid * 0.7) * S, (t < 0.5 ? -1 : 1) * r.range(0.8, 1.1), r.range(0.85, 1.25), i * 1.3, !ship && i === Math.floor(n / 2) ? 'lantern' : 0); }
  if (ship) k.actor([{ bob: [0, 0.7, 0], speed: 0.45 }, { swing: [0, 0, 1], amp: 0.07, speed: 0.5 }], () => { k.push(); k.translate(0, 15, 1); k.rotateY(0.3); k.rotateZ(0.12); const w = k.mat('wood', body(k, 0x7a5238, 0.1)), sail = k.mat('cloth', 0xd8ccb8, 0xc8b8a0, 0.25, 0.25); for (let i = 0; i < 4; i++) k.frustum(0, i * 0.8 - 1.5, 0, 8.5 + i, 1.2 + i * 0.7, 9.5 + i, 1.9 + i * 0.7, 0.8, w); k.box(-5.2, 1.7, 0, 2.6, 1.6, 3.4, k.mat('cozy', body(k, 0x7a5238), k.pal.window, 1)); for (const [x, h] of [[-2, 9], [2.4, 11]]) { k.strut([x, 1, 0], [x, 1 + h, 0], 0.18, w); for (const q of [0.45, 0.8]) k.poly([[x - 2.2, 1 + h * q - 3, 0.7], [x + 2.2, 1 + h * q - 3, 0.7], [x + 1.8, 1 + h * q, 0.1], [x - 1.8, 1 + h * q, 0.1]], sail); } k.strut([5.5, 1.8, 0], [9.5, 3.6, 0], 0.14, w); for (const x of [-6, 0, 5]) k.glow(x, 2.6, 2.2, 0xffc060, 1.5, 'candle', 1); k.light(0, 3, 5, 0xffc060, 4, 26, 'candle'); k.pop(); });
  k.light(-9 * S, 6 * S, 8, glow, 3, 24, 'breathe'); k.light(9 * S, 8 * S, 8, glow, 3, 24, 'breathe');
  const foam = k.mat('snow', mixColor(col, 0xffffff, 0.35)); for (let i = 0; i < 10; i++) { const a = r() * 6.28; k.blob(Math.cos(a) * 16 * S, -0.4, Math.sin(a) * 5 * S, r.range(0.8, 1.8) * S, k.mat('rock', shade(col, 0.7)), { ry: 0.8, n: 6, rows: 4 }); }
}

export default [
  { id: 'skull', name: 'Giant Skull', size: [36, 28, 28], roles: ['hero'], tags: { spooky: 1, dark: 0.9, danger: 0.7, fantasy: 0.7, desert: 0.4, ruins: 0.4, gothic: 0.4 }, build: skull },
  { id: 'ribcage', name: 'Beating Ribs', size: [48, 24, 26], roles: ['hero'], tags: { dark: 0.8, spooky: 0.7, desert: 0.7, romance: 0.3, fantasy: 0.6, melancholy: 0.5, alien: 0.4, ancient: 0.4 }, build: ribcage },
  { id: 'dragonskeleton', name: 'Last Dragon', size: [48, 36, 30], roles: ['hero'], tags: { fantasy: 1, epic: 0.9, danger: 0.7, fire: 0.7, medieval: 0.5, dark: 0.5, gold: 0.3 }, build: dragonskeleton },
  { id: 'whalefall', name: 'Whale Fall', size: [54, 20, 22], roles: ['hero'], tags: { underwater: 1.2, ocean: 0.6, melancholy: 0.6, animal: 0.4, dreamy: 0.4, desert: 0.3 }, layouts: ['undersea', 'dunes', 'mirror', 'floes'], build: whalefall },
  { id: 'cloudwhale', name: 'Sleeping Sky Whale', size: [42, 28, 20], roles: ['hero', 'sky'], tags: { dreamy: 1, sky: 0.9, animal: 0.7, magic: 0.8, fantasy: 0.7, hope: 0.5, childhood: 0.4, ocean: 0.3 }, not: ['undersea', 'street'], build: cloudwhale },
  { id: 'tentacles', name: 'Kraken', size: [38, 30, 16], roles: ['hero', 'mid'], tags: { ocean: 0.9, danger: 0.9, underwater: 0.8, spooky: 0.7, storm: 0.6, alien: 0.6, fantasy: 0.5 }, floats: true, layouts: ['coast', 'lake', 'swamp', 'undersea', 'mirror', 'lavafield', 'floes', 'skyisles', 'crater'], build: tentacles },
];
